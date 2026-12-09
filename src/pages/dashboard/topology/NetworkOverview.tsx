import { useState } from "react";
import { Box, Card, IconButton, Tooltip, Typography, useTheme } from "@mui/material";
import LanguageIcon from "@mui/icons-material/Language";
import TableChartIcon from "@mui/icons-material/TableChart";
import ViewModuleIcon from "@mui/icons-material/ViewModule";

import type { EventData, NetworkData } from "../../../api";
import * as recipes from "../../../theme/recipes";
import { BaseStationIcon } from "./BaseStationIcon";
import { TableView, type DeviceType } from "./TableView";
import { eventsForCell } from "./topology";
import { UeDetailsDialog } from "./UeDetailsDialog";

type ViewMode = "table" | "icon";

interface NetworkOverviewProps {
  network: NetworkData;
  events: EventData | undefined;
}

/** Base stations and their UEs, as a table or as a topology diagram. */
export function NetworkOverview({ network, events }: NetworkOverviewProps) {
  const theme = useTheme();
  const c = theme.custom;
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  // Kept here so the choice survives switching views.
  const [deviceTypes, setDeviceTypes] = useState<Record<string, DeviceType>>({});
  // UE ids are only unique within a cell, so keep the cell too.
  const [details, setDetails] = useState<{ bsId: string; ueId: string } | null>(null);

  const viewButton = (mode: ViewMode, title: string, icon: React.ReactNode) => (
    <Tooltip title={title}>
      <IconButton
        aria-label={title}
        aria-pressed={viewMode === mode}
        onClick={() => setViewMode(mode)}
        sx={{
          color: viewMode === mode ? c.textTitle : c.textMuted,
          backgroundColor: viewMode === mode ? c.controlActiveBg : "transparent",
          "&:hover": { backgroundColor: c.rowHover },
        }}
      >
        {icon}
      </IconButton>
    </Tooltip>
  );

  return (
    <Card
      sx={{
        mt: "20px",
        width: "99%",
        maxWidth: "100%",
        p: "10px",
        ...recipes.panelSx(theme),
        backgroundColor: c.bgPanel,
        color: c.textTitle,
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          p: "16px 16px 0",
          mb: 2,
        }}
      >
        <Typography
          variant="h6"
          sx={{
            color: c.textTitle,
            fontSize: "1.25rem",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
          }}
        >
          <LanguageIcon sx={{ fontSize: 26, color: c.accent, mr: 1.5 }} />
          Network Overview
        </Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          {viewButton("table", "Table View", <TableChartIcon />)}
          {viewButton("icon", "Icon View", <ViewModuleIcon />)}
        </Box>
      </Box>

      {viewMode === "table" ? (
        <TableView
          network={network}
          events={events}
          deviceTypes={deviceTypes}
          onDeviceTypeChange={(ueId, type) => setDeviceTypes((prev) => ({ ...prev, [ueId]: type }))}
        />
      ) : (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            textAlign: "center",
            width: "100%",
            minHeight: "35vh",
            gap: "200px",
            pt: "180px",
          }}
        >
          {Object.keys(network).map((bsId) => (
            <BaseStationIcon
              key={bsId}
              bsId={bsId}
              bs={network[bsId]}
              cellEvents={eventsForCell(events, bsId)}
              onUeClick={(ueId) => setDetails({ bsId, ueId })}
            />
          ))}
          <UeDetailsDialog
            ueId={details?.ueId ?? null}
            ue={details ? network[details.bsId]?.ue?.[details.ueId] : undefined}
            onClose={() => setDetails(null)}
          />
        </Box>
      )}
    </Card>
  );
}
