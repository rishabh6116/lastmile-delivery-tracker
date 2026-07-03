import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout, { StatusBadge } from '../../components/Layout';

const STATUSES = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed'];

export default function AdminOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [zones, setZones] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filters, setFilters] = useState({ status: '', zone: '', agent: '' });
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    const q = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
    api.get(`/orders${q ? `?${q}` : ''}`, token).then((d) => setOrders(d.orders));
  };
  useEffect(() => { load(); }, [token, filters]);
  useEffect(() => {
    api.get('/zones', token).then((d) => setZones(d.zones));
    api.get('/agents', token).then((d) => setAgents(d.agents));
  }, [token]);

  const autoAssign = async (orderId) => {
    setError('');
    try { await api.patch(`/orders/${orderId}/assign`, { auto: true }, token); load(); }
    catch (err) { setError(err.message); }
  };
  const manualAssign = async (orderId, agentId) => {
    if (!agentId) return;
    setError('');
    try { await api.patch(`/orders/${orderId}/assign`, { agentId }, token); load(); }
    catch (err) { setError(err.message); }
  };
  const overrideStatus = async (orderId, status) => {
    const notes = window.prompt(`Reason for overriding status to "${status}"?`) || '';
    setError('');
    try { await api.patch(`/orders/${orderId}/override`, { status, notes }, token); load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">All orders</h1>

      <div className="flex gap-3 mb-4">
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.zone} onChange={(e) => setFilters({ ...filters, zone: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
          <option value="">All zones</option>
          {zones.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
        </select>
        <select value={filters.agent} onChange={(e) => setFilters({ ...filters, agent: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
          <option value="">All agents</option>
          {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
      </div>

      {error && <div className="mb-4 text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}

      <div className="grid gap-3">
        {orders.map((o) => (
          <div key={o._id} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpanded(expanded === o._id ? null : o._id)}>
              <div>
                <div className="font-medium text-slate-900">{o.orderNumber}</div>
                <div className="text-xs text-slate-500">
                  {o.customer?.name} · {o.pickupZone?.name} → {o.dropZone?.name} · ₹{o.charge.total} · {o.orderType}/{o.paymentType}
                </div>
              </div>
              <StatusBadge status={o.status} />
            </div>

            {expanded === o._id && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                <div className="text-xs text-slate-500">
                  Agent: <span className="font-medium text-slate-700">{o.assignedAgent?.name || 'Unassigned'}</span>
                </div>
                <button onClick={() => autoAssign(o._id)}
                  className="text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 px-3 py-1.5 rounded-lg">
                  Auto-assign
                </button>
                <select onChange={(e) => manualAssign(o._id, e.target.value)} defaultValue=""
                  className="text-xs px-2 py-1.5 border border-slate-300 rounded-lg">
                  <option value="" disabled>Manually assign...</option>
                  {agents.map((a) => <option key={a._id} value={a._id}>{a.name} ({a.agentStatus})</option>)}
                </select>
                <div className="w-full flex flex-wrap gap-2 mt-1">
                  {STATUSES.map((s) => (
                    <button key={s} onClick={() => overrideStatus(o._id, s)}
                      className="text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-1.5 rounded-lg">
                      Override → {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {orders.length === 0 && <p className="text-sm text-slate-500">No orders match these filters.</p>}
      </div>
    </Layout>
  );
}
