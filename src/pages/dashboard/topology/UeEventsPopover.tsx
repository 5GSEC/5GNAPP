import { Box, IconButton, Popover, Typography, useTheme } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

import type { NetworkEvent } from "../../../api";
import { formatTimestamp } from "../../../shared/utils/time";

interface UeEventsPopoverProps {
  ueId: string;
  events: NetworkEvent[];
  anchorEl: HTMLElement | null;
  onClose: () => void;
}

/** Events detected for one UE, anchored to the row's Events button. */
export function UeEventsPopover({ ueId, events, anchorEl, onClose }: UeEventsPopoverProps) {
  const c = useTheme().custom;
  const labelSx = { color: c.textTitle, fontWeight: 600 };
  const severityColor = (severity: string) =>
    severity === "Critical" ? c.error : severity === "Warning" ? c.warning : c.success;

  const field = (label: string, value: React.ReactNode, color = c.textPrimary) => (
    <Box sx={{ mb: 0.5 }}>
      <Typography variant="body2" component="span" sx={labelSx}>
        {label}
      </Typography>{" "}
      <Typography variant="body2" component="span" sx={{ color }}>
        {value}
      </Typography>
    </Box>
  );

  return (
    <Popover
      open={anchorEl !== null}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      slotProps={{
        paper: {
          sx: {
            p: 2,
            minWidth: 300,
            maxWidth: 500,
            maxHeight: 400,
            borderRadius: 2,
            background: c.bgSubtle,
            color: c.textPrimary,
            border: `1px solid ${c.border}`,
            boxShadow: c.shadowPopover,
          },
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
          pb: 1,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600, color: c.textTitle }}>
          UE Events: {ueId}
        </Typography>
        <IconButton
          size="small"
          aria-label="Close UE events"
          onClick={onClose}
          sx={{ color: c.textPrimary, "&:hover": { backgroundColor: c.rowHover } }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Typography variant="subtitle2" sx={{ ...labelSx, mb: 1 }}>
        Events ({events.length})
      </Typography>
      {events.length === 0 && (
        <Typography variant="body2" sx={{ color: c.textFaint, fontStyle: "italic" }}>
          No events found for this UE
        </Typography>
      )}
      {events.map((event, index) => (
        <Box
          key={event.id ?? index}
          sx={{
            mb: 1,
            p: 1,
            backgroundColor: c.bgElevated,
            borderRadius: 1,
            border: `1px solid ${c.border}`,
            color: c.textPrimary,
          }}
        >
          {field(`Event ${index + 1}:`, event.name || "Unnamed Event")}
          {event.description && field("Description:", event.description)}
          {event.severity && field("Severity:", event.severity, severityColor(event.severity))}
          {event.timestamp && field("Timestamp:", formatTimestamp(event.timestamp))}
        </Box>
      ))}
    </Popover>
  );
}
