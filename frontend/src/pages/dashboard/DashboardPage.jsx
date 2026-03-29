import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { dashboardApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';

function SummaryCard({ label, value, color, icon }) {
  const colorMap = {
    blue:   'bg-blue-50   text-blue-600   border-blue-100',
    green:  'bg-green-50  text-green-600  border-green-100',
    amber:  'bg-amber-50  text-amber-600  border-amber-100',
    red:    'bg-red-50    text-red-600    border-red-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };
  return (
    <div className={`card p-5 border ${colorMap[color] || 'border-gray-100'}`}>
      <div className="flex items-start justify-between mb-2">
        <p className="text-xs font-semibold uppercase tracking-wider opacity-60">{label}</p>
        {icon && <span className="text-lg opacity-40">{icon}</span>}
      </div>
      <p className="font-heading font-bold text-3xl">{value ?? '—'}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  // Management role cannot navigate to /applicants/:id (route blocked by RoleRoute)
  const canNavigateToApplicant = user?.role === 'admin' || user?.role === 'officer';

  useEffect(() => {
    dashboardApi.getSummary()
      .then((res) => setData(res.data))
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64 text-red-500 text-sm">{error}</div>
    );
  }

  const { summary, programStats, pendingDocApplicants, pendingFeeApplicants } = data || {};

  const chartData = (programStats || []).map((p) => ({
    name: p.code,
    KCET:       p.quotaBreakdown?.KCET?.filled       || 0,
    COMEDK:     p.quotaBreakdown?.COMEDK?.filled     || 0,
    Management: p.quotaBreakdown?.Management?.filled || 0,
  }));

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Admissions overview for the current academic year"
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <SummaryCard label="Total Intake"    value={summary?.totalIntake}      color="blue"   icon="🎓" />
        <SummaryCard label="Confirmed"       value={summary?.confirmedCount}   color="green"  icon="✅" />
        <SummaryCard label="Remaining Seats" value={summary?.totalRemaining}   color="purple" icon="💺" />
        <SummaryCard label="Pending Docs"    value={summary?.pendingDocsCount} color="amber"  icon="📄" />
        <SummaryCard label="Pending Fees"    value={summary?.pendingFeeCount}  color="red"    icon="💰" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Bar chart */}
        <div className="card p-5">
          <h2 className="font-heading font-semibold text-base text-gray-800 mb-4">Quota-wise Seat Fill</h2>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="KCET"       fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="COMEDK"     fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Management" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Program table */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-heading font-semibold text-base text-gray-800">Program-wise Status</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Intake</th>
                  <th>KCET</th>
                  <th>COMEDK</th>
                  <th>Mgmt</th>
                  <th>Remaining</th>
                </tr>
              </thead>
              <tbody>
                {(programStats || []).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="font-medium text-gray-900">{p.code}</div>
                      <div className="text-xs text-gray-400">{p.courseType}</div>
                    </td>
                    <td>{p.intake}</td>
                    <td>{p.quotaBreakdown?.KCET     ? `${p.quotaBreakdown.KCET.filled}/${p.quotaBreakdown.KCET.total}` : '—'}</td>
                    <td>{p.quotaBreakdown?.COMEDK   ? `${p.quotaBreakdown.COMEDK.filled}/${p.quotaBreakdown.COMEDK.total}` : '—'}</td>
                    <td>{p.quotaBreakdown?.Management ? `${p.quotaBreakdown.Management.filled}/${p.quotaBreakdown.Management.total}` : '—'}</td>
                    <td>
                      <span className={`font-semibold ${p.remaining === 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {p.remaining}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!programStats || programStats.length === 0) && (
                  <tr>
                    <td colSpan={6} className="text-center text-gray-400 py-8">No programs configured</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pending docs */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-heading font-semibold text-base text-gray-800">Pending Documents</h2>
            <span className="badge-pending">{pendingDocApplicants?.length || 0}</span>
          </div>
          <div className="divide-y divide-gray-50">
            {(pendingDocApplicants || []).slice(0, 8).map((a) => (
              <div
                key={a._id}
                className={`flex items-center justify-between px-5 py-3 transition-colors
                  ${canNavigateToApplicant ? 'hover:bg-gray-50 cursor-pointer' : 'cursor-default'}`}
                onClick={() => canNavigateToApplicant && navigate(`/applicants/${a._id}`)}
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.firstName} {a.lastName}</p>
                  <p className="text-xs text-gray-400">{a.program?.name || a.program?.code}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.admissionStatus} />
                  {canNavigateToApplicant && <span className="text-electric-400 text-xs font-bold">→</span>}
                </div>
              </div>
            ))}
            {(!pendingDocApplicants || pendingDocApplicants.length === 0) && (
              <p className="text-center text-sm text-gray-400 py-8">All documents up to date ✓</p>
            )}
          </div>
          {canNavigateToApplicant && (pendingDocApplicants?.length || 0) > 8 && (
            <div className="px-5 py-3 border-t border-gray-50">
              <button className="text-xs text-electric-500 hover:underline" onClick={() => navigate('/applicants')}>
                View all applicants →
              </button>
            </div>
          )}
        </div>

        {/* Pending fees */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-heading font-semibold text-base text-gray-800">Pending Fees</h2>
            <span className="badge-pending">{pendingFeeApplicants?.length || 0}</span>
          </div>
          <div className="divide-y divide-gray-50">
            {(pendingFeeApplicants || []).slice(0, 8).map((a) => (
              <div
                key={a._id}
                className={`flex items-center justify-between px-5 py-3 transition-colors
                  ${canNavigateToApplicant ? 'hover:bg-gray-50 cursor-pointer' : 'cursor-default'}`}
                onClick={() => canNavigateToApplicant && navigate(`/applicants/${a._id}`)}
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.firstName} {a.lastName}</p>
                  <p className="text-xs text-gray-400">{a.program?.name || a.program?.code}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status="Pending" />
                  {canNavigateToApplicant && <span className="text-electric-400 text-xs font-bold">→</span>}
                </div>
              </div>
            ))}
            {(!pendingFeeApplicants || pendingFeeApplicants.length === 0) && (
              <p className="text-center text-sm text-gray-400 py-8">No pending fees ✓</p>
            )}
          </div>
          {canNavigateToApplicant && (pendingFeeApplicants?.length || 0) > 8 && (
            <div className="px-5 py-3 border-t border-gray-50">
              <button className="text-xs text-electric-500 hover:underline" onClick={() => navigate('/applicants')}>
                View all applicants →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
