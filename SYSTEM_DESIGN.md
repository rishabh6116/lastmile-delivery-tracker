# System Design Write-up — Last-Mile Delivery Tracker

## Rate calculation engine

The rate engine (`services/rateEngine.js`) is a pure, deterministic pipeline with
no hardcoded pricing, run identically at quote-time and order-creation-time so
a customer can never see one price and be charged another.

The pipeline: (1) detect the pickup and drop zones from the submitted address
area strings; (2) classify the order as *intra-zone* (same zone) or *inter-zone*
(different zones); (3) compute volumetric weight as `L×B×H / 5000`; (4) take the
billable weight as the max of actual and volumetric weight, floored at a
per-rate-card configurable minimum; (5) look up the matching `RateCard` document
by the exact `(orderType, rateType)` key — one of four combinations
(B2B/B2C × intra/inter) — and compute `baseCharge + billableWeight × ratePerKg`;
(6) if the order is COD, add a surcharge looked up by order type, expressed as a
flat amount plus an optional percentage of the charge so far. Every number in
this pipeline (base charge, per-kg rate, minimum weight, COD flat/percent) lives
in the database and is edited through the admin UI — nothing is a constant in
code. `POST /orders/quote` exposes this pipeline standalone so the frontend can
show a full breakdown before the customer confirms, and `POST /orders` re-runs
the exact same function server-side before persisting, rather than trusting a
client-supplied total.

## Zone detection approach

Zones are modeled as a simple one-to-many structure: a `Zone` document owns an
array of `areas` (pincodes or locality strings), and an address is assigned to a
zone by a case-insensitive exact match against that array. This keeps zone
detection dependency-free — no external geocoding API is required, which matters
for a free-tier hosted deployment — while still being fully admin-configurable:
an operations team can add, remove, or rebalance which pincodes belong to which
zone at any time from the Zones page, and the change takes effect on the next
order without a deployment. The tradeoff is that this is a coarse, string-based
match rather than true polygon/geofence detection; if finer granularity were
needed later, the same `detectZone()` function is the single seam where a real
geocoding call could be substituted without touching the rest of the rate
engine or order flow, since every caller only depends on it returning a zone
document.

## Auto-assignment logic

Agent assignment (`services/assignmentService.js`) treats zone as the primary
signal and live location as a refinement, rather than requiring GPS to function
at all. The candidate pool is every agent with `role: agent`,
`agentStatus: available`, and `zone` equal to the order's drop zone — this
guarantees an assigned agent is actually operating in the delivery area. Within
that pool, if agents have reported a live `currentLocation`, the nearest one by
Haversine distance is chosen; if no location data is available (a realistic
MVP constraint), the system falls back to the agent who has been available the
longest, which is a simple but effective load-balancing heuristic that prevents
one agent from being repeatedly picked while others sit idle. On assignment the
agent flips to `busy`; they're freed back to `available` on pickup completion or
final delivery, or immediately if an admin reassigns the order to someone else.
Admins retain a manual override path (`PATCH /orders/:id/assign` with an
explicit `agentId`) for cases the heuristic gets wrong — e.g. an agent who is
technically available but already committed to another run in practice.

## Failed delivery handling

A failed attempt is a first-class status, not a dead end. When an agent marks
an order `Failed`, three things happen atomically in the same request: the
order's status and `failureReason` are updated, an immutable `TrackingHistory`
row is appended recording who made the call and why, and the customer is
emailed. The customer-facing reschedule endpoint only accepts action on orders
currently in `Failed` status, preventing accidental reschedules mid-flight. On
reschedule, the order's status resets to `Placed`, the chosen `rescheduledDate`
and an `isRescheduled` flag are recorded, the previous agent is preserved in
`previousAgent` for audit purposes, and `findNearestAvailableAgent` runs again
against the same drop zone — the new attempt is *not* guaranteed the same
agent, which better reflects real operations where the original agent may no
longer be free. Every step of this — the failure, the reschedule, and the
reassignment — lands as a separate row in `TrackingHistory`, so the customer's
tracking timeline shows the full story (failed → rescheduled → reassigned →
picked up again) rather than silently overwriting the order's state, and an
admin auditing the order later can see exactly which agent handled which
attempt and why the first one failed.

*(≈740 words)*
