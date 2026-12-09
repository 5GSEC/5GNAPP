import { Link, Outlet } from "react-router-dom";
import { Box } from "@mui/material";

import PageHeader from "../../layout/PageHeader";

/** Parent route for /xapps: renders the selected xApp page. */
export function XAppsLayout() {
  return (
    <Box sx={{ px: 2.5, pb: 2.5, boxSizing: "border-box", width: "100%" }}>
      <Outlet />
    </Box>
  );
}

export function XAppsIndex() {
  return (
    <Box component="p" sx={{ p: 2.5 }}>
      Select an xApp on the left, or visit
      <br />
      <Link to="mobiexpert">/xapps/mobiexpert</Link>&nbsp;or&nbsp;
      <Link to="mobillm">/xapps/mobillm</Link>.
    </Box>
  );
}

export function MobiflowAuditorPage() {
  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="Mobiflow Auditor Settings" subtitle="Stub" />
    </Box>
  );
}
