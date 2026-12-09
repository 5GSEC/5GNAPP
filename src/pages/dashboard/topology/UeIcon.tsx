import { useRef, useState } from "react";
import { Box, Divider, Popper, Typography, useTheme } from "@mui/material";
import { format } from "date-fns";

import type { NetworkEvent, UserEquipment } from "../../../api";
import { parseTimestamp } from "../../../shared/utils/time";
import cameraIcon from "./assets/cctv3.png";
import { highestSeverity, ueLastUpdate, ueStateLabel } from "./topology";

const formatLong = (raw: string | undefined, fallback: string) => {
  const date = parseTimestamp(raw);
  return date && !Number.isNaN(date.getTime()) ? format(date, "PPpp") : fallback;
};

interface UeIconProps {
  ueId: string;
  ue: UserEquipment;
  events: NetworkEvent[];
  /** Position around the base station, in degrees. */
  angle: number;
  /** Greyed out when the base station is disconnected. */
  faded: boolean;
  onHoverChange: (hovered: boolean) => void;
  onClick: () => void;
}

/** A UE around its base station, tinted by its most severe event. */
export function UeIcon({ ueId, ue, events, angle, faded, onHoverChange, onClick }: UeIconProps) {
  const c = useTheme().custom;
  const iconRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const severity = highestSeverity(events);
  const tint = severity
    ? { Critical: c.tintCritical, Warning: c.tintWarning, Info: c.tintInfo }[severity]
    : undefined;
  // Labels go below the icon for UEs on the lower side of the circle.
  const labelOnBottom = angle >= 50 && angle <= 150;
  const label = (
    <Box
      sx={{
        mt: 0.5,
        fontSize: "0.75rem",
        color: c.textTitle,
        fontWeight: 500,
        maxWidth: 60,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        textAlign: "center",
        pointerEvents: "none",
        opacity: faded ? 0.5 : 1,
      }}
    >
      {ueId}
    </Box>
  );

  const setHover = (value: boolean) => {
    setHovered(value);
    onHoverChange(value);
  };

  return (
    <Box
      sx={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {!labelOnBottom && label}
      <Box
        ref={iconRef}
        role="button"
        aria-label={`UE ${ueId}`}
        onClick={(e) => {
          e.stopPropagation();
          setHover(false);
          onClick();
        }}
        sx={{ cursor: "pointer" }}
      >
        <Box
          component="img"
          src={cameraIcon}
          alt=""
          sx={{
            width: "100%",
            height: "100%",
            maxWidth: 100,
            maxHeight: 100,
            borderRadius: "50%",
            display: "inline",
            background: tint ?? "transparent",
            opacity: faded ? 0.5 : 1,
          }}
        />
      </Box>
      {labelOnBottom && label}

      <Popper
        open={hovered}
        anchorEl={iconRef.current}
        placement="bottom-start"
        modifiers={[{ name: "offset", options: { offset: [0, -2] } }]}
        sx={{ zIndex: 1301, pointerEvents: "none" }}
      >
        <UeHoverCard ueId={ueId} ue={ue} events={events} />
      </Popper>
    </Box>
  );
}

function UeHoverCard({ ueId, ue, events }: Pick<UeIconProps, "ueId" | "ue" | "events">) {
  const c = useTheme().custom;
  const row = (label: string, value: React.ReactNode) => (
    <Box sx={{ mb: 1 }}>
      <Typography variant="body1" component="span" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>{" "}
      <Typography variant="body1" component="span">
        {value}
      </Typography>
    </Box>
  );
  const eventField = (label: string, value: React.ReactNode) => (
    <Box sx={{ display: "flex", textAlign: "left" }}>
      <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 110 }}>
        {label}:
      </Typography>
      <Typography variant="body2">{value}</Typography>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        minWidth: 375,
        maxWidth: 600,
        maxHeight: 320,
        overflowY: "auto",
        p: 2,
        borderRadius: 2,
        background: c.bgSubtle,
        color: c.textPrimary,
        border: `1px solid ${c.border}`,
        boxShadow: c.shadowPopover,
      }}
    >
      <Box sx={{ mb: 1 }}>
        <Typography variant="body1" component="span" sx={{ fontWeight: 600 }}>
          UE ID:
        </Typography>{" "}
        <Typography variant="body1" component="span">
          {ueId}
        </Typography>
        &nbsp;&nbsp;
        <Typography variant="body1" component="span" sx={{ fontWeight: 600 }}>
          IMSI:
        </Typography>{" "}
        <Typography variant="body1" component="span">
          {ue?.mobile_id || "N/A"}
        </Typography>
      </Box>
      {row("Last Update Time:", formatLong(ueLastUpdate(ue), "N/A"))}
      {row("UE Status:", ueStateLabel(ue))}
      {row("UE Events:", events.length)}

      {events.map((event, index) => (
        <Box key={event.id ?? index} sx={{ mb: 1, width: "100%" }}>
          <Divider sx={{ my: 1 }} />
          {event.name !== undefined && eventField(`Event ${index + 1}`, event.name)}
          {event.timestamp !== undefined &&
            eventField("Time", formatLong(event.timestamp, "(Invalid timestamp)"))}
          {event.severity !== undefined && eventField("Severity", event.severity)}
        </Box>
      ))}
    </Box>
  );
}
