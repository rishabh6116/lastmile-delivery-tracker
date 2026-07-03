# Last-Mile Delivery Tracker

A delivery management platform where customers and admins create orders with
auto-calculated charges, agents are intelligently assigned, and customers are
notified by email at every step of the delivery journey.

**Stack:** Node.js / Express / MongoDB (Mongoose) backend · React (Vite) + Tailwind
frontend · JWT auth · Nodemailer for email.

---

## 1. Project structure

```
lastmile-delivery-tracker/
├── backend/
│   ├── server.js                # Express app entry point
│   ├── .env.example
│   └── src/
│       ├── config/db.js         # Mongo connection
│       ├── models/               # Mongoose schemas
│       ├── middleware/auth.js    # JWT auth + role guard
│       ├── services/             # rateEngine, zoneService, assignmentService, trackingService
│       ├── controllers/          # request handlers
│       ├── routes/               # Express routers
│       └── utils/                # email, order number, seed script
└── frontend/
    ├── .env.example
    └── src/
        ├── api/client.js         # fetch wrapper
        ├── context/AuthContext.jsx
        ├── components/Layout.jsx
        └── pages/{customer,agent,admin}/...
```

## 2. Setup guide

### Prerequisites
- Node.js 18+
- A MongoDB connection string (MongoDB Atlas free tier works well)
- A Gmail account with an [App Password](https://myaccount.google.com/apppasswords) (or any SMTP provider) for email notifications

### Backend

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, EMAIL_* values
npm install
npm run seed               # creates admin/agent accounts, zones, rate cards, COD surcharges
npm run dev                 # starts on http://localhost:5000
```

Seed script creates:
- Admin: `admin@lastmile.com` / `admin123`
- Agents: `agent1@lastmile.com`, `agent2@lastmile.com` / `agent123`
- Two zones (`Zone A` → pincodes `110001`, `110002`; `Zone B` → `400001`, `400002`)
- B2B/B2C × intra/inter rate cards and COD surcharges

### Frontend

```bash
cd frontend
cp .env.example .env      # set VITE_API_URL to your backend URL
npm install
npm run dev                 # starts on http://localhost:5173
```

### Deployment
- **Backend** → Render / Railway (set the same env vars as `.env.example`, build command `npm install`, start command `npm start`)
- **Frontend** → Vercel (set `VITE_API_URL` to the deployed backend URL, build command `npm run build`, output `dist`)
- **Database** → MongoDB Atlas free tier (whitelist `0.0.0.0/0` for the hosting provider, or the specific egress IPs)

---

## 3. Rate calculation logic

Implemented in `backend/src/services/rateEngine.js`, fully driven by admin-configured
data — nothing is hardcoded.

1. **Zone detection** (`zoneService.detectZone`): the pickup/drop address's `area`
   field (a pincode or locality string) is matched against each `Zone.areas[]`
   array. Admin maintains this mapping via the Zones page.
2. **Rate type**: `intra` if pickup zone === drop zone, otherwise `inter`.
3. **Volumetric weight**: `(length × breadth × height) / 5000` (cm, kg).
4. **Billable weight**: `max(actualWeight, volumetricWeight)`, floored at the rate
   card's configurable `minWeight`.
5. **Rate card lookup**: `RateCard` is looked up by the exact `(orderType, rateType)`
   pair — e.g. `B2C` + `inter`. Each card has an admin-editable `baseCharge` and
   `ratePerKg`.
6. **Weight charge** = `billableWeight × ratePerKg`.
7. **COD surcharge**: if `paymentType === 'COD'`, `CodSurcharge` is looked up by
   `orderType` and adds `flatAmount + percentOfCharge% × (base + weight charge)`.
8. **Total** = `baseCharge + weightCharge + codSurcharge`.

`POST /api/orders/quote` runs this pipeline and returns the full breakdown so the
frontend can show it to the customer *before* they confirm — the same pipeline
runs again (not just re-displayed) inside `POST /api/orders` to persist the order,
so the charge can never be tampered with client-side.

## 4. Auto-assignment logic

Implemented in `backend/src/services/assignmentService.js`:

1. Candidate pool = agents with `role: 'agent'`, `agentStatus: 'available'`, and
   `zone === order.dropZone`.
2. If any candidates have a live `currentLocation`, the nearest one (Haversine
   distance) is chosen.
3. Otherwise, falls back to the agent who has been idle the longest
   (`updatedAt` ascending) as a simple load-balancing heuristic.
4. On assignment, the agent's `agentStatus` flips to `busy`; on `Delivered` or
   `Picked Up`+reassignment flows, they're freed back to `available`.

Admins can also manually assign any agent via `PATCH /api/orders/:id/assign`
with `{ agentId }`, which frees the previous agent if one was already assigned.

## 5. Order status lifecycle & immutable history

Valid forward transitions (enforced for agents, bypassed only by admin override):

```
Placed → Picked Up → In Transit → Out for Delivery → Delivered
   ↓          ↓             ↓               ↓
 Failed ─────────────────────────────────────
```

Every transition — whether made by an agent, triggered by a reschedule, or forced
by an admin override — writes a new row to the `TrackingHistory` collection
(`order`, `status`, `actor {id, role, name}`, `notes`, `timestamp`). Rows are never
updated or deleted; no API route exposes an update/delete on this collection. This
is what powers the customer's full tracking timeline (`GET /api/orders/:id`).

## 6. Failed delivery & reschedule flow

1. Agent marks an order `Failed` with a reason → `PATCH /api/orders/:id/status`.
2. Customer receives an email notification (see `utils/sendEmail.js`).
3. Customer submits a reschedule date → `PATCH /api/orders/:id/reschedule`.
4. Order status resets to `Placed`, `isRescheduled` and `rescheduledDate` are set,
   the previous agent is recorded in `previousAgent`, and
   `findNearestAvailableAgent` runs again to assign a (possibly new) agent for
   the new attempt. All of this is logged to `TrackingHistory`.

## 7. Database schema (MongoDB / Mongoose)

| Collection | Key fields |
|---|---|
| `User` | `name, email, password(hashed), role(customer/agent/admin), zone, agentStatus, currentLocation` |
| `Zone` | `name, areas[]` (pincodes/localities mapped to this zone) |
| `RateCard` | `orderType(B2B/B2C), rateType(intra/inter), baseCharge, ratePerKg, minWeight` — unique per (orderType, rateType) |
| `CodSurcharge` | `orderType, flatAmount, percentOfCharge` — unique per orderType |
| `Order` | `orderNumber, customer, pickupAddress, dropAddress, pickupZone, dropZone, dimensions, actualWeight, volumetricWeight, billableWeight, orderType, paymentType, charge{...}, status, assignedAgent, failureReason, rescheduledDate, isRescheduled, previousAgent, manuallyOverridden` |
| `TrackingHistory` | `order, status, actor{id, role, name}, notes, timestamp` — append-only |

## 8. API reference

All routes are prefixed `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method & path | Role | Purpose |
|---|---|---|
| `POST /auth/register` | public | Customer self-registration |
| `POST /auth/login` | public | Login, returns JWT |
| `GET /auth/me` | any | Current user |
| `POST /auth/create-staff` | admin | Create agent/admin accounts |
| `GET /zones` | any | List zones |
| `POST /zones` | admin | Create zone |
| `PUT /zones/:id` | admin | Update zone (name/areas) |
| `DELETE /zones/:id` | admin | Delete zone |
| `GET /rate-cards` | any | List rate cards + COD surcharges |
| `POST /rate-cards` | admin | Upsert a rate card |
| `POST /rate-cards/cod-surcharge` | admin | Upsert COD surcharge |
| `POST /orders/quote` | customer/admin | Preview charge before confirming |
| `POST /orders` | customer/admin | Create order (admin can pass `customerId`) |
| `GET /orders` | any (scoped) | List orders; admin can filter `?status=&zone=&agent=` |
| `GET /orders/:id` | any (scoped) | Order detail + tracking timeline |
| `PATCH /orders/:id/assign` | admin | `{ agentId }` manual or `{ auto: true }` |
| `PATCH /orders/:id/status` | agent/admin | `{ status, notes }`, enforces valid transitions for agents |
| `PATCH /orders/:id/reschedule` | customer | `{ newDate }` after a Failed delivery |
| `PATCH /orders/:id/override` | admin | `{ status, notes }`, bypasses transition rules |
| `GET /agents` | admin | List agents, filter `?zone=&status=` |
| `PATCH /agents/me/status` | agent | Toggle own availability / location |
| `GET /agents/me/orders` | agent | Orders assigned to me |

## 9. Notes / assumptions

- "Area" for zone detection is a free-text pincode/locality string matched
  against the admin-configured zone map; no external geocoding API is used
  (kept dependency-free for the free-tier deployment requirement).
- Email is sent via Nodemailer/SMTP (Gmail App Password by default); if
  `EMAIL_USER`/`EMAIL_PASS` are not set, emails are logged to the console
  instead of failing the request, so the app is still fully testable without
  configuring SMTP.
- SMS integration is stubbed intentionally out of scope for the MVP — the
  `TrackingHistory` + email pipeline is provider-agnostic, so an SMS provider
  (e.g. Twilio free tier) can be added in `utils/sendEmail.js` alongside the
  existing `sendStatusEmail` call without changing any controller code.
