import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { getDefaultRouteForRole } from '@/config/navigation'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { AcademicConfigPage } from '@/pages/AcademicConfigPage'
import { AcademicEntryPage } from '@/pages/AcademicEntryPage'
import { AcademicRecordsPage } from '@/pages/AcademicRecordsPage'
import { AccessDeniedPage } from '@/pages/AccessDeniedPage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { AuditLogsPage } from '@/pages/AuditLogsPage'
import { DemoDataPage } from '@/pages/DemoDataPage'
import { EmailHistoryPage } from '@/pages/EmailHistoryPage'
import { FacultyAssignmentsPage } from '@/pages/FacultyAssignmentsPage'
import { FacultyDashboardPage } from '@/pages/FacultyDashboardPage'
import { FacultyManagementPage } from '@/pages/FacultyManagementPage'
import { GradingConfigPage } from '@/pages/GradingConfigPage'
import { HodDashboardPage } from '@/pages/HodDashboardPage'
import { InterventionsPage } from '@/pages/InterventionsPage'
import { LoginPage } from '@/pages/LoginPage'
import { MyAssignmentsPage } from '@/pages/MyAssignmentsPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { RiskPredictionPage } from '@/pages/RiskPredictionPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudentManagementPage } from '@/pages/StudentManagementPage'
import { StudentProfilePage } from '@/pages/StudentProfilePage'
import { SubjectManagementPage } from '@/pages/SubjectManagementPage'
import { SubmissionReviewPage } from '@/pages/SubmissionReviewPage'
import { UserProfilePage } from '@/pages/UserProfilePage'
import type { UserRole } from '@/types/auth'

function SessionLoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span>Verifying session...</span>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) {
    return <SessionLoadingScreen />
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function RequireRole({
  roles,
  children,
}: {
  roles: UserRole[]
  children: React.ReactNode
}) {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return <SessionLoadingScreen />
  }
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) {
    return <AccessDeniedPage />
  }
  return <>{children}</>
}

function RootRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth()
  if (isLoading) {
    return <SessionLoadingScreen />
  }
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RootRedirect />} />

            <Route
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route
                path="/hod/dashboard"
                element={
                  <RequireRole roles={['hod']}>
                    <HodDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <RequireRole roles={['admin']}>
                    <AdminDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="/faculty/dashboard"
                element={
                  <RequireRole roles={['faculty']}>
                    <FacultyDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="/students"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <StudentManagementPage />
                  </RequireRole>
                }
              />
              <Route
                path="/students/:usn"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <StudentProfilePage />
                  </RequireRole>
                }
              />
              <Route
                path="/faculty-management"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <FacultyManagementPage />
                  </RequireRole>
                }
              />
              <Route
                path="/faculty-assignments"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <FacultyAssignmentsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/my-assignments"
                element={
                  <RequireRole roles={['faculty']}>
                    <MyAssignmentsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/subjects"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <SubjectManagementPage />
                  </RequireRole>
                }
              />
              <Route
                path="/semesters"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <AcademicConfigPage />
                  </RequireRole>
                }
              />
              <Route
                path="/academic-entry"
                element={
                  <RequireRole roles={['faculty']}>
                    <AcademicEntryPage />
                  </RequireRole>
                }
              />
              <Route
                path="/academic-records"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <AcademicRecordsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/grading-config"
                element={
                  <RequireRole roles={['hod']}>
                    <GradingConfigPage />
                  </RequireRole>
                }
              />
              <Route
                path="/submission-review"
                element={
                  <RequireRole roles={['hod']}>
                    <SubmissionReviewPage />
                  </RequireRole>
                }
              />
              <Route
                path="/analytics"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <AnalyticsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/risk-prediction"
                element={
                  <RequireRole roles={['hod', 'faculty']}>
                    <RiskPredictionPage />
                  </RequireRole>
                }
              />
              <Route
                path="/interventions"
                element={
                  <RequireRole roles={['hod', 'faculty']}>
                    <InterventionsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/reports"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <ReportsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/notifications"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <NotificationsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/email-history"
                element={
                  <RequireRole roles={['hod']}>
                    <EmailHistoryPage />
                  </RequireRole>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <RequireRole roles={['hod']}>
                    <AuditLogsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/demo-data"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <DemoDataPage />
                  </RequireRole>
                }
              />
              <Route
                path="/settings"
                element={
                  <RequireRole roles={['hod', 'admin']}>
                    <SettingsPage />
                  </RequireRole>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireRole roles={['hod', 'admin', 'faculty']}>
                    <UserProfilePage />
                  </RequireRole>
                }
              />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
