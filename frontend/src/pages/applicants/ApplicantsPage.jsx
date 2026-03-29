import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicantApi, programApi, allocationApi } from '../../api';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

export default function ApplicantsPage() {
  const navigate = useNavigate();
  const [applicants, setApplicants] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', quotaType: '', admissionStatus: '', program: '' });
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15, ...filters };
    Object.keys(params).forEach((k) => !params[k] && delete params[k]);
    applicantApi.getAll(params)
      .then((r) => { setApplicants(r.data.applicants); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { programApi.getAll().then((r) => setPrograms(r.data)).catch(() => {}); }, []);

  const setFilter = (key, val) => { setFilters((prev) => ({ ...prev, [key]: val })); setPage(1); };

  const handleReject = async (e, applicantId) => {
    e.stopPropagation();
    if (!window.confirm('Reject this applicant? This cannot be undone.')) return;
    try {
      await allocationApi.reject({ applicantId });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject applicant');
    }
  };
  const pages = Math.ceil(total / 15);

  const percentStr = (obt, max) => max ? `${((obt / max) * 100).toFixed(1)}%` : '—';

  return (
    <div>
      <PageHeader
        title="Applicants"
        subtitle={`${total} total applicant${total !== 1 ? 's' : ''}`}
        action={
          <button className="btn-primary" onClick={() => navigate('/applicants/new')}>
            + New Applicant
          </button>
        }
      />

      {/* Filters */}
      <div className="card p-4 mb-5 flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search name or email..."
          value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)}
        />
        <select className="input max-w-[160px]" value={filters.quotaType} onChange={(e) => setFilter('quotaType', e.target.value)}>
          <option value="">All Quotas</option>
          {['KCET', 'COMEDK', 'Management'].map((q) => <option key={q}>{q}</option>)}
        </select>
        <select className="input max-w-[180px]" value={filters.admissionStatus} onChange={(e) => setFilter('admissionStatus', e.target.value)}>
          <option value="">All Statuses</option>
          {['Applied', 'Allocated', 'Confirmed', 'Rejected'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input max-w-[200px]" value={filters.program} onChange={(e) => setFilter('program', e.target.value)}>
          <option value="">All Programs</option>
          {programs.map((p) => <option key={p._id} value={p._id}>{p.code} — {p.courseType}</option>)}
        </select>
        {(filters.search || filters.quotaType || filters.admissionStatus || filters.program) && (
          <button className="btn-secondary text-sm" onClick={() => setFilters({ search: '', quotaType: '', admissionStatus: '', program: '' })}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : applicants.length === 0 ? (
          <EmptyState
            title="No applicants found"
            description="Try adjusting your filters or register a new applicant"
            action={<button className="btn-primary" onClick={() => navigate('/applicants/new')}>Register Applicant</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Program</th>
                    <th>Quota</th>
                    <th>Category</th>
                    <th>Score</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {applicants.map((a) => (
                    <tr key={a._id} className="cursor-pointer" onClick={() => navigate(`/applicants/${a._id}`)}>
                      <td>
                        <div className="font-medium text-gray-900">{a.firstName} {a.lastName}</div>
                        <div className="text-xs text-gray-400">{a.email}</div>
                      </td>
                      <td>
                        <div className="text-sm">{a.program?.code || '—'}</div>
                        <div className="text-xs text-gray-400">{a.program?.courseType}</div>
                      </td>
                      <td><span className="badge-applied">{a.quotaType}</span></td>
                      <td className="text-gray-500">{a.category}</td>
                      <td className="text-sm font-medium">{percentStr(a.marksObtained, a.maxMarks)}</td>
                      <td><StatusBadge status={a.feeStatus} /></td>
                      <td><StatusBadge status={a.admissionStatus} /></td>
                      <td>
                        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                          <span
                            className="text-electric-500 text-xs hover:underline cursor-pointer"
                            onClick={() => navigate(`/applicants/${a._id}`)}
                          >
                            View →
                          </span>
                          {(a.admissionStatus === 'Applied' || a.admissionStatus === 'Allocated') && (
                            <span
                              className="text-red-500 text-xs hover:underline cursor-pointer"
                              onClick={(e) => handleReject(e, a._id)}
                            >
                              Reject
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                <span className="text-xs text-gray-400">Showing {applicants.length} of {total}</span>
                <div className="flex gap-2">
                  <button className="btn-secondary text-xs py-1 px-3" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
                  <span className="text-xs text-gray-500 flex items-center px-2">{page} / {pages}</span>
                  <button className="btn-secondary text-xs py-1 px-3" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
