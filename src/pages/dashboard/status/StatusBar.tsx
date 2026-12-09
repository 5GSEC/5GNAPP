import { useCallback, useState } from "react";
import { Alert, Box, Snackbar } from "@mui/material";

import {
  useXappAction,
  type ServiceName,
  type ServiceStatus,
  type TimeSeriesData,
  type XappAction,
} from "../../../api";
import { NetworkSummary } from "./NetworkSummary";
import { ServiceGrid } from "./ServiceGrid";
import { toServiceRows } from "./status";

const ACTION_TEXT: Record<XappAction, { running: string; done: string }> = {
  build: { running: "Building", done: "Build" },
  deploy: { running: "Deploying", done: "Deploy" },
  undeploy: { running: "Undeploying", done: "Undeploy" },
};

interface Notice {
  /** Changes with every notice, so each one gets its full display time. */
  key: number;
  message: string;
  severity: "info" | "success" | "error";
}

interface StatusBarProps {
  services: ServiceStatus | undefined;
  servicesLoading: boolean;
  timeSeries: TimeSeriesData | undefined;
  onRefresh: () => void;
  refreshing: boolean;
}

/** Top of the dashboard: xApp service controls and the network summary. */
export function StatusBar({
  services,
  servicesLoading,
  timeSeries,
  onRefresh,
  refreshing,
}: StatusBarProps) {
  const xappAction = useXappAction();
  // The last notice is kept after closing so it can animate out.
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const notify = (message: string, severity: Notice["severity"]) => {
    setNotice({ key: Date.now(), message, severity });
    setOpen(true);
  };

  const { mutateAsync } = xappAction;
  const runAction = useCallback(
    async (action: XappAction, service: ServiceName) => {
      const text = ACTION_TEXT[action];
      notify(`${text.running} ${service}...`, "info");
      try {
        await mutateAsync({ action, xappName: service });
        notify(`${text.done} of ${service} finished!`, "success");
      } catch (e) {
        notify(`${text.done} of ${service} failed: ${e instanceof Error ? e.message : e}`, "error");
      }
    },
    [mutateAsync],
  );

  return (
    <>
      <Box sx={{ display: "flex", gap: 2, width: "100%" }}>
        <Box sx={{ flex: 1, width: "50%" }}>
          <ServiceGrid
            rows={toServiceRows(services)}
            loading={servicesLoading}
            onAction={runAction}
          />
        </Box>
        <Box sx={{ display: "flex", maxWidth: "70%", width: "45%" }}>
          <NetworkSummary timeSeries={timeSeries} onRefresh={onRefresh} refreshing={refreshing} />
        </Box>
      </Box>

      <Snackbar
        key={notice?.key}
        open={open}
        autoHideDuration={7000}
        onClose={(_e, reason) => reason !== "clickaway" && setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          variant="filled"
          severity={notice?.severity ?? "info"}
          onClose={() => setOpen(false)}
          sx={{ maxWidth: 400, fontSize: "1.1rem", whiteSpace: "pre-line" }}
        >
          {notice?.message}
        </Alert>
      </Snackbar>
    </>
  );
}
