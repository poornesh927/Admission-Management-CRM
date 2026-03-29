import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { applicantApi, allocationApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';

const DOC_STATUSES = ['Pending', 'Submitted', 'Verified'];

const EMPTY_FEE = {
  amount: '',
  paymentMode: 'Online',
  transactionId: '',
  receiptNumber: '',
  paidOn: new Date().toISOString().split('T')[0],
  remarks: '',
};

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm text-gray-900 font-medium">{value || '—'}</span>
    </div>
  );
}

export default function ApplicantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingDoc, setUpdatingDoc] = useState(null);

  // Fee modal state
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [feeForm, setFeeForm] = useState(EMPTY_FEE);
  const [savingFee, setSavingFee] = useState(false);
  const [feeError, setFeeError] = useState('');

  const load = () => {
    setLoading(true);
    applicantApi.getOne(id)
      .then((r) => setApplicant(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  // FIX: use server response to update docs — avoids _id ObjectId comparison bugs
  const handleDocStatus = async (docId, currentStatus) => {
    const next = DOC_STATUSES[(DOC_STATUSES.indexOf(currentStatus) + 1) % DOC_STATUSES.length];
    setUpdatingDoc(docId);
    try {
      const res = await applicantApi.updateDocs(id, { docId, status: next });
      setApplicant((prev) => ({ ...prev, documents: res.data.documents }));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update document');
    } finally {
      setUpdatingDoc(null);
    }
  };

  const openFeeModal = () => {
    if (applicant.feeDetails) {
      setFeeForm({
        amount: applicant.feeDetails.amount || '',
        paymentMode: applicant.feeDetails.paymentMode || 'Online',
        transactionId: applicant.feeDetails.transactionId || '',
        receiptNumber: applicant.feeDetails.receiptNumber || '',
        paidOn: applicant.feeDetails.paidOn
          ? new Date(applicant.feeDetails.paidOn).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        remarks: applicant.feeDetails.remarks || '',
      });
    } else {
      setFeeForm(EMPTY_FEE);
    }
    setFeeError('');
    setFeeModalOpen(true);
  };

  const handleMarkPaid = async (e) => {
    e.preventDefault();
    if (!feeForm.amount || Number(feeForm.amount) <= 0) {
      setFeeError('Please enter a valid fee amount');
      return;
    }
    setSavingFee(true);
    setFeeError('');
    try {
      const res = await applicantApi.updateFee(id, {
        feeStatus: 'Paid',
        feeDetails: { ...feeForm, amount: Number(feeForm.amount) },
      });
      setApplicant((prev) => ({
        ...prev,
        feeStatus: res.data.feeStatus,
        feeDetails: res.data.feeDetails,
      }));
      setFeeModalOpen(false);
    } catch (err) {
      setFeeError(err.response?.data?.message || 'Failed to update fee');
    } finally {
      setSavingFee(false);
    }
  };

  const handleMarkPending = async () => {
    if (!window.confirm('Are you sure you want to mark fee as Pending? This will clear payment details.')) return;
    try {
      const res = await applicantApi.updateFee(id, { feeStatus: 'Pending' });
      setApplicant((prev) => ({ ...prev, feeStatus: res.data.feeStatus, feeDetails: null }));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update fee');
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;
  if (!applicant) return <div className="text-center py-24 text-gray-400">Applicant not found.</div>;

  const pct = applicant.maxMarks
    ? ((applicant.marksObtained / applicant.maxMarks) * 100).toFixed(1)
    : null;

  const verifiedCount = applicant.documents.filter((d) => d.status === 'Verified').length;
  const docProgress = applicant.documents.length > 0
    ? Math.round((verifiedCount / applicant.documents.length) * 100)
    : 0;

  const docStatusColor = {
    Pending: 'bg-amber-100 text-amber-700 hover:bg-amber-200',
    Submitted: 'bg-blue-100 text-blue-700 hover:bg-blue-200',
    Verified: 'bg-green-100 text-green-700 hover:bg-green-200',
  };

  const isConfirmed = applicant.admissionStatus === 'Confirmed';
  const canReject = applicant.admissionStatus === 'Applied' || applicant.admissionStatus === 'Allocated';

  const handleReject = async () => {
    if (!window.confirm('Reject this applicant? This cannot be undone.')) return;
    try {
      await allocationApi.reject({ applicantId: applicant._id });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject applicant');
    }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader
        title={`${applicant.firstName} ${applicant.lastName}`}
        subtitle={`Applicant ID: ${applicant._id}`}
        action={
          <div className="flex gap-2">
            {canReject && (
              <button className="px-3 py-1.5 text-sm font-medium text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors" onClick={handleReject}>
                Reject Applicant
              </button>
            )}
            <button className="btn-secondary" onClick={() => navigate('/applicants')}>
              ← Back to Applicants
            </button>
          </div>
        }
      />

      {/* Admission Number Banner */}
      {applicant.admissionNumber && (
        <div className="mb-5 px-5 py-4 rounded-xl bg-green-50 border border-green-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-0.5">Admission Number</p>
            <p className="font-mono font-bold text-green-800 text-lg tracking-widest">{applicant.admissionNumber}</p>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(applicant.admissionNumber)}
            className="text-xs text-green-600 hover:text-green-800 border border-green-300 px-3 py-1.5 rounded-lg hover:bg-green-100 transition-colors"
          >
            Copy
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Personal Info */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading font-semibold text-base text-gray-800">Personal Information</h2>
              <StatusBadge status={applicant.admissionStatus} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InfoRow label="Full Name" value={`${applicant.firstName} ${applicant.lastName}`} />
              <InfoRow label="Email" value={applicant.email} />
              <InfoRow label="Phone" value={applicant.phone} />
              <InfoRow label="Date of Birth" value={applicant.dob ? new Date(applicant.dob).toLocaleDateString('en-IN') : '—'} />
              <InfoRow label="Gender" value={applicant.gender} />
              <InfoRow label="Category" value={applicant.category} />
            </div>
          </div>

          {/* Admission Details */}
          <div className="card p-5">
            <h2 className="font-heading font-semibold text-base text-gray-800 mb-4">Admission Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <InfoRow label="Program" value={applicant.program?.name} />
              <InfoRow label="Program Code" value={applicant.program?.code} />
              <InfoRow label="Course Type" value={applicant.program?.courseType} />
              <InfoRow label="Entry Type" value={applicant.entryType} />
              <InfoRow label="Quota Type" value={applicant.quotaType} />
              <InfoRow label="Academic Year" value={applicant.program?.academicYear} />
              {applicant.allotmentNumber && (
                <InfoRow label="Allotment Number" value={applicant.allotmentNumber} />
              )}
            </div>
          </div>

          {/* Academic Details */}
          <div className="card p-5">
            <h2 className="font-heading font-semibold text-base text-gray-800 mb-4">Academic Details</h2>
            <div className="grid grid-cols-3 gap-4">
              <InfoRow label="Qualifying Exam" value={applicant.qualifyingExam} />
              <InfoRow label="Marks Obtained" value={`${applicant.marksObtained} / ${applicant.maxMarks}`} />
              <InfoRow label="Percentage" value={pct ? `${pct}%` : '—'} />
            </div>
            {pct && (
              <div className="mt-4">
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-electric-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">

          {/* ── FEE STATUS CARD ── */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading font-semibold text-base text-gray-800">Fee Payment</h2>
              <StatusBadge status={applicant.feeStatus} />
            </div>

            {applicant.feeStatus === 'Paid' && applicant.feeDetails ? (
              /* Paid — show receipt details */
              <div className="space-y-2 mb-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Amount Paid</span>
                    <span className="font-bold text-green-700">
                      ₹{Number(applicant.feeDetails.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Payment Mode</span>
                    <span className="font-medium text-gray-800">{applicant.feeDetails.paymentMode}</span>
                  </div>
                  {applicant.feeDetails.transactionId && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Transaction ID</span>
                      <span className="font-mono text-gray-800">{applicant.feeDetails.transactionId}</span>
                    </div>
                  )}
                  {applicant.feeDetails.receiptNumber && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Receipt No.</span>
                      <span className="font-medium text-gray-800">{applicant.feeDetails.receiptNumber}</span>
                    </div>
                  )}
                  {applicant.feeDetails.paidOn && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Paid On</span>
                      <span className="font-medium text-gray-800">
                        {new Date(applicant.feeDetails.paidOn).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  )}
                  {applicant.feeDetails.remarks && (
                    <div className="pt-1 border-t border-green-200">
                      <p className="text-xs text-gray-500">Remarks: {applicant.feeDetails.remarks}</p>
                    </div>
                  )}
                </div>

                {!isConfirmed && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={openFeeModal}
                      className="flex-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-electric-200 text-electric-600 hover:bg-electric-50 transition-colors"
                    >
                      Edit Details
                    </button>
                    <button
                      onClick={handleMarkPending}
                      className="flex-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Mark Pending
                    </button>
                  </div>
                )}
                {isConfirmed && (
                  <p className="text-xs text-gray-400 mt-1">Fee record locked after admission confirmation.</p>
                )}
              </div>
            ) : (
              /* Pending — show record payment button */
              <div>
                <p className="text-sm text-gray-500 mb-3">
                  No fee payment recorded yet. Once the applicant pays the admission fee, record the payment details here.
                </p>
                <button
                  onClick={openFeeModal}
                  disabled={isConfirmed}
                  className="w-full btn-primary py-2 text-sm"
                >
                  + Record Fee Payment
                </button>
              </div>
            )}
          </div>

          {/* Document Checklist */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-heading font-semibold text-base text-gray-800">Documents</h2>
              <span className="text-xs text-gray-400">{verifiedCount}/{applicant.documents.length} verified</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-4">
              <div className="h-full bg-green-500 rounded-full transition-all duration-500"
                style={{ width: `${docProgress}%` }} />
            </div>

            <div className="space-y-2">
              {applicant.documents.map((doc) => (
                <div key={doc._id} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-700 flex-1 leading-snug">{doc.name}</span>
                  <button
                    disabled={updatingDoc === doc._id}
                    onClick={() => handleDocStatus(doc._id, doc.status)}
                    className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors flex-shrink-0 cursor-pointer ${docStatusColor[doc.status]}`}
                  >
                    {updatingDoc === doc._id ? '...' : doc.status}
                  </button>
                </div>
              ))}
              {applicant.documents.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">No documents assigned</p>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-3">
              Click status to cycle: <span className="text-amber-600">Pending</span> → <span className="text-blue-600">Submitted</span> → <span className="text-green-600">Verified</span>
            </p>
          </div>

          {/* Meta */}
          <div className="card p-5">
            <h2 className="font-heading font-semibold text-sm text-gray-500 uppercase tracking-wider mb-2">Record Info</h2>
            <p className="text-sm text-gray-800 font-medium">{applicant.createdBy?.name || '—'}</p>
            <p className="text-xs text-gray-400">Registered on {new Date(applicant.createdAt).toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Fee Payment Modal */}
      <Modal isOpen={feeModalOpen} onClose={() => setFeeModalOpen(false)} title="Record Fee Payment" size="md">
        <form onSubmit={handleMarkPaid} className="space-y-4">
          {feeError && (
            <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{feeError}</div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800">
            <strong>Applicant:</strong> {applicant.firstName} {applicant.lastName}<br />
            <strong>Program:</strong> {applicant.program?.name} ({applicant.quotaType})
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Fee Amount (₹) *</label>
              <input
                className="input"
                type="number"
                required
                min={1}
                placeholder="e.g. 85000"
                value={feeForm.amount}
                onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Payment Mode *</label>
              <select
                className="input"
                value={feeForm.paymentMode}
                onChange={(e) => setFeeForm({ ...feeForm, paymentMode: e.target.value })}
              >
                {['Online', 'UPI', 'Cash', 'DD', 'Cheque'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Payment Date *</label>
              <input
                className="input"
                type="date"
                required
                value={feeForm.paidOn}
                onChange={(e) => setFeeForm({ ...feeForm, paidOn: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Transaction / Reference ID</label>
              <input
                className="input"
                placeholder="e.g. TXN123456789"
                value={feeForm.transactionId}
                onChange={(e) => setFeeForm({ ...feeForm, transactionId: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Receipt Number</label>
              <input
                className="input"
                placeholder="e.g. RCP-2025-001"
                value={feeForm.receiptNumber}
                onChange={(e) => setFeeForm({ ...feeForm, receiptNumber: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <label className="label">Remarks / Notes</label>
              <textarea
                className="input"
                rows={2}
                placeholder="Any additional notes..."
                value={feeForm.remarks}
                onChange={(e) => setFeeForm({ ...feeForm, remarks: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" className="btn-secondary" onClick={() => setFeeModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={savingFee}>
              {savingFee ? 'Saving...' : '✓ Mark as Paid'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

