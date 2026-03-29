import React, { useEffect, useState } from 'react';
import { departmentApi, campusApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

const EMPTY_FORM = { name: '', campus: '' };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([departmentApi.getAll(), campusApi.getAll()])
      .then(([d, c]) => { setDepartments(d.data); setCampuses(c.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setError(''); setModalOpen(true); };
  const openEdit = (dept) => {
    setEditItem(dept);
    setForm({ name: dept.name, campus: dept.campus?._id || dept.campus });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editItem) await departmentApi.update(editItem._id, form);
      else await departmentApi.create(form);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this department?')) return;
    await departmentApi.remove(id);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Manage departments across campuses"
        action={<button className="btn-primary" onClick={openCreate}>+ Add Department</button>}
      />
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : departments.length === 0 ? (
          <EmptyState title="No departments yet" action={<button className="btn-primary" onClick={openCreate}>Add Department</button>} />
        ) : (
          <table className="table-auto w-full">
            <thead>
              <tr>
                <th>Department</th>
                <th>Campus</th>
                <th>Institution</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d._id}>
                  <td className="font-medium text-gray-900">{d.name}</td>
                  <td className="text-gray-500">{d.campus?.name || '—'}</td>
                  <td className="text-gray-400">{d.campus?.institution?.name || '—'}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="text-xs text-electric-500 hover:underline" onClick={() => openEdit(d)}>Edit</button>
                      <button className="text-xs text-red-500 hover:underline" onClick={() => handleDelete(d._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Department' : 'Add Department'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
          <div>
            <label className="label">Department Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Computer Science & Engineering" />
          </div>
          <div>
            <label className="label">Campus *</label>
            <select className="input" required value={form.campus} onChange={(e) => setForm({ ...form, campus: e.target.value })}>
              <option value="">Select campus</option>
              {campuses.map((c) => <option key={c._id} value={c._id}>{c.name} — {c.institution?.name}</option>)}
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
