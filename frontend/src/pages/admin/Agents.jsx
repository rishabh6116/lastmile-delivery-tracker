import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout from '../../components/Layout';

export default function Agents() {
  const { token } = useAuth();
  const [agents, setAgents] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', zone: '' });
  const [error, setError] = useState('');

  const load = () => {
    api.get('/agents', token).then((d) => setAgents(d.agents));
    api.get('/zones', token).then((d) => setZones(d.zones));
  };
  useEffect(() => { load(); }, [token]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const createAgent = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/create-staff', { ...form, role: 'agent' }, token);
      setForm({ name: '', email: '', password: '', phone: '', zone: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const STATUS_DOT = { available: 'bg-emerald-500', busy: 'bg-amber-500', offline: 'bg-slate-400' };

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Delivery agents</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={createAgent} className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Add an agent</h2>
          {error && <div className="text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <input placeholder="Name" value={form.name} onChange={set('name')} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input placeholder="Email" type="email" value={form.email} onChange={set('email')} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input placeholder="Password" type="password" value={form.password} onChange={set('password')} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={set('phone')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <select value={form.zone} onChange={set('zone')} required className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="">Assign to zone...</option>
            {zones.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
          </select>
          <button className="w-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium py-2.5 rounded-lg">Add agent</button>
        </form>

        <div className="lg:col-span-2 grid gap-3">
          {agents.map((a) => (
            <div key={a._id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="font-medium text-slate-900">{a.name}</div>
                <div className="text-xs text-slate-500">{a.email} · {a.zone?.name}</div>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className={`w-2 h-2 rounded-full ${STATUS_DOT[a.agentStatus]}`} />
                {a.agentStatus}
              </div>
            </div>
          ))}
          {agents.length === 0 && <p className="text-sm text-slate-500">No agents yet. Add one to enable assignment.</p>}
        </div>
      </div>
    </Layout>
  );
}
