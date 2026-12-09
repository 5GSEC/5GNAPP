import { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  FormControl,
  MenuItem,
  Select,
  Typography,
  useTheme,
  type SvgIconProps,
} from "@mui/material";
import CellTowerIcon from "@mui/icons-material/CellTower";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FlightIcon from "@mui/icons-material/Flight";
import InfoIcon from "@mui/icons-material/Info";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import TabletAndroidIcon from "@mui/icons-material/TabletAndroid";
import VideocamIcon from "@mui/icons-material/Videocam";
import VisibilityIcon from "@mui/icons-material/Visibility";
import WarningIcon from "@mui/icons-material/Warning";
import WatchIcon from "@mui/icons-material/Watch";

import type {
  BaseStation,
  EventData,
  NetworkData,
  NetworkEvent,
  UserEquipment,
} from "../../../api";
import { formatTimestamp } from "../../../shared/utils/time";
import * as recipes from "../../../theme/recipes";
import {
  bsStatusLabel,
  eventsForCell,
  eventsForUe,
  isConnected,
  summarizeEvents,
  ueLastUpdate,
  type Health,
} from "./topology";
import { UeDetailsDialog } from "./UeDetailsDialog";
import { UeEventsPopover } from "./UeEventsPopover";

export const DEVICE_TYPES = {
  phone: { label: "Phone", Icon: SmartphoneIcon },
  tablet: { label: "Tablet", Icon: TabletAndroidIcon },
  camera: { label: "Camera", Icon: VideocamIcon },
  drone: { label: "Drone", Icon: FlightIcon },
  wearable: { label: "Wearable", Icon: WatchIcon },
} satisfies Record<string, { label: string; Icon: React.ComponentType<SvgIconProps> }>;
export type DeviceType = keyof typeof DEVICE_TYPES;

const HEALTH_ICONS: Record<Health | "disconnected", React.ComponentType<SvgIconProps>> = {
  healthy: CheckCircleIcon,
  warning: WarningIcon,
  critical: ErrorIcon,
  disconnected: InfoIcon,
};

function useHealthColor() {
  const c = useTheme().custom;
  return (health: Health | "disconnected") =>
    ({ healthy: c.success, warning: c.warning, critical: c.error, disconnected: c.neutral })[
      health
    ];
}

interface TableViewProps {
  network: NetworkData;
  events: EventData | undefined;
  deviceTypes: Record<string, DeviceType>;
  onDeviceTypeChange: (ueId: string, type: DeviceType) => void;
}

/** Base stations as expandable rows, each listing its connected UEs. */
export function TableView({ network, events, deviceTypes, onDeviceTypeChange }: TableViewProps) {
  const c = useTheme().custom;
  // Store ids, not data, so open windows keep updating as new telemetry arrives.
  const [detailsFor, setDetailsFor] = useState<UeRef | null>(null);
  const [eventsFor, setEventsFor] = useState<(UeRef & { anchor: HTMLElement }) | null>(null);
  const bsIds = Object.keys(network);

  return (
    <Box sx={{ p: 2 }}>
      <Box
        sx={{
          width: "100%",
          background: c.bgSurface,
          borderRadius: 2,
          border: `1px solid ${c.border}`,
          boxShadow: c.shadowRaised,
          overflow: "auto",
          maxHeight: 600,
        }}
      >
        {bsIds.length === 0 && (
          <Typography variant="h6" sx={{ color: c.textFaint, textAlign: "center", p: 4 }}>
            No base station connected
          </Typography>
        )}
        {bsIds.map((bsId, index) => (
          <BaseStationRow
            key={bsId}
            bsId={bsId}
            bs={network[bsId]}
            cellEvents={eventsForCell(events, bsId)}
            striped={index % 2 === 1}
            deviceTypes={deviceTypes}
            onDeviceTypeChange={onDeviceTypeChange}
            onShowDetails={(ueId) => setDetailsFor({ bsId, ueId })}
            onShowEvents={(ueId, anchor) => setEventsFor({ bsId, ueId, anchor })}
          />
        ))}
      </Box>

      <UeDetailsDialog
        ueId={detailsFor?.ueId ?? null}
        ue={detailsFor ? network[detailsFor.bsId]?.ue?.[detailsFor.ueId] : undefined}
        onClose={() => setDetailsFor(null)}
      />
      {eventsFor && (
        <UeEventsPopover
          ueId={eventsFor.ueId}
          events={eventsForUe(eventsForCell(events, eventsFor.bsId), eventsFor.ueId)}
          anchorEl={eventsFor.anchor}
          onClose={() => setEventsFor(null)}
        />
      )}
    </Box>
  );
}

