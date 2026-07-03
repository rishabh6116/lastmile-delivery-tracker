import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout, { StatusBadge } from '../../components/Layout';

export default function MyOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders', token).then((d) => setOrders(d.orders)).finally(() => setLoading(false));
  }, [token]);

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">My orders</h1>
      {loading && <p className="text-slate-500 text-sm">Loading...</p>}
      {!loading && orders.length === 0 && <p className="text-slate-500 text-sm">No orders yet.</p>}
      <div className="grid gap-3">
        {orders.map((o) => (
          <Link key={o._id} to={`/customer/orders/${o._id}`}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-brand-400 transition">
            <div>
              <div className="font-medium text-slate-900">{o.orderNumber}</div>
              <div className="text-xs text-slate-500">{o.pickupZone?.name} → {o.dropZone?.name} · ₹{o.charge.total}</div>
            </div>
            <StatusBadge status={o.status} />
          </Link>
        ))}
      </div>
    </Layout>
  );
}
