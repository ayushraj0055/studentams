import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { FacultyDashboard } from './dashboards/FacultyDashboard';
import { StudentDashboard } from './dashboards/StudentDashboard';
import { StudentsPage } from './pages/StudentsPage';
import { FacultyPage } from './pages/FacultyPage';
import { AcademicsPage } from './pages/AcademicsPage';
import { AttendancePage } from './pages/AttendancePage';
import { MarksPage } from './pages/MarksPage';
import { TimetablePage } from './pages/TimetablePage';
import { ReportsPage } from './pages/ReportsPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { FacultyClassesPage } from './pages/FacultyClassesPage';
import type { UserRole } from './types';

const ProtectedRoute: React.FC<{ roles?: UserRole[]; children: React.ReactElement }> = ({
  roles,
  children,
}) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const RoleDashboardSwitch: React.FC = () => {
  const { user } = useAuth();
  if (user?.role === 'ADMIN') return <AdminDashboard />;
  if (user?.role === 'FACULTY') return <FacultyDashboard />;
  return <StudentDashboard />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<RoleDashboardSwitch />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route
              path="students"
              element={
                <ProtectedRoute roles={['ADMIN', 'FACULTY']}>
                  <StudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <FacultyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty-classes"
              element={
                <ProtectedRoute roles={['FACULTY']}>
                  <FacultyClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="academics"
              element={
                <ProtectedRoute roles={['ADMIN', 'FACULTY']}>
                  <AcademicsPage />
                </ProtectedRoute>
              }
            />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="marks" element={<MarksPage />} />
            <Route path="timetable" element={<TimetablePage />} />
            <Route
              path="reports"
              element={
                <ProtectedRoute roles={['ADMIN', 'FACULTY']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route
              path="settings"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
