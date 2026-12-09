import {
  Box,
  Dialog,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

import type { UserEquipment } from "../../../api";
import { formatField, MOBIFLOW_FIELDS, UE_SECURITY_FIELDS } from "./topology";

interface UeDetailsDialogProps {
  ueId: string | null;
  ue: UserEquipment | undefined;
  onClose: () => void;
}

/** UE identity/security settings and its MobiFlow telemetry. */
export function UeDetailsDialog({ ueId, ue, onClose }: UeDetailsDialogProps) {
  const c = useTheme().custom;
  const headCellSx = {
    fontWeight: "bold",
    backgroundColor: c.bgTableHeader,
    color: c.textTitle,
    borderColor: c.border,
  };
  const bodyCellSx = { color: c.textPrimary, borderColor: c.border };
  const records = ue?.mobiflow ?? [];

  return (
    <Dialog
      open={ueId !== null}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 1000,
          maxWidth: "95vw",
          height: 450,
          p: 2,
          borderRadius: 2,
          background: c.bgSubtle,
          color: c.textPrimary,
          border: `1px solid ${c.border}`,
          boxShadow: c.shadowPopover,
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
          UE Metadata: {ueId}
        </Typography>
        <IconButton
          size="small"
          aria-label="Close UE metadata"
          onClick={onClose}
          sx={{ color: c.textPrimary, "&:hover": { backgroundColor: c.rowHover } }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {UE_SECURITY_FIELDS.map((field) => (
                <TableCell key={field} sx={headCellSx}>
                  {field}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              {UE_SECURITY_FIELDS.map((field) => (
                <TableCell key={field} sx={bodyCellSx}>
                  {formatField(field, ue?.[field])}
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="subtitle1" sx={{ color: c.textTitle, fontWeight: "bold", my: 1 }}>
        MobiFlow Telemetry
      </Typography>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {MOBIFLOW_FIELDS.map((field) => (
                <TableCell key={field} sx={headCellSx}>
                  {field}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={MOBIFLOW_FIELDS.length}
                  sx={{
                    ...bodyCellSx,
                    textAlign: "center",
                    color: c.textFaint,
                    fontStyle: "italic",
                  }}
                >
                  No telemetry data available
                </TableCell>
              </TableRow>
            ) : (
              records.map((record, index) => (
                <TableRow key={index}>
                  {MOBIFLOW_FIELDS.map((field) => (
                    <TableCell key={field} sx={bodyCellSx}>
                      {formatField(field, record[field])}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Dialog>
  );
}
