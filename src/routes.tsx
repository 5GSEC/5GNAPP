import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import { XAppsLayout, XAppsIndex, MobiflowAuditorPage } from "./pages/xapps/XAppsLayout";

// Pages are code-split: each one is downloaded the first time it is visited.
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const IssuesPage = lazy(() => import("./pages/issues/IssuesPage"));
const ProfilePage = lazy(() => import("./pages/profile/ProfilePage"));
const SettingsPage = lazy(() => import("./pages/settings/SettingsPage"));
const CompliancePage = lazy(() => import("./pages/compliance/CompliancePage"));
const MobieXpertPage = lazy(() => import("./pages/xapps/MobieXpertPage"));
const MobiLLMPage = lazy(() => import("./pages/mobillm/MobiLLMPage"));

function NotFound({ what }: { what: string }) {
  return <Box sx={{ p: 2.5 }}>{what} Not Found</Box>;
}

function PageFallback() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 10 }}>
      <CircularProgress />
    </Box>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/issues" element={<IssuesPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/compliance" element={<CompliancePage />} />

        {/* /xapps parent + nested children */}
        <Route path="/xapps" element={<XAppsLayout />}>
          <Route index element={<XAppsIndex />} />
          <Route path="mobiexpert" element={<MobieXpertPage />} />
          <Route path="mobiflow-auditor" element={<MobiflowAuditorPage />} />
          <Route path="mobillm" element={<MobiLLMPage />} />
          <Route path="*" element={<NotFound what="xApp" />} />
        </Route>

        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound what="Page" />} />
      </Routes>
    </Suspense>
  );
}
