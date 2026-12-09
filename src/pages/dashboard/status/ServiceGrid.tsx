import { useMemo } from "react";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { Box, Button, Card, CardContent, Typography, useTheme } from "@mui/material";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import AppsIcon from "@mui/icons-material/Apps";
import InsightsIcon from "@mui/icons-material/Insights";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import TroubleshootIcon from "@mui/icons-material/Troubleshoot";

import type { ServiceName, XappAction } from "../../../api";
import * as recipes from "../../../theme/recipes";
import { serviceState, type ServiceRow } from "./status";

const SERVICE_ICONS: Record<string, typeof AppsIcon> = {
  "e2 manager": ManageAccountsIcon,
  "mobiflow agent": QueryStatsIcon,
  "mobiflow auditor xapp": AnalyticsIcon,
  "mobiexpert xapp": TroubleshootIcon,
  "mobiwatch xapp": InsightsIcon,
};

interface ServiceGridProps {
  rows: ServiceRow[];
  loading?: boolean;
  onAction: (action: XappAction, service: ServiceName) => void;
}

/** RIC services with their pod status and build / deploy / stop controls. */
export function ServiceGrid({ rows, loading = false, onAction }: ServiceGridProps) {
  const theme = useTheme();
  const c = theme.custom;

  const columns = useMemo<GridColDef<ServiceRow>[]>(() => {
    const stateColor = {
      running: c.statusRunning,
      pending: c.statusPending,
      inactive: c.statusError,
      unknown: c.statusInactive,
    };
    const actions: { action: XappAction; label: string; bg: string; hover: string }[] = [
      { action: "build", label: "Build", bg: c.primaryMain, hover: c.primaryHover },
      { action: "deploy", label: "Deploy", bg: c.successBtn, hover: c.successBtnHover },
      { action: "undeploy", label: "Stop", bg: c.dangerBtn, hover: c.dangerBtnHover },
    ];

    return [
      {
        field: "service",
        headerName: "Service",
        width: 230,
        renderCell: ({ value }) => {
          const Icon = SERVICE_ICONS[String(value).toLowerCase()] ?? AppsIcon;
          return (
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <Icon sx={{ color: c.iconDefault, fontSize: 22, mr: 1 }} />
              <span>{value}</span>
            </Box>
          );
        },
      },
      {
        field: "status",
        headerName: "Status",
        width: 220,
        renderCell: ({ value }) => (
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Box
              sx={{
                display: "inline-block",
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: stateColor[serviceState(String(value))],
                mr: 1,
              }}
            />
            {value}
          </Box>
        ),
      },
      {
        field: "actions",
        headerName: "Actions",
        width: 300,
        sortable: false,
        renderCell: ({ row }) => (
          <Box sx={{ display: "flex", gap: 1 }}>
            {actions.map(({ action, label, bg, hover }) => (
              <Button
                key={action}
                variant="contained"
                size="small"
                onClick={() => onAction(action, row.service)}
                sx={{
                  fontSize: "0.75rem",
                  backgroundColor: bg,
                  color: c.textOnPrimary,
                  "&:hover": { backgroundColor: hover },
                }}
              >
                {label}
              </Button>
            ))}
          </Box>
        ),
      },
    ];
  }, [c, onAction]);

  return (
    <Card sx={{ p: 0, m: "0 auto", width: "100%", ...recipes.panelSx(theme) }}>
      <CardContent>
        <Typography
          variant="h6"
          sx={{
            color: c.textTitle,
            fontSize: "1.25rem",
            fontWeight: "bold",
            mb: 2,
            display: "flex",
            alignItems: "center",
          }}
        >
          <AppsIcon sx={{ fontSize: 24, color: c.accent, mr: 1.5 }} />
          Service Control Panel
        </Typography>
        <Box sx={{ height: 250, width: "100%" }}>
          <DataGrid
            rows={rows}
            columns={columns}
            loading={loading}
            initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
            hideFooter
            disableRowSelectionOnClick
            density="compact"
            sx={{
              borderColor: c.gridBorder,
              color: c.textPrimary,
              backgroundColor: c.bgTable,
              // Data Grid v7+ paints each header cell; keep them transparent so the
              // columnHeaders background shows through.
              "& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller":
                {
                  backgroundColor: "transparent",
                },
              "& .MuiDataGrid-columnHeaders": {
                backgroundColor: c.bgHeaderRow,
                color: c.textPrimary,
                borderBottomColor: c.gridBorder,
              },
              "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 700 },
              "& .MuiDataGrid-cell": { borderBottomColor: c.gridCellBorder, color: c.textPrimary },
              "& .MuiDataGrid-row:hover": { backgroundColor: c.rowHoverSubtle },
              "& .MuiDataGrid-withBorderColor": { borderColor: c.gridBorder },
              "& .MuiDataGrid-virtualScroller": { backgroundColor: c.bgTable },
              "& .MuiDataGrid-overlay": { color: c.textMuted, backgroundColor: c.bgTable },
            }}
          />
        </Box>
      </CardContent>
    </Card>
  );
}
