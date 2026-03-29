import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { allocationApi, programApi, applicantApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';

const QUOTA_TYPES = ['KCET', 'COMEDK', 'Management'];

function StepIndicator({ step }) {
  const steps = ['Select Program & Quota', 'Select Applicant', 'Confirm Admission'];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const num  = i + 1;
        const active = num === step;
        const done   = num < step;
        return (
          <React.Fragment key={num}>
            <div className="flex flex-col items-center">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all
                ${done   ? 'bg-green-500 border-green-500 text-white'
                : active ? 'bg-electric-500 border-electric-500 text-white'
                :          'bg-white border-gray-200 text-gray-400'}`}
              >
                {done ? '✓' : num}
              </div>
              <span className={`text-xs mt-1 font-medium
                ${active ? 'text-electric-600' : done ? 'text-green-600' : 'text-gray-400'}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 transition-all ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function AllocationPage() {
  const navigate = useNavigate();

  // Step 1
  const [programs,       setPrograms]       = useState([]);
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedQuota,   setSelectedQuota]   = useState('');
  const [availability,   setAvailability]   = useState(null);
  const [checkingAvail,  setCheckingAvail]  = useState(false);
  const [availError,     setAvailError]     = useState('');

  // Step 2
  const [applicants,        setApplicants]        = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [allocating,        setAllocating]        = useState(false);
  const [allocError,        setAllocError]        = useState('');
  const [applicantSearch,   setApplicantSearch]   = useState('');

  // Step 3 — freshApplicant is re-fetched to get live feeStatus
  const [freshApplicant, setFreshApplicant] = useState(null);
  const [loadingFresh,   setLoadingFresh]   = useState(false);
  const [confirming,     setConfirming]     = useState(false);
  const [confirmError,   setConfirmError]   = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [successModal,   setSuccessModal]   = useState(false);

  const [step, setStep] = useState(1);

  useEffect(() => {
    programApi.getAll().then((r) => setPrograms(r.data)).catch(console.error);
  }, []);

  // ── Step 1: Check availability ──────────────────────────────────────────────
  const handleCheckAvailability = async () => {
    if (!selectedProgram || !selectedQuota) return;
    setCheckingAvail(true);
    setAvailError('');
    setAvailability(null);
    try {
      const res = await allocationApi.check({ programId: selectedProgram, quotaType: selectedQuota });
      setAvailability(res.data);
    } catch (err) {
      setAvailError(err.response?.data?.message || 'Failed to check availability');
    } finally {
      setCheckingAvail(false);
    }
  };

  const handleProceedToStep2 = async () => {
    setLoadingApplicants(true);
    setAllocError('');
    try {
      const res = await applicantApi.getAll({
        program: selectedProgram,
        quotaType: selectedQuota,
        admissionStatus: 'Applied',
        limit: 100,
      });
      setApplicants(res.data.applicants);
    } catch {
      setAllocError('Failed to load applicants');
    } finally {
      setLoadingApplicants(false);
    }
    setStep(2);
  };

  // ── Step 2: Allocate seat ────────────────────────────────────────────────────
  const handleAllocate = async () => {
    if (!selectedApplicant) return;
    setAllocating(true);
    setAllocError('');
    try {
      await allocationApi.allocate({ applicantId: selectedApplicant._id });
      setAvailability((prev) =>
        prev ? { ...prev, filledSeats: prev.filledSeats + 1, remaining: prev.remaining - 1 } : prev
      );
      // FIX: re-fetch fresh applicant data so feeStatus is live in Step 3
      setLoadingFresh(true);
      const fresh = await applicantApi.getOne(selectedApplicant._id);
      setFreshApplicant(fresh.data);
      setLoadingFresh(false);
      setStep(3);
    } catch (err) {
      setAllocError(err.response?.data?.message || 'Allocation failed');
    } finally {
      setAllocating(false);
    }
  };

  // ── Step 3: Refresh fee status on demand ────────────────────────────────────
  const handleRefreshFeeStatus = async () => {
    setLoadingFresh(true);
    try {
      const fresh = await applicantApi.getOne(selectedApplicant._id);
      setFreshApplicant(fresh.data);
    } catch {
      /* ignore */
    } finally {
      setLoadingFresh(false);
    }
  };

  // ── Step 3: Confirm admission ────────────────────────────────────────────────
  const handleConfirm = async () => {
    setConfirming(true);
    setConfirmError('');
    try {
      const res = await allocationApi.confirm({ applicantId: selectedApplicant._id });
      setAdmissionNumber(res.data.admissionNumber);
      setSuccessModal(true);
    } catch (err) {
      setConfirmError(err.response?.data?.message || 'Confirmation failed');
      // If fee not paid error, refresh the fee status display
      if (err.response?.status === 400) handleRefreshFeeStatus();
    } finally {
      setConfirming(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedProgram('');
    setSelectedQuota('');
    setAvailability(null);
    setAvailError('');
    setSelectedApplicant(null);
    setFreshApplicant(null);
    setApplicants([]);
    setAllocError('');
    setConfirmError('');
    setAdmissionNumber('');
    setApplicantSearch('');
  };

  const selectedProgramData = programs.find((p) => p._id === selectedProgram);
  const displayApplicant    = freshApplicant || selectedApplicant;
  const feePaid             = displayApplicant?.feeStatus === 'Paid';

  const filteredApplicants = applicants.filter((a) => {
    if (!applicantSearch) return true;
    const q = applicantSearch.toLowerCase();
    return (
      a.firstName.toLowerCase().includes(q) ||
      a.lastName.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Seat Allocation"
        subtitle="Allocate and confirm admission seats for applicants"
        action={step > 1 && (
          <button className="btn-secondary" onClick={handleReset}>Start Over</button>
        )}
      />

      <StepIndicator step={step} />

      {/* ═══════ STEP 1 ═══════ */}
      {step === 1 && (
        <div className="card p-6">
          <h2 className="font-heading font-semibold text-lg text-gray-800 mb-5">
            Select Program & Quota
          </h2>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div>
              <label className="label">Program *</label>
              <select
                className="input"
                value={selectedProgram}
                onChange={(e) => { setSelectedProgram(e.target.value); setAvailability(null); }}
              >
                <option value="">Select a program</option>
                {programs.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.code}) — {p.academicYear}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quota Type *</label>
              <select
                className="input"
                value={selectedQuota}
                onChange={(e) => { setSelectedQuota(e.target.value); setAvailability(null); }}
              >
                <option value="">Select quota</option>
                {QUOTA_TYPES.map((q) => <option key={q}>{q}</option>)}
              </select>
            </div>
          </div>

          <button
            className="btn-primary mb-5"
            onClick={handleCheckAvailability}
            disabled={!selectedProgram || !selectedQuota || checkingAvail}
          >
            {checkingAvail
              ? <span className="flex items-center gap-2"><Spinner size="sm" className="text-white" /> Checking...</span>
              : 'Check Seat Availability'
            }
          </button>

          {availError && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {availError}
            </div>
          )}

          {/* Availability widget */}
          {availability && (
            <div className={`rounded-xl border-2 p-5 ${availability.available ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-heading font-bold text-gray-900">{availability.program.name}</h3>
                  <p className="text-xs text-gray-500">{availability.program.academicYear} · {selectedQuota} Quota</p>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${availability.available ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                  {availability.available ? 'Seats Available' : 'QUOTA FULL'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <p className="text-2xl font-heading font-bold text-gray-800">{availability.totalSeats}</p>
                  <p className="text-xs text-gray-500">Total Seats</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-heading font-bold text-electric-600">{availability.filledSeats}</p>
                  <p className="text-xs text-gray-500">Filled</p>
                </div>
                <div className="text-center">
                  <p className={`text-2xl font-heading font-bold ${availability.remaining > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {availability.remaining}
                  </p>
                  <p className="text-xs text-gray-500">Remaining</p>
                </div>
              </div>

              <div className="h-3 bg-white/70 rounded-full overflow-hidden border border-gray-200">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${availability.available ? 'bg-electric-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min((availability.filledSeats / availability.totalSeats) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>0</span>
                <span>{Math.round((availability.filledSeats / availability.totalSeats) * 100)}% filled</span>
                <span>{availability.totalSeats}</span>
              </div>
            </div>
          )}

          {availability?.available && (
            <div className="mt-5 flex justify-end">
              <button className="btn-primary" onClick={handleProceedToStep2}>
                Proceed to Select Applicant →
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════ STEP 2 ═══════ */}
      {step === 2 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-heading font-semibold text-lg text-gray-800">Select Applicant</h2>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-500">
                Program: <strong className="text-gray-800">{selectedProgramData?.code}</strong>
              </span>
              <span className="badge-applied">{selectedQuota}</span>
              <span className="text-gray-500">
                {availability?.remaining} seat{availability?.remaining !== 1 ? 's' : ''} remaining
              </span>
            </div>
          </div>

          <p className="text-sm text-gray-400 mb-4">
            Showing applicants with status <strong>Applied</strong> for this program and quota.
          </p>

          <input
            className="input mb-4"
            placeholder="Search applicant by name or email..."
            value={applicantSearch}
            onChange={(e) => setApplicantSearch(e.target.value)}
          />

          {allocError && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {allocError}
            </div>
          )}

          {loadingApplicants ? (
            <div className="flex justify-center py-12"><Spinner size="lg" /></div>
          ) : filteredApplicants.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="font-medium mb-1">No eligible applicants</p>
              <p className="text-sm">No applicants in 'Applied' status for this program and quota.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {filteredApplicants.map((a) => (
                <div
                  key={a._id}
                  onClick={() => setSelectedApplicant(selectedApplicant?._id === a._id ? null : a)}
                  className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all
                    ${selectedApplicant?._id === a._id
                      ? 'border-electric-500 bg-electric-50'
                      : 'border-gray-100 hover:border-gray-200 bg-white hover:bg-gray-50'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0
                      ${selectedApplicant?._id === a._id ? 'border-electric-500 bg-electric-500' : 'border-gray-300'}`}
                    >
                      {selectedApplicant?._id === a._id && (
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{a.firstName} {a.lastName}</p>
                      <p className="text-xs text-gray-400">{a.email} · {a.category} · {a.entryType}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className="text-sm font-semibold text-gray-800">
                      {a.maxMarks ? `${((a.marksObtained / a.maxMarks) * 100).toFixed(1)}%` : '—'}
                    </p>
                    <p className="text-xs text-gray-400">{a.qualifyingExam}</p>
                    <StatusBadge status={a.feeStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedApplicant && (
            <div className="mt-5 p-4 bg-electric-50 border border-electric-200 rounded-xl">
              <p className="text-sm font-medium text-electric-800 mb-3">
                Selected: <strong>{selectedApplicant.firstName} {selectedApplicant.lastName}</strong>
              </p>
              {selectedApplicant.feeStatus !== 'Paid' && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg mb-3">
                  ⚠ Fee is still pending. You can allocate the seat now, but confirmation requires fee to be paid first.
                </p>
              )}
              <button
                className="btn-primary"
                onClick={handleAllocate}
                disabled={allocating}
              >
                {allocating
                  ? <span className="flex items-center gap-2"><Spinner size="sm" className="text-white" /> Allocating...</span>
                  : '🎯 Allocate Seat to This Applicant'
                }
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════ STEP 3 ═══════ */}
      {step === 3 && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h2 className="font-heading font-semibold text-lg text-gray-800">Seat Allocated Successfully</h2>
              <p className="text-sm text-gray-500">Review details and confirm to generate the admission number</p>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-5 mb-5 space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Applicant</span>
              <span className="font-medium text-gray-900">
                {displayApplicant?.firstName} {displayApplicant?.lastName}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Email</span>
              <span className="text-gray-700">{displayApplicant?.email}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Program</span>
              <span className="font-medium text-gray-900">{selectedProgramData?.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Quota</span>
              <span className="font-medium text-gray-900">{selectedQuota}</span>
            </div>
            <div className="flex justify-between text-sm items-center">
              <span className="text-gray-500">Fee Status</span>
              <div className="flex items-center gap-2">
                {loadingFresh
                  ? <Spinner size="sm" />
                  : <StatusBadge status={displayApplicant?.feeStatus} />
                }
                <button
                  onClick={handleRefreshFeeStatus}
                  disabled={loadingFresh}
                  className="text-xs text-electric-500 hover:underline disabled:opacity-40"
                  title="Refresh fee status"
                >
                  ↻ Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Fee not paid warning */}
          {!feePaid && (
            <div className="mb-5 px-4 py-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
              <p className="text-sm font-semibold mb-1">⚠ Fee not yet paid</p>
              <p className="text-xs text-amber-700 mb-3">
                The applicant's fee must be recorded as Paid before you can confirm their admission.
                Go to the applicant's profile, click <strong>"Record Fee Payment"</strong>, enter the payment details, and come back here.
              </p>
              <div className="flex gap-2">
                <button
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 hover:bg-amber-200 transition-colors"
                  onClick={() => navigate(`/applicants/${selectedApplicant._id}`)}
                >
                  Go to Applicant Profile →
                </button>
                <button
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-700 hover:bg-amber-50 transition-colors"
                  onClick={handleRefreshFeeStatus}
                  disabled={loadingFresh}
                >
                  {loadingFresh ? 'Checking...' : '↻ Check Again'}
                </button>
              </div>
            </div>
          )}

          {confirmError && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {confirmError}
            </div>
          )}

          <div className="flex gap-3">
            <button
              className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleConfirm}
              disabled={confirming || !feePaid}
              title={!feePaid ? 'Fee must be paid before confirming admission' : ''}
            >
              {confirming
                ? <><Spinner size="sm" className="text-white" /> Confirming...</>
                : '✓ Confirm Admission & Generate Number'
              }
            </button>
            <button
              className="btn-secondary"
              onClick={() => navigate(`/applicants/${selectedApplicant?._id}`)}
            >
              View Applicant Profile
            </button>
          </div>
        </div>
      )}

      {/* ═══════ SUCCESS MODAL ═══════ */}
      <Modal
        isOpen={successModal}
        onClose={() => { setSuccessModal(false); handleReset(); }}
        title="Admission Confirmed!"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-9 h-9 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="font-heading font-bold text-xl text-gray-900 mb-1">
            {displayApplicant?.firstName} {displayApplicant?.lastName}
          </h3>
          <p className="text-sm text-gray-500 mb-6">Admission confirmed successfully</p>

          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-6">
            <p className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-2">
              Admission Number
            </p>
            <p className="font-mono font-bold text-green-800 text-xl tracking-widest break-all">
              {admissionNumber}
            </p>
          </div>

          <button
            className="btn-primary w-full mb-3 flex items-center justify-center gap-2"
            onClick={() => navigator.clipboard.writeText(admissionNumber)}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copy Admission Number
          </button>
          <button
            className="btn-secondary w-full"
            onClick={() => { setSuccessModal(false); handleReset(); }}
          >
            Allocate Another Seat
          </button>
        </div>
      </Modal>
    </div>
  );
}