interface BaseStationRowProps {
  bsId: string;
  bs: BaseStation;
  cellEvents: NetworkEvent[];
  striped: boolean;
  deviceTypes: Record<string, DeviceType>;
  onDeviceTypeChange: (ueId: string, type: DeviceType) => void;
  onShowDetails: (ueId: string) => void;
  onShowEvents: (ueId: string, anchor: HTMLElement) => void;
}

interface UeRef {
  bsId: string;
  ueId: string;
}

function BaseStationRow({ bsId, bs, cellEvents, striped, ...ueProps }: BaseStationRowProps) {
  const c = useTheme().custom;
  const healthColor = useHealthColor();
  const ues = bs.ue ?? {};
  const ueIds = Object.keys(ues);
  const connected = isConnected(bs);
  // Only events for currently active UEs count towards the cell's health.
  const summary = summarizeEvents(cellEvents.filter((ev) => ev.active === true));
  const health = connected ? summary.health : "disconnected";
  const color = healthColor(health);
  const StatusIcon = HEALTH_ICONS[health];
  const cellSx = { color: c.textPrimary, fontSize: 15 };

  return (
    <Accordion
      sx={{
        "&:before": { display: "none" },
        boxShadow: "none",
        borderBottom: `1px solid ${c.border}`,
        backgroundColor: striped ? c.bgAlt : c.bgElevated,
        color: c.textPrimary,
        "&:hover": { backgroundColor: c.rowHover },
        // Disconnected base stations are greyed out.
        ...(!connected && {
          "& .MuiAccordionSummary-root": {
            opacity: 0.6,
            filter: "grayscale(30%)",
            backgroundColor: c.bgHoverSubtle,
          },
          "& .MuiAccordionDetails-root": { opacity: 0.6, filter: "grayscale(30%)" },
        }),
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon sx={{ color: c.textTitle }} />}
        sx={{
          overflow: "auto",
          "& .MuiAccordionSummary-content": {
            margin: 0,
            display: "flex",
            alignItems: "center",
            gap: 2,
            minWidth: "max-content",
          },
        }}
      >
        <Box
          sx={{
            minWidth: 180,
            fontWeight: 600,
            color,
            fontSize: 15,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <CellTowerIcon sx={{ color: c.accent, fontSize: 24, mr: 0.25 }} />
          <StatusIcon sx={{ fontSize: 18, color, mr: 1 }} />
          BS ID: {bsId}
        </Box>
        <Box sx={{ ...cellSx, minWidth: 70 }}>MCC: {bs.mcc || "N/A"}</Box>
        <Box sx={{ ...cellSx, minWidth: 70 }}>MNC: {bs.mnc || "N/A"}</Box>
        <Box sx={{ ...cellSx, minWidth: 100 }}>Status: {bsStatusLabel(bs.status) || "Unknown"}</Box>
        <Box sx={{ ...cellSx, minWidth: 140 }}>Time: {formatTimestamp(bs.timestamp)}</Box>
        <Box sx={cellSx}>UEs: {ueIds.length}</Box>
        <Box sx={{ minWidth: 160, fontSize: 15 }}>
          Events: <Count color={color}>{summary.critical}</Count> Critical /{" "}
          <Count color={color}>{summary.total}</Count> Total
        </Box>
      </AccordionSummary>

      <AccordionDetails sx={{ backgroundColor: c.bgAlt, p: 2, borderTop: `1px solid ${c.border}` }}>
        {ueIds.length === 0 ? (
          <Typography variant="body2" sx={{ color: c.textFaint, fontStyle: "italic" }}>
            No UEs connected to this base station
          </Typography>
        ) : (
          <>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: c.textTitle, mb: 1.5 }}>
              Connected UEs ({ueIds.length})
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {ueIds.map((ueId) => (
                <UeRow
                  key={ueId}
                  ueId={ueId}
                  ue={ues[ueId]}
                  events={eventsForUe(cellEvents, ueId)}
                  {...ueProps}
                />
              ))}
            </Box>
          </>
        )}
      </AccordionDetails>
    </Accordion>
  );
}

interface UeRowProps extends Omit<BaseStationRowProps, "bsId" | "bs" | "cellEvents" | "striped"> {
  ueId: string;
  ue: UserEquipment;
  events: NetworkEvent[];
}

function UeRow({
  ueId,
  ue,
  events,
  deviceTypes,
  onDeviceTypeChange,
  onShowDetails,
  onShowEvents,
}: UeRowProps) {
  const theme = useTheme();
  const c = theme.custom;
  const healthColor = useHealthColor();
  const summary = summarizeEvents(events);
  const color = healthColor(summary.health);
  const StatusIcon = HEALTH_ICONS[summary.health];
  const deviceType = deviceTypes[ueId] ?? "phone";
  const DeviceIcon = DEVICE_TYPES[deviceType].Icon;
  const buttonSx = {
    fontSize: 12,
    px: 1,
    py: 0.5,
    minWidth: "auto",
    ...recipes.outlinedButtonSx(theme),
  };
  const muted = { fontWeight: 400, color: c.textTitle };

  return (
    <Box
      sx={{
        backgroundColor: c.bgElevated,
        p: 1.5,
        borderRadius: 1.5,
        border: `1px solid ${c.border}`,
        display: "flex",
        alignItems: "center",
        gap: 3,
        fontSize: 15,
        color: c.textPrimary,
      }}
    >
      <Box sx={{ fontWeight: 500, display: "flex", alignItems: "center", gap: 1, color }}>
        <DeviceIcon sx={{ color: c.accent, fontSize: 20, mr: 0.25 }} />
        <StatusIcon sx={{ fontSize: 18, color }} />
        UE ID: {ueId}
      </Box>

      <FormControl size="small" sx={{ minWidth: 120 }}>
        <Select
          value={deviceType}
          onChange={(e) => onDeviceTypeChange(ueId, e.target.value as DeviceType)}
          inputProps={{ "aria-label": `Device type of UE ${ueId}` }}
          MenuProps={{
            PaperProps: {
              sx: {
                backgroundColor: c.bgPanel,
                color: c.textPrimary,
                border: c.outlineBorder,
                "& .MuiMenuItem-root:hover": { backgroundColor: c.rowHover },
                "& .Mui-selected": { backgroundColor: c.controlActiveBg },
              },
            },
          }}
          sx={{
            fontSize: 15,
            color: c.textPrimary,
            backgroundColor: c.bgPanel,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: c.border },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: c.inputBorderHover },
            "& .MuiSvgIcon-root": { color: c.textPrimary },
            "& .MuiSelect-select": { py: 0.5, px: 1 },
          }}
        >
          {Object.entries(DEVICE_TYPES).map(([value, { label, Icon }]) => (
            <MenuItem key={value} value={value}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 15 }}>
                <Icon sx={{ color: c.accent, fontSize: 18 }} />
                {label}
              </Box>
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Box>IMSI: {ue?.mobile_id || "N/A"}</Box>
      <Box>Last Update: {formatTimestamp(ueLastUpdate(ue))}</Box>
      <Box sx={{ minWidth: 220 }}>
        Events: <Count color={color}>{summary.critical}</Count> <span style={muted}>critical</span>{" "}
        / <Count color={color}>{summary.total}</Count> <span style={muted}>total</span>
      </Box>

      <Box sx={{ display: "flex", gap: 1, minWidth: 120, ml: "auto" }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<VisibilityIcon />}
          onClick={() => onShowDetails(ueId)}
          sx={buttonSx}
        >
          Details
        </Button>
        {events.length > 0 && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<InfoIcon />}
            onClick={(e) => onShowEvents(ueId, e.currentTarget)}
            sx={buttonSx}
          >
            Events
          </Button>
        )}
      </Box>
    </Box>
  );
}

function Count({ color, children }: { color: string; children: React.ReactNode }) {
  return <span style={{ fontWeight: 600, color }}>{children}</span>;
}
