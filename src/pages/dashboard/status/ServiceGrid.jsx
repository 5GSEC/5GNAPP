import React from "react";
import { DataGrid } from "@mui/x-data-grid";
import { Box, Typography, Button, Card, CardContent, useTheme } from "@mui/material";
import AppsIcon from "@mui/icons-material/Apps";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import TroubleshootIcon from "@mui/icons-material/Troubleshoot";
import InsightsIcon from "@mui/icons-material/Insights";
import * as recipes from "../../../theme/recipes";

// StatusIndicator component for visual indicators
const StatusIndicator = ({ status }) => {
  const c = useTheme().custom;
  let color;
  switch (true) {
    case status.startsWith("Running"):
      color = c.statusRunning;
      break;
    case status.startsWith("ContainerCreating"):
      color = c.statusPending;
      break;
    case status.startsWith("Terminating"):
      color = c.statusPending;
      break;
    case status.startsWith("Inactive"):
      color = c.statusError;
      break;
    default:
      color = c.statusInactive;
  }

  return (
    <Box
      sx={{
        display: "inline-block",
        width: 10,
        height: 10,
        borderRadius: "50%",
        backgroundColor: color,
        marginRight: 1,
      }}
    />
  );
};

function ServiceGrid({ services, handleBuild, handleDeploy, handleUndeploy }) {
  const theme = useTheme();
  const c = theme.custom;
  const panelSx = {
    padding: 0,
    margin: "0px auto",
    width: "100%",
    ...recipes.panelSx(theme),
  };

  const titleColor = c.textTitle;
  const iconColor = c.accent;
  const serviceIconColor = c.iconDefault;
  const gridTextColor = c.textPrimary;
  const gridMutedColor = c.textMuted;

  const gridSx = {
    borderColor: c.gridBorder,
    color: gridTextColor,
    backgroundColor: c.bgTable,
    // Data Grid v7+ paints each header cell; keep them transparent so the
    // columnHeaders background below shows through.
    "& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller": {
      backgroundColor: "transparent",
    },
    "& .MuiDataGrid-columnHeaders": {
      backgroundColor: c.bgHeaderRow,
      color: c.textPrimary,
      borderBottomColor: c.gridBorder,
    },
    "& .MuiDataGrid-columnHeaderTitle": {
      fontWeight: 700,
    },
    "& .MuiDataGrid-cell": {
      borderBottomColor: c.gridCellBorder,
      color: gridTextColor,
    },
    "& .MuiDataGrid-row:hover": {
      backgroundColor: c.rowHoverSubtle,
    },
    "& .MuiDataGrid-withBorderColor": {
      borderColor: c.gridBorder,
    },
    "& .MuiDataGrid-virtualScroller": {
      backgroundColor: c.bgTable,
    },
    "& .MuiDataGrid-overlay": {
      color: gridMutedColor,
      backgroundColor: c.bgTable,
    },
  };

  const buttonStyles = {
    build: {
      backgroundColor: c.primaryMain,
      color: c.textOnPrimary,
      "&:hover": {
        backgroundColor: c.primaryHover,
      },
    },
    deploy: {
      backgroundColor: c.successBtn,
      color: c.textOnPrimary,
      "&:hover": {
        backgroundColor: c.successBtnHover,
      },
    },
    stop: {
      backgroundColor: c.dangerBtn,
      color: c.textOnPrimary,
      "&:hover": {
        backgroundColor: c.dangerBtnHover,
      },
    },
  };

  // Define columns for the DataGrid
  const columns = [
    {
      field: "service",
      headerName: "Service",
      width: 220,
    },
    {
      field: "status",
      headerName: "Status",
      width: 220,
      renderCell: (params) => (
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <StatusIndicator status={params.value} />
          {params.value}
        </Box>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 300,
      renderCell: (params) => (
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            sx={{
              fontSize: "0.75rem",
              ...buttonStyles.build,
            }}
            onClick={() => handleBuild(params.row.service)}
          >
            Build
          </Button>
          <Button
            variant="contained"
            size="small"
            sx={{
              fontSize: "0.75rem",
              ...buttonStyles.deploy,
            }}
            onClick={() => handleDeploy(params.row.service)}
          >
            Deploy
          </Button>
          <Button
            variant="contained"
            size="small"
            sx={{
              fontSize: "0.75rem",
              ...buttonStyles.stop,
            }}
            onClick={() => handleUndeploy(params.row.service)}
          >
            Stop
          </Button>
        </Box>
      ),
    },
  ];

  // Map services to rows for the DataGrid
  const rows = Object.keys(services).map((svcName, idx) => {
    const rawData = services[svcName] || "";
    const parts = rawData.split(";");
    const status = parts[2] || "Inactive";
    const uptime = parts[4] || "";
    const displayStatus = status !== "Inactive" ? `${status} (${uptime})` : status;

    return { id: idx, service: svcName, status: displayStatus };
  });

  return (
    <Card sx={panelSx}>
      <CardContent>
        {/* Title with icon before the text */}
        <Typography variant="h6" sx={{ color: titleColor, fontSize: "1.25rem", fontWeight: "bold", marginBottom: 2, display: "flex", alignItems: "center" }}>
          <span style={{ display: "flex", alignItems: "center", marginRight: 8 }}>
            <AppsIcon sx={{ fontSize: 24, color: iconColor, mr: 0.5 }} />
          </span>
          Service Control Panel
        </Typography>
        {/* DataGrid Table */}

        <Box sx={{ height: 250, width: "100%" }}>
          <DataGrid
            rows={rows}
            columns={[
              {
                field: "service",
                headerName: "Service",
                width: 230,
                renderCell: (params) => {
                  // Custom icon selection based on service name
                  // You can import more icons as needed
                  // Example icons from @mui/icons-material
                  // (Make sure to import these at the top of your file)
                  // import StorageIcon from '@mui/icons-material/Storage';
                  // import WifiIcon from '@mui/icons-material/Wifi';
                  // import SettingsInputAntennaIcon from '@mui/icons-material/SettingsInputAntenna';
                  // import SecurityIcon from '@mui/icons-material/Security';
                  // import AppsIcon from '@mui/icons-material/Apps';

                  let IconComponent = null;
                  let iconColor = serviceIconColor;
                  switch ((params.value || "").toLowerCase()) {
                    case "e2 manager":
                      IconComponent = ManageAccountsIcon;
                      break;
                    case "mobiflow agent":
                      IconComponent = QueryStatsIcon;
                      break;
                    case "mobiflow auditor xapp":
                      IconComponent = AnalyticsIcon;
                      break;
                    case "mobiexpert xapp":
                      IconComponent = TroubleshootIcon;
                      break;
                    case "mobiwatch xapp":
                      IconComponent = InsightsIcon;
                      break;
                    default:
                      IconComponent = AppsIcon;
                  }
                  return (
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <IconComponent sx={{ color: iconColor, fontSize: 22, mr: 1 }} />
                      <span>{params.value}</span>
                    </Box>
                  );
                }
              },
              ...columns.filter(col => col.field !== "service")
            ]}
            initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
            hideFooter // Hides the footer, including "Rows per page:"
            disableRowSelectionOnClick
            density="compact"
            sx={gridSx}
          />
        </Box>
      </CardContent>
    </Card>
  );
}

export default ServiceGrid;
