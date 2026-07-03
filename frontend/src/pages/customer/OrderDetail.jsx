import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout, { StatusBadge } from '../../components/Layout';

export default function OrderDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get(`/orders/${id}`, token).then(setData);
  useEffect(() => { load(); }, [id]);

  const reschedule = async () => {
    setBusy(true);
    setError('');
    try {
      await api.patch(`/orders/${id}/reschedule`, { newDate: rescheduleDate }, token);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <Layout><p className="text-sm text-slate-500">Loading...</p></Layout>;
  const { order, history } = data;

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">{order.orderNumber}</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Tracking timeline</h2>
          <ol className="space-y-4">
            {history.map((h) => (
              <li key={h._id} className="flex gap-3">
                <div className="w-2 h-2 mt-1.5 rounded-full bg-brand-600 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900">{h.status}</div>
                  <div className="text-xs text-slate-500">{new Date(h.timestamp).toLocaleString()} · {h.actor.role}</div>
                  {h.notes && <div className="text-xs text-slate-400 mt-0.5">{h.notes}</div>}
                </div>
              </li>
            ))}
          </ol>

          {order.status === 'Failed' && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">Reschedule delivery</h3>
              {error && <div className="mb-2 text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
              <div className="flex gap-2">
                <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                <button onClick={reschedule} disabled={busy || !rescheduleDate}
                  className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-60">
                  Reschedule
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2 text-sm h-fit">
          <Row label="Pickup" value={`${order.pickupAddress.line}, ${order.pickupZone.name}`} />
          <Row label="Drop" value={`${order.dropAddress.line}, ${order.dropZone.name}`} />
          <Row label="Order type" value={order.orderType} />
          <Row label="Payment" value={order.paymentType} />
          <Row label="Billable weight" value={`${order.billableWeight} kg`} />
          <hr className="my-2" />
          <Row label="Total charge" value={`₹${order.charge.total}`} bold />
          {order.assignedAgent && <Row label="Agent" value={order.assignedAgent.name} />}
        </div>
      </div>
    </Layout>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
