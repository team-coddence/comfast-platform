import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route, Outlet } from "react-router-dom";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { AnalyticsPage } from "@/features/analytics/pages/AnalyticsPage";
import { NotificationsPage } from "@/features/notifications/pages/NotificationsPage";
import { PlanificateurPage } from "@/features/planificateur/pages/PlanificateurPage";
import { LandingPage } from "@/features/landing/pages/LandingPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/features/auth/pages/ResetPasswordPage";
import { VerifyEmailPage } from "@/features/auth/pages/VerifyEmailPage";
import { OAuthCallbackPage } from "@/features/auth/pages/OAuthCallbackPage";
import { AcceptInvitePage } from "@/features/auth/pages/AcceptInvitePage";
import { FullScreenLoader, RequireAuth, RequireGuest, RequireSuperAdmin } from "@/features/auth/components/RouteGuards";
import { NotFoundPage } from "@/features/system/pages/NotFoundPage";
import { ForbiddenPage } from "@/features/system/pages/ForbiddenPage";
import { MaintenancePage } from "@/features/system/pages/MaintenancePage";
import { ErrorBoundary } from "@/features/system/ErrorBoundary";
import { WorkspaceProvider } from "@/features/workspaces/WorkspaceProvider";

// Chargées à la demande : le back-office et les pages secondaires ne pèsent
// pas sur le premier affichage.
const MarketaAiPage = lazy(() => import("@/features/marketa-ai/pages/MarketaAiPage").then((m) => ({ default: m.MarketaAiPage })));
const AccountsPage = lazy(() => import("@/features/accounts/pages/AccountsPage").then((m) => ({ default: m.AccountsPage })));
const SettingsPage = lazy(() => import("@/features/settings/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const AdminOverviewPage = lazy(() => import("@/features/admin/pages/AdminOverviewPage").then((m) => ({ default: m.AdminOverviewPage })));
const AdminUsersPage = lazy(() => import("@/features/admin/pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })));
const AdminSubscriptionsPage = lazy(() => import("@/features/admin/pages/AdminSubscriptionsPage").then((m) => ({ default: m.AdminSubscriptionsPage })));
const AdminPlansPage = lazy(() => import("@/features/admin/pages/AdminPlansPage").then((m) => ({ default: m.AdminPlansPage })));
const AdminSystemPage = lazy(() => import("@/features/admin/pages/AdminSystemPage").then((m) => ({ default: m.AdminSystemPage })));

/** Espace connecté : session requise, espace de travail actif, layout avec sidebar. */
function AppShell() {
  return (
    <RequireAuth>
      <WorkspaceProvider>
        <DashboardLayout />
      </WorkspaceProvider>
    </RequireAuth>
  );
}

function GuestOnly() {
  return (
    <RequireGuest>
      <Outlet />
    </RequireGuest>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<FullScreenLoader />}>
          <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<GuestOnly />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          </Route>
          <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
          <Route path="/auth/callback" element={<OAuthCallbackPage />} />
          <Route path="/invite/:token" element={<AcceptInvitePage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />

          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/planificateur" element={<PlanificateurPage />} />
            <Route path="/marketa-ai" element={<MarketaAiPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="/settings/:tab" element={<SettingsPage />} />
            <Route path="/admin" element={<RequireSuperAdmin><AdminOverviewPage /></RequireSuperAdmin>} />
            <Route path="/admin/users" element={<RequireSuperAdmin><AdminUsersPage /></RequireSuperAdmin>} />
            <Route path="/admin/subscriptions" element={<RequireSuperAdmin><AdminSubscriptionsPage /></RequireSuperAdmin>} />
            <Route path="/admin/plans" element={<RequireSuperAdmin><AdminPlansPage /></RequireSuperAdmin>} />
            <Route path="/admin/system" element={<RequireSuperAdmin><AdminSystemPage /></RequireSuperAdmin>} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
