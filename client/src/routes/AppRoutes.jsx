import { Routes, Route, Navigate, Outlet, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useDemoRole } from '../context/DemoRoleContext';
import { ROLE_META } from '../utils/formatters';

import PublicNavbar from '../components/layout/PublicNavbar';
import PublicFooter from '../components/layout/PublicFooter';
import MainLayout from '../components/layout/MainLayout';

import HomePage from '../pages/public/HomePage';
import ConferenceListPage from '../pages/public/ConferenceListPage';
import ConferenceDetailsPage from '../pages/public/ConferenceDetailsPage';
import CallForPapersPage from '../pages/public/CallForPapersPage';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';

import AuthorDashboard from '../pages/author/AuthorDashboard';
import SubmissionListPage from '../pages/author/SubmissionListPage';
import PaperSubmissionPage from '../pages/author/PaperSubmissionPage';
import SubmissionDetailsPage from '../pages/author/SubmissionDetailsPage';

import ReviewerDashboard from '../pages/reviewer/ReviewerDashboard';
import AssignedPapersPage from '../pages/reviewer/AssignedPapersPage';
import ReviewPaperPage from '../pages/reviewer/ReviewPaperPage';

import ChairDashboard from '../pages/chair/ChairDashboard';
import PaperManagementPage from '../pages/chair/PaperManagementPage';
import ReviewerAssignmentPage from '../pages/chair/ReviewerAssignmentPage';
import DecisionManagementPage from '../pages/chair/DecisionManagementPage';

import OrganizerDashboard from '../pages/organizer/OrganizerDashboard';
import ConferenceManagementPage from '../pages/organizer/ConferenceManagementPage';
import ConferenceFormPage from '../pages/organizer/ConferenceFormPage';

import AdminDashboard from '../pages/admin/AdminDashboard';
import UserManagementPage from '../pages/admin/UserManagementPage';
import AuditLogPage from '../pages/admin/AuditLogPage';

import ReportsPage from '../pages/shared/ReportsPage';
import ProfilePage from '../pages/shared/ProfilePage';

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

function RoleGuard({ allowedRoles, children }) {
  const { activeRole } = useDemoRole();
  if (!allowedRoles.includes(activeRole)) {
    const home = ROLE_META[activeRole]?.dashboardPath || '/dashboard/author';
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 max-w-lg mx-auto mt-8 text-center">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900">Restricted Workspace Screen</h2>
        <p className="text-sm text-slate-600 mt-1.5">
          Your active role (<strong>{ROLE_META[activeRole]?.label}</strong>) does not have
          permission to access this screen. Use the Demo Role Switcher in the top bar or return to
          your workspace.
        </p>
        <Link
          to={home}
          className="inline-block mt-4 px-4 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md"
        >
          Go to {ROLE_META[activeRole]?.label} Dashboard
        </Link>
      </div>
    );
  }
  return children;
}

export default function AppRoutes() {
  const { activeRole } = useDemoRole();

  return (
    <Routes>
      {/* Public Conference Portal */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/conferences" element={<ConferenceListPage />} />
        <Route path="/conferences/:id" element={<ConferenceDetailsPage />} />
        <Route path="/call-for-papers" element={<CallForPapersPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      {/* Authenticated / Demo Role Workspaces */}
      <Route path="/dashboard" element={<MainLayout />}>
        <Route
          index
          element={<Navigate to={ROLE_META[activeRole]?.dashboardPath || '/dashboard/author'} replace />}
        />

        {/* Author Routes */}
        <Route
          path="author"
          element={
            <RoleGuard allowedRoles={['author']}>
              <AuthorDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="author/submissions"
          element={
            <RoleGuard allowedRoles={['author']}>
              <SubmissionListPage />
            </RoleGuard>
          }
        />
        <Route
          path="author/submit"
          element={
            <RoleGuard allowedRoles={['author']}>
              <PaperSubmissionPage />
            </RoleGuard>
          }
        />
        <Route
          path="author/submissions/:id"
          element={
            <RoleGuard allowedRoles={['author', 'chair', 'organizer', 'admin']}>
              <SubmissionDetailsPage />
            </RoleGuard>
          }
        />

        {/* Reviewer Routes */}
        <Route
          path="reviewer"
          element={
            <RoleGuard allowedRoles={['reviewer']}>
              <ReviewerDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="reviewer/assignments"
          element={
            <RoleGuard allowedRoles={['reviewer']}>
              <AssignedPapersPage />
            </RoleGuard>
          }
        />
        <Route
          path="reviewer/review/:submissionId"
          element={
            <RoleGuard allowedRoles={['reviewer', 'chair']}>
              <ReviewPaperPage />
            </RoleGuard>
          }
        />

        {/* Conference Chair Routes */}
        <Route
          path="chair"
          element={
            <RoleGuard allowedRoles={['chair']}>
              <ChairDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="chair/papers"
          element={
            <RoleGuard allowedRoles={['chair', 'admin']}>
              <PaperManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="chair/assignments"
          element={
            <RoleGuard allowedRoles={['chair', 'admin']}>
              <ReviewerAssignmentPage />
            </RoleGuard>
          }
        />
        <Route
          path="chair/decisions"
          element={
            <RoleGuard allowedRoles={['chair', 'admin']}>
              <DecisionManagementPage />
            </RoleGuard>
          }
        />

        {/* Organizer & Conference Management Routes */}
        <Route
          path="organizer"
          element={
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="organizer/conferences"
          element={
            <RoleGuard allowedRoles={['organizer', 'admin']}>
              <ConferenceManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="organizer/conferences/new"
          element={
            <RoleGuard allowedRoles={['organizer', 'admin']}>
              <ConferenceFormPage />
            </RoleGuard>
          }
        />
        <Route
          path="organizer/conferences/:id/edit"
          element={
            <RoleGuard allowedRoles={['organizer', 'admin']}>
              <ConferenceFormPage />
            </RoleGuard>
          }
        />

        {/* Administrator Routes */}
        <Route
          path="admin"
          element={
            <RoleGuard allowedRoles={['admin']}>
              <AdminDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="admin/users"
          element={
            <RoleGuard allowedRoles={['admin']}>
              <UserManagementPage />
            </RoleGuard>
          }
        />
        <Route
          path="admin/audit-logs"
          element={
            <RoleGuard allowedRoles={['admin', 'chair']}>
              <AuditLogPage />
            </RoleGuard>
          }
        />

        {/* Shared Reports & Profile */}
        <Route
          path="reports"
          element={
            <RoleGuard allowedRoles={['chair', 'organizer', 'admin']}>
              <ReportsPage />
            </RoleGuard>
          }
        />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
