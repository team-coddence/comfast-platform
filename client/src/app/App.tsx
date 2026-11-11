import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { AnalyticsPage } from "@/features/analytics/pages/AnalyticsPage";
import { MarketaAiPage } from "@/features/marketa-ai/pages/MarketaAiPage";
import { NotificationsPage } from "@/features/notifications/pages/NotificationsPage";
import { PlanificateurPage } from "@/features/planificateur/pages/PlanificateurPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/planificateur" element={<PlanificateurPage />} />
          <Route path="/marketa-ai" element={<MarketaAiPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
