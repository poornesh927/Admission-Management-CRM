import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, RoleRoute, PublicRoute } from './routes/index';
import SidebarLayout from './components/SidebarLayout';

// Auth
import LoginPage from './pages/auth/LoginPage';

// Dashboard (all roles)
import DashboardPage from './pages/dashboard/DashboardPage';

// Masters (admin only)
import InstitutionsPage  from './pages/masters/InstitutionsPage';
import CampusesPage      from './pages/masters/CampusesPage';
import DepartmentsPage   from './pages/masters/DepartmentsPage';
import ProgramsPage      from './pages/masters/ProgramsPage';

// Applicants (admin + officer)
import ApplicantsPage      from './pages/applicants/ApplicantsPage';
import ApplicantDetailPage from './pages/applicants/ApplicantDetailPage';
import CreateApplicantPage from './pages/applicants/CreateApplicantPage';

// Allocation (admin + officer)
import AllocationPage from './pages/allocation/AllocationPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ── Public ── */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          {/* ── All authenticated users ── */}
          <Route element={<ProtectedRoute />}>
            <Route element={<SidebarLayout />}>

              {/* Dashboard: admin | officer | management */}
              <Route path="/dashboard" element={<DashboardPage />} />

              {/* Masters: admin only */}
              <Route element={<RoleRoute roles={['admin']} />}>
                <Route path="/masters/institutions" element={<InstitutionsPage />} />
                <Route path="/masters/campuses"     element={<CampusesPage />} />
                <Route path="/masters/departments"  element={<DepartmentsPage />} />
                <Route path="/masters/programs"     element={<ProgramsPage />} />
              </Route>

              {/* Applicants + Allocation: admin + officer */}
              <Route element={<RoleRoute roles={['admin', 'officer']} />}>
                <Route path="/applicants"     element={<ApplicantsPage />} />
                <Route path="/applicants/new" element={<CreateApplicantPage />} />
                <Route path="/applicants/:id" element={<ApplicantDetailPage />} />
                <Route path="/allocation"     element={<AllocationPage />} />
              </Route>

            </Route>
          </Route>

          {/* ── Fallback redirects ── */}
          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
