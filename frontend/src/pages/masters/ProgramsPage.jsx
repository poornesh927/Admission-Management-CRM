import React, { useEffect, useState } from 'react';
import { programApi, departmentApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

const QUOTA_TYPES = ['KCET', 'COMEDK', 'Management'];
const EMPTY_FORM = {
  name: '', code: '', department: '', courseType: 'UG',
  entryType: 'Regular', admissionMode: 'Both', totalIntake: '', academicYear: '2025-26',
  quotas: [], supernumerarySeats: { total: 0 },
};

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([programApi.getAll(), departmentApi.getAll()])
      .then(([p, d]) => { setPrograms(p.data); setDepartments(d.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const quotaSum = form.quotas.reduce((s, q) => s + Number(q.totalSeats || 0), 0);
  const quotaMismatch = form.totalIntake && quotaSum !== Number(form.totalIntake);

  const setQuotaSeats = (type, seats) => {
    setForm((prev) => {
      const existing = prev.quotas.find((q) => q.quotaType === type);
      if (existing) {
        return { ...prev, quotas: prev.quotas.map((q) => q.quotaType === type ? { ...q, totalSeats: seats } : q) };
      }
      return { ...prev, quotas: [...prev.quotas, { quotaType: type, totalSeats: seats }] };
    });
  };

  const toggleQuota = (type) => {
    setForm((prev) => {
      const has = prev.quotas.find((q) => q.quotaType === type);
      if (has) return { ...prev, quotas: prev.quotas.filter((q) => q.quotaType !== type) };
      return { ...prev, quotas: [...prev.quotas, { quotaType: type, totalSeats: 0 }] };
    });
  };

  const getQuotaSeats = (type) => form.quotas.find((q) => q.quotaType === type)?.totalSeats ?? '';
  const hasQuota = (type) => !!form.quotas.find((q) => q.quotaType === type);

  const openCreate = () => { setEditItem(null); setForm(EMPTY_FORM); setError(''); setModalOpen(true); };
  const openEdit = (prog) => {
    setEditItem(prog);
    setForm({
      name: prog.name, code: prog.code,
      department: prog.department?._id || prog.department,
      courseType: prog.courseType, entryType: prog.entryType,
      admissionMode: prog.admissionMode || 'Both',
      totalIntake: prog.totalIntake, academicYear: prog.academicYear,
      quotas: prog.quotas.map((q) => ({ quotaType: q.quotaType, totalSeats: q.totalSeats })),
      supernumerarySeats: { total: prog.supernumerarySeats?.total || 0 },
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (quotaMismatch) { setError(`Quota sum (${quotaSum}) must equal Total Intake (${form.totalIntake})`); return; }
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, totalIntake: Number(form.totalIntake) };
      if (editItem) await programApi.update(editItem._id, payload);
      else await programApi.create(payload);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this program?')) return;
    await programApi.remove(id);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Programs"
        subtitle="Configure academic programs and seat quotas"
        action={<button className="btn-primary" onClick={openCreate}>+ Add Program</button>}
      />
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : programs.length === 0 ? (
          <EmptyState title="No programs yet" action={<button className="btn-primary" onClick={openCreate}>Add Program</button>} />
        ) : (
          <table className="table-auto w-full">
            <thead>
              <tr>
                <th>Program</th>
                <th>Code</th>
                <th>Type</th>
                <th>Mode</th>
                <th>Intake</th>
                <th>Quotas</th>
                <th>Year</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {programs.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="font-medium text-gray-900">{p.name}</div>
                    <div className="text-xs text-gray-400">{p.department?.name}</div>
                  </td>
                  <td><span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{p.code}</span></td>
                  <td><span className="badge-applied">{p.courseType} · {p.entryType}</span></td>
                  <td><span className="text-xs text-gray-600">{p.admissionMode || 'Both'}</span></td>
                  <td className="font-semibold">{p.totalIntake}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {p.quotas.map((q) => (
                        <span key={q.quotaType} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                          {q.quotaType}: {q.filledSeats}/{q.totalSeats}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="text-gray-500">{p.academicYear}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="text-xs text-electric-500 hover:underline" onClick={() => openEdit(p)}>Edit</button>
                      <button className="text-xs text-red-500 hover:underline" onClick={() => handleDelete(p._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Program' : 'Add Program'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Program Name *</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. B.E. Computer Science & Engineering" />
            </div>
            <div>
              <label className="label">Program Code *</label>
              <input className="input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. CSE" maxLength={8} />
            </div>
            <div>
              <label className="label">Academic Year *</label>
              <input className="input" required value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="2025-26" />
            </div>
            <div>
              <label className="label">Course Type *</label>
              <select className="input" value={form.courseType} onChange={(e) => setForm({ ...form, courseType: e.target.value })}>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
              </select>
            </div>
            <div>
              <label className="label">Entry Type *</label>
              <select className="input" value={form.entryType} onChange={(e) => setForm({ ...form, entryType: e.target.value })}>
                <option value="Regular">Regular</option>
                <option value="Lateral">Lateral</option>
              </select>
            </div>
            <div>
              <label className="label">Admission Mode *</label>
              <select className="input" value={form.admissionMode} onChange={(e) => setForm({ ...form, admissionMode: e.target.value })}>
                <option value="Both">Both</option>
                <option value="Government">Government</option>
                <option value="Management">Management</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Department *</label>
              <select className="input" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                <option value="">Select department</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name} — {d.campus?.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Total Intake *</label>
              <input className="input" type="number" required min={1} value={form.totalIntake} onChange={(e) => setForm({ ...form, totalIntake: e.target.value })} placeholder="e.g. 120" />
            </div>
            <div>
              <label className="label">Supernumerary Seats</label>
              <input className="input" type="number" min={0} value={form.supernumerarySeats.total} onChange={(e) => setForm({ ...form, supernumerarySeats: { total: Number(e.target.value) } })} />
            </div>
          </div>

          {/* Quota Builder */}
          <div>
            <label className="label">Quota Seat Distribution</label>
            <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
              {QUOTA_TYPES.map((type) => (
                <div key={type} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={`quota-${type}`}
                    checked={hasQuota(type)}
                    onChange={() => toggleQuota(type)}
                    className="w-4 h-4 accent-electric-500"
                  />
                  <label htmlFor={`quota-${type}`} className="w-28 text-sm font-medium text-gray-700">{type}</label>
                  {hasQuota(type) && (
                    <input
                      type="number"
                      min={0}
                      className="input max-w-[120px]"
                      placeholder="Seats"
                      value={getQuotaSeats(type)}
                      onChange={(e) => setQuotaSeats(type, Number(e.target.value))}
                    />
                  )}
                </div>
              ))}
              {/* Validation indicator */}
              {form.totalIntake && form.quotas.length > 0 && (
                <div className={`mt-2 text-xs font-medium px-3 py-2 rounded-lg flex items-center gap-2 ${quotaMismatch ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-600 border border-green-200'}`}>
                  {quotaMismatch ? (
                    <><span>✗</span> Quota sum: {quotaSum} ≠ Total Intake: {form.totalIntake} (difference: {Math.abs(Number(form.totalIntake) - quotaSum)})</>
                  ) : (
                    <><span>✓</span> Quota distribution matches total intake ({quotaSum} seats)</>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving || quotaMismatch}>
              {saving ? 'Saving...' : editItem ? 'Update Program' : 'Create Program'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
