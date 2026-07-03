import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout, { StatusBadge } from '../../components/Layout';

const NEXT_STATUS = {
  Placed: ['Picked Up', 'Failed'],
  'Picked Up': ['In Transit', 'Failed'],
  'In Transit': ['Out for Delivery', 'Failed'],
  'Out for Delivery': ['Delivered', 'Failed'],
};

export default function AgentOrders() {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [myStatus, setMyStatus] = useState(user?.agentStatus || 'available');
  const [error, setError] = useState('');

  const load = () => api.get('/agents/me/orders', token).then((d) => setOrders(d.orders));
  useEffect(() => { load(); }, [token]);

  const toggleAvailability = async () => {
    const next = myStatus === 'available' ? 'offline' : 'available';
    const { agent } = await api.patch('/agents/me/status', { agentStatus: next }, token);
    setMyStatus(agent.agentStatus);
  };

  const updateStatus = async (orderId, status) => {
    setError('');
    try {
      const notes = status === 'Failed' ? window.prompt('Reason for failed delivery?') || 'Not specified' : undefined;
      await api.patch(`/orders/${orderId}/status`, { status, notes }, token);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">My deliveries</h1>
        <button onClick={toggleAvailability}
          className={`text-sm font-medium px-4 py-2 rounded-lg ${myStatus === 'available' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
          {myStatus === 'available' ? '🟢 Available' : '⚪ Offline'} — tap to toggle
        </button>
      </div>
      {error && <div className="mb-4 text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
      {orders.length === 0 && <p className="text-sm text-slate-500">No deliveries assigned right now.</p>}
      <div className="grid gap-3">
        {orders.map((o) => (
          <div key={o._id} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="font-medium text-slate-900">{o.orderNumber}</div>
                <div className="text-xs text-slate-500">{o.customer?.name} · {o.customer?.phone}</div>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <div className="text-xs text-slate-500 mb-3">
              {o.pickupZone?.name} → {o.dropZone?.name} · {o.paymentType}
            </div>
            <div className="flex gap-2 flex-wrap">
              {(NEXT_STATUS[o.status] || []).map((s) => (
                <button key={s} onClick={() => updateStatus(o._id, s)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg ${s === 'Failed' ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'}`}>
                  Mark as {s}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
