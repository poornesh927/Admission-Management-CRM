import React, { useEffect, useState } from 'react';
import { institutionApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

const EMPTY_FORM = { name: '', code: '', address: '' };

export default function InstitutionsPage() {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    institutionApi.getAll()
      .then((r) => setInstitutions(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setError(''); setModalOpen(true); };
  const openEdit = (inst) => { setEditItem(inst); setForm({ name: inst.name, code: inst.code, address: inst.address || '' }); setError(''); setModalOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editItem) {
        await institutionApi.update(editItem._id, form);
      } else {
        await institutionApi.create(form);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this institution?')) return;
    await institutionApi.remove(id);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Institutions"
        subtitle="Manage your educational institutions"
        action={
          <button className="btn-primary" onClick={openCreate}>
            + Add Institution
          </button>
        }
      />

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : institutions.length === 0 ? (
          <EmptyState
            title="No institutions yet"
            description="Add your first institution to get started"
            action={<button className="btn-primary" onClick={openCreate}>Add Institution</button>}
          />
        ) : (
          <table className="table-auto w-full">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Address</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {institutions.map((inst) => (
                <tr key={inst._id}>
                  <td className="font-medium text-gray-900">{inst.name}</td>
                  <td><span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{inst.code}</span></td>
                  <td className="text-gray-500 max-w-xs truncate">{inst.address || '—'}</td>
                  <td className="text-gray-400">{new Date(inst.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="text-xs text-electric-500 hover:underline" onClick={() => openEdit(inst)}>Edit</button>
                      <button className="text-xs text-red-500 hover:underline" onClick={() => handleDelete(inst._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Institution' : 'Add Institution'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <div>
            <label className="label">Institution Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. EduMerge Institute of Technology" />
          </div>
          <div>
            <label className="label">Code *</label>
            <input className="input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. EMIT" maxLength={10} />
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input" rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Full address" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
