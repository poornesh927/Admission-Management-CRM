import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicantApi, programApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';

const EMPTY_FORM = {
  firstName: '', lastName: '', email: '', phone: '',
  dob: '', gender: '', category: '', entryType: 'Regular',
  quotaType: '', program: '', allotmentNumber: '',
  qualifyingExam: '', marksObtained: '', maxMarks: '',
};

export default function CreateApplicantPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [programs, setPrograms] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    programApi.getAll().then((r) => setPrograms(r.data)).catch(console.error);
  }, []);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        marksObtained: Number(form.marksObtained),
        maxMarks: Number(form.maxMarks),
      };
      await applicantApi.create(payload);
      navigate('/applicants');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create applicant');
    } finally {
      setSaving(false);
    }
  };

  const showAllotment = ['KCET', 'COMEDK'].includes(form.quotaType);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New Applicant"
        subtitle="Register a new admission applicant"
        action={
          <button className="btn-secondary" onClick={() => navigate('/applicants')}>
            ← Back
          </button>
        }
      />

      <div className="card p-6">
        {error && (
          <div className="mb-5 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Personal Info */}
          <div>
            <h3 className="font-heading font-semibold text-sm text-gray-500 uppercase tracking-wider mb-3">Personal Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">First Name *</label>
                <input className="input" required value={form.firstName} onChange={(e) => set('firstName', e.target.value)} placeholder="Rahul" />
              </div>
              <div>
                <label className="label">Last Name *</label>
                <input className="input" required value={form.lastName} onChange={(e) => set('lastName', e.target.value)} placeholder="Sharma" />
              </div>
              <div>
                <label className="label">Email *</label>
                <input className="input" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="rahul@example.com" />
              </div>
              <div>
                <label className="label">Phone *</label>
                <input className="input" required value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9876543210" maxLength={10} />
              </div>
              <div>
                <label className="label">Date of Birth *</label>
                <input className="input" type="date" required value={form.dob} onChange={(e) => set('dob', e.target.value)} />
              </div>
              <div>
                <label className="label">Gender *</label>
                <select className="input" required value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option value="">Select gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label">Category *</label>
                <select className="input" required value={form.category} onChange={(e) => set('category', e.target.value)}>
                  <option value="">Select category</option>
                  {['GM', 'SC', 'ST', 'OBC', 'EWS'].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Admission Info */}
          <div>
            <h3 className="font-heading font-semibold text-sm text-gray-500 uppercase tracking-wider mb-3">Admission Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Entry Type *</label>
                <select className="input" required value={form.entryType} onChange={(e) => set('entryType', e.target.value)}>
                  <option value="Regular">Regular</option>
                  <option value="Lateral">Lateral</option>
                </select>
              </div>
              <div>
                <label className="label">Quota Type *</label>
                <select className="input" required value={form.quotaType} onChange={(e) => set('quotaType', e.target.value)}>
                  <option value="">Select quota</option>
                  {['KCET', 'COMEDK', 'Management'].map((q) => <option key={q}>{q}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Program *</label>
                <select className="input" required value={form.program} onChange={(e) => set('program', e.target.value)}>
                  <option value="">Select program</option>
                  {programs.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.code}) — {p.courseType} · {p.academicYear}
                    </option>
                  ))}
                </select>
              </div>
              {showAllotment && (
                <div className="col-span-2">
                  <label className="label">Allotment Number (Govt)</label>
                  <input className="input" value={form.allotmentNumber} onChange={(e) => set('allotmentNumber', e.target.value)} placeholder="e.g. KCET-2025-XXXXXX" />
                </div>
              )}
            </div>
          </div>

          {/* Academic Info */}
          <div>
            <h3 className="font-heading font-semibold text-sm text-gray-500 uppercase tracking-wider mb-3">Academic Details</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-3">
                <label className="label">Qualifying Exam *</label>
                <input className="input" required value={form.qualifyingExam} onChange={(e) => set('qualifyingExam', e.target.value)} placeholder="e.g. PUC / 12th / Diploma" />
              </div>
              <div>
                <label className="label">Marks Obtained *</label>
                <input className="input" type="number" required min={0} value={form.marksObtained} onChange={(e) => set('marksObtained', e.target.value)} placeholder="e.g. 540" />
              </div>
              <div>
                <label className="label">Maximum Marks *</label>
                <input className="input" type="number" required min={1} value={form.maxMarks} onChange={(e) => set('maxMarks', e.target.value)} placeholder="e.g. 600" />
              </div>
              {form.marksObtained && form.maxMarks && (
                <div className="flex items-end pb-2">
                  <div className="text-sm font-semibold text-electric-600">
                    {((Number(form.marksObtained) / Number(form.maxMarks)) * 100).toFixed(1)}%
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" className="btn-secondary" onClick={() => navigate('/applicants')}>Cancel</button>
            <button type="submit" className="btn-primary flex items-center gap-2" disabled={saving}>
              {saving && <Spinner size="sm" className="text-white" />}
              {saving ? 'Registering...' : 'Register Applicant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
