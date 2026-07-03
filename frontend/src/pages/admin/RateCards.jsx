import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout from '../../components/Layout';

const COMBOS = [
  { orderType: 'B2C', rateType: 'intra' },
  { orderType: 'B2C', rateType: 'inter' },
  { orderType: 'B2B', rateType: 'intra' },
  { orderType: 'B2B', rateType: 'inter' },
];

export default function RateCards() {
  const { token } = useAuth();
  const [rateCards, setRateCards] = useState([]);
  const [codSurcharges, setCodSurcharges] = useState([]);
  const [msg, setMsg] = useState('');

  const load = () => api.get('/rate-cards', token).then((d) => { setRateCards(d.rateCards); setCodSurcharges(d.codSurcharges); });
  useEffect(() => { load(); }, [token]);

  const find = (orderType, rateType) => rateCards.find((r) => r.orderType === orderType && r.rateType === rateType) || {};
  const findCod = (orderType) => codSurcharges.find((c) => c.orderType === orderType) || {};

  const saveRateCard = async (orderType, rateType, form) => {
    await api.post('/rate-cards', { orderType, rateType, ...form }, token);
    setMsg('Saved'); await load(); setTimeout(() => setMsg(''), 1500);
  };
  const saveCod = async (orderType, form) => {
    await api.post('/rate-cards/cod-surcharge', { orderType, ...form }, token);
    setMsg('Saved'); await load(); setTimeout(() => setMsg(''), 1500);
  };

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-2">Rate cards</h1>
      <p className="text-sm text-slate-500 mb-6">Fully configurable — no hardcoded pricing. Updates apply to new orders immediately.</p>
      {msg && <div className="mb-4 text-sm text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg inline-block">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {COMBOS.map(({ orderType, rateType }) => (
          <RateCardForm key={`${orderType}-${rateType}`} orderType={orderType} rateType={rateType}
            initial={find(orderType, rateType)} onSave={saveRateCard} />
        ))}
      </div>

      <h2 className="text-lg font-semibold text-slate-900 mb-4">COD surcharge</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['B2C', 'B2B'].map((orderType) => (
          <CodForm key={orderType} orderType={orderType} initial={findCod(orderType)} onSave={saveCod} />
        ))}
      </div>
    </Layout>
  );
}

function RateCardForm({ orderType, rateType, initial, onSave }) {
  const [baseCharge, setBaseCharge] = useState(initial.baseCharge ?? '');
  const [ratePerKg, setRatePerKg] = useState(initial.ratePerKg ?? '');
  const [minWeight, setMinWeight] = useState(initial.minWeight ?? '');
  useEffect(() => { setBaseCharge(initial.baseCharge ?? ''); setRatePerKg(initial.ratePerKg ?? ''); setMinWeight(initial.minWeight ?? ''); }, [initial.baseCharge, initial.ratePerKg, initial.minWeight]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="font-medium text-slate-900 mb-3">{orderType} · {rateType === 'intra' ? 'Intra-zone' : 'Inter-zone'}</div>
      <div className="grid grid-cols-3 gap-2 mb-3">
        <Field label="Base charge (₹)" value={baseCharge} onChange={setBaseCharge} />
        <Field label="Rate / kg (₹)" value={ratePerKg} onChange={setRatePerKg} />
        <Field label="Min weight (kg)" value={minWeight} onChange={setMinWeight} />
      </div>
      <button
        onClick={() => onSave(orderType, rateType, { baseCharge: Number(baseCharge), ratePerKg: Number(ratePerKg), minWeight: Number(minWeight) })}
        className="text-xs font-medium bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg">
        Save
      </button>
    </div>
  );
}

function CodForm({ orderType, initial, onSave }) {
  const [flatAmount, setFlatAmount] = useState(initial.flatAmount ?? '');
  const [percentOfCharge, setPercentOfCharge] = useState(initial.percentOfCharge ?? '');
  useEffect(() => { setFlatAmount(initial.flatAmount ?? ''); setPercentOfCharge(initial.percentOfCharge ?? ''); }, [initial.flatAmount, initial.percentOfCharge]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="font-medium text-slate-900 mb-3">{orderType}</div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <Field label="Flat amount (₹)" value={flatAmount} onChange={setFlatAmount} />
        <Field label="% of charge" value={percentOfCharge} onChange={setPercentOfCharge} />
      </div>
      <button
        onClick={() => onSave(orderType, { flatAmount: Number(flatAmount), percentOfCharge: Number(percentOfCharge) })}
        className="text-xs font-medium bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg">
        Save
      </button>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-500 mb-1">{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm" />
    </div>
  );
}
