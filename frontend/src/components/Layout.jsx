import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = {
  customer: [
    { to: '/customer/place-order', label: 'Place Order' },
    { to: '/customer/orders', label: 'My Orders' },
  ],
  agent: [
    { to: '/agent/orders', label: 'My Deliveries' },
  ],
  admin: [
    { to: '/admin/orders', label: 'All Orders' },
    { to: '/admin/zones', label: 'Zones' },
    { to: '/admin/rate-cards', label: 'Rate Cards' },
    { to: '/admin/agents', label: 'Agents' },
  ],
};

const STATUS_COLORS = {
  Placed: 'bg-slate-100 text-slate-700',
  'Picked Up': 'bg-amber-100 text-amber-800',
  'In Transit': 'bg-blue-100 text-blue-800',
  'Out for Delivery': 'bg-indigo-100 text-indigo-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Failed: 'bg-red-100 text-red-800',
};

export function StatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[status] || 'bg-slate-100 text-slate-700'}`}>
      {status}
    </span>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = NAV[user?.role] || [];

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="text-lg font-semibold text-white">Last-Mile</div>
          <div className="text-xs text-slate-400">Delivery Tracker</div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-sm font-medium transition ${
                  isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-slate-800">
          <div className="text-sm font-medium text-white truncate">{user?.name}</div>
          <div className="text-xs text-slate-400 capitalize">{user?.role}</div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="mt-3 w-full text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 bg-slate-50 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
