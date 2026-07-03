import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout from '../../components/Layout';

const initial = {
  pickupLine: '', pickupArea: '',
  dropLine: '', dropArea: '',
  length: '', breadth: '', height: '', actualWeight: '',
  orderType: 'B2C', paymentType: 'Prepaid',
};

export default function PlaceOrder() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const getQuote = async () => {
    setError('');
    setQuote(null);
    setLoading(true);
    try {
      const data = await api.post('/orders/quote', {
        pickupArea: form.pickupArea,
        dropArea: form.dropArea,
        dimensions: { length: Number(form.length), breadth: Number(form.breadth), height: Number(form.height) },
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      }, token);
      setQuote(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmOrder = async () => {
    setPlacing(true);
    setError('');
    try {
      const { order } = await api.post('/orders', {
        pickupAddress: { line: form.pickupLine, area: form.pickupArea },
        dropAddress: { line: form.dropLine, area: form.dropArea },
        dimensions: { length: Number(form.length), breadth: Number(form.breadth), height: Number(form.height) },
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      }, token);
      navigate(`/customer/orders/${order._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Place an order</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Pickup</h2>
              <input placeholder="Address line" value={form.pickupLine} onChange={set('pickupLine')}
                className="w-full mb-2 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Area / Pincode" value={form.pickupArea} onChange={set('pickupArea')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Drop</h2>
              <input placeholder="Address line" value={form.dropLine} onChange={set('dropLine')}
                className="w-full mb-2 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Area / Pincode" value={form.dropArea} onChange={set('dropArea')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-700 mb-2">Package dimensions (cm) & weight (kg)</h2>
            <div className="grid grid-cols-4 gap-3">
              <input placeholder="Length" type="number" value={form.length} onChange={set('length')} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Breadth" type="number" value={form.breadth} onChange={set('breadth')} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Height" type="number" value={form.height} onChange={set('height')} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="Actual weight" type="number" value={form.actualWeight} onChange={set('actualWeight')} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Order type</h2>
              <select value={form.orderType} onChange={set('orderType')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="B2C">B2C</option>
                <option value="B2B">B2B</option>
              </select>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Payment type</h2>
              <select value={form.paymentType} onChange={set('paymentType')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="Prepaid">Prepaid</option>
                <option value="COD">COD</option>
              </select>
            </div>
          </div>

          {error && <div className="text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}

          <button onClick={getQuote} disabled={loading}
            className="w-full bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium py-2.5 rounded-lg disabled:opacity-60">
            {loading ? 'Calculating...' : 'Calculate charge'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit sticky top-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Charge breakdown</h2>
          {!quote && <p className="text-sm text-slate-400">Fill the form and calculate to preview your charge.</p>}
          {quote && (
            <div className="space-y-2 text-sm">
              <Row label="Pickup zone" value={quote.pickupZone.name} />
              <Row label="Drop zone" value={quote.dropZone.name} />
              <Row label="Rate type" value={quote.rateType === 'intra' ? 'Intra-zone' : 'Inter-zone'} />
              <Row label="Volumetric weight" value={`${quote.volumetricWeight} kg`} />
              <Row label="Billable weight" value={`${quote.billableWeight} kg`} />
              <hr className="my-2" />
              <Row label="Base charge" value={`₹${quote.charge.baseCharge}`} />
              <Row label="Weight charge" value={`₹${quote.charge.weightCharge}`} />
              {quote.charge.codSurcharge > 0 && <Row label="COD surcharge" value={`₹${quote.charge.codSurcharge}`} />}
              <hr className="my-2" />
              <Row label="Total" value={`₹${quote.charge.total}`} bold />
              <button onClick={confirmOrder} disabled={placing}
                className="mt-4 w-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium py-2.5 rounded-lg disabled:opacity-60">
                {placing ? 'Placing order...' : 'Confirm order'}
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
