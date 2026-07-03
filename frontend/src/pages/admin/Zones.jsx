import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import Layout from '../../components/Layout';

export default function Zones() {
  const { token } = useAuth();
  const [zones, setZones] = useState([]);
  const [name, setName] = useState('');
  const [areas, setAreas] = useState('');
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editAreas, setEditAreas] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const load = () => api.get('/zones', token).then((d) => setZones(d.zones));
  useEffect(() => { load(); }, [token]);

  const createZone = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/zones', { name, areas: areas.split(',').map((a) => a.trim()).filter(Boolean) }, token);
      setName(''); setAreas('');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteZone = async (zone) => {
    const confirmed = window.confirm(`Delete "${zone.name}"? This cannot be undone.`);
    if (!confirmed) return;

    setError('');
    setDeletingId(zone._id);
    try {
      await api.delete(`/zones/${zone._id}`, token);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const startEdit = (zone) => {
    setError('');
    setEditingId(zone._id);
    setEditName(zone.name);
    setEditAreas(zone.areas.join(', '));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditAreas('');
  };

  const saveEdit = async (e, zoneId) => {
    e.preventDefault();
    setError('');
    setSavingEdit(true);
    try {
      await api.put(`/zones/${zoneId}`, {
        name: editName,
        areas: editAreas.split(',').map((a) => a.trim()).filter(Boolean),
      }, token);
      cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <Layout>
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">Zones</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={createZone} className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Add a zone</h2>
          {error && <div className="text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <input placeholder="Zone name (e.g. Zone A)" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
          <input placeholder="Areas / pincodes, comma-separated" value={areas} onChange={(e) => setAreas(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <button className="w-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium py-2.5 rounded-lg">
            Add zone
          </button>
        </form>

        <div className="lg:col-span-2 grid gap-3">
          {zones.map((z) => (
            <div key={z._id} className="bg-white border border-slate-200 rounded-xl p-4">
              {editingId === z._id ? (
                <form onSubmit={(e) => saveEdit(e, z._id)} className="space-y-2">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
                  <input value={editAreas} onChange={(e) => setEditAreas(e.target.value)}
                    placeholder="Areas / pincodes, comma-separated"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={savingEdit}
                      className="text-xs font-medium text-white bg-brand-600 hover:bg-brand-700 px-3 py-1.5 rounded-lg disabled:opacity-50">
                      {savingEdit ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" onClick={cancelEdit} disabled={savingEdit}
                      className="text-xs font-medium text-slate-600 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-slate-900">{z.name}</div>
                    <div className="text-xs text-slate-500 mt-1">Areas: {z.areas.join(', ') || '—'}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => startEdit(z)}
                      className="text-xs font-medium text-slate-700 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteZone(z)}
                      disabled={deletingId === z._id}
                      className="text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deletingId === z._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {zones.length === 0 && <p className="text-sm text-slate-500">No zones yet. Add one to get started.</p>}
        </div>
      </div>
    </Layout>
  );
}