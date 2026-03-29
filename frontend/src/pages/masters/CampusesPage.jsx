import React, { useEffect, useState } from 'react';
import { campusApi, institutionApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

const EMPTY_FORM = { name: '', institution: '' };

export default function CampusesPage() {
  const [campuses, setCampuses] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([campusApi.getAll(), institutionApi.getAll()])
      .then(([c, i]) => { setCampuses(c.data); setInstitutions(i.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setError(''); setModalOpen(true); };
  const openEdit = (campus) => {
    setEditItem(campus);
    setForm({ name: campus.name, institution: campus.institution?._id || campus.institution });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editItem) await campusApi.update(editItem._id, form);
      else await campusApi.create(form);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this campus?')) return;
    await campusApi.remove(id);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Campuses"
        subtitle="Manage campuses under each institution"
        action={<button className="btn-primary" onClick={openCreate}>+ Add Campus</button>}
      />
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : campuses.length === 0 ? (
          <EmptyState title="No campuses yet" description="Add campuses under your institutions" action={<button className="btn-primary" onClick={openCreate}>Add Campus</button>} />
        ) : (
          <table className="table-auto w-full">
            <thead>
              <tr>
                <th>Campus Name</th>
                <th>Institution</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {campuses.map((c) => (
                <tr key={c._id}>
                  <td className="font-medium text-gray-900">{c.name}</td>
                  <td className="text-gray-500">{c.institution?.name || '—'}</td>
                  <td className="text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="text-xs text-electric-500 hover:underline" onClick={() => openEdit(c)}>Edit</button>
                      <button className="text-xs text-red-500 hover:underline" onClick={() => handleDelete(c._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Campus' : 'Add Campus'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <div>
            <label className="label">Campus Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Main Campus" />
          </div>
          <div>
            <label className="label">Institution *</label>
            <select className="input" required value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })}>
              <option value="">Select institution</option>
              {institutions.map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
