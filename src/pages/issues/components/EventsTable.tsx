import { useMemo, useState } from "react";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { Box, Button, FormControl, InputAdornment, OutlinedInput, useTheme } from "@mui/material";
import { Error as ErrorIcon, Info, SearchRounded, Warning } from "@mui/icons-material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";

import { filterRows, type EventRow } from "../eventRows";

const SEVERITY_ICONS: Record<string, React.ReactNode> = {
  Critical: <ErrorIcon color="error" />,
  Warning: <Warning color="warning" />,
  Info: <Info color="info" />,
};

interface EventsTableProps {
  rows: EventRow[];
  loading?: boolean;
  onInsight: (row: EventRow) => void;
}

export function EventsTable({ rows, loading = false, onInsight }: EventsTableProps) {
  const theme = useTheme();
  const c = theme.custom;
  const [query, setQuery] = useState("");
  const filteredRows = useMemo(() => filterRows(rows, query), [rows, query]);

  const columns = useMemo<GridColDef<EventRow>[]>(
    () => [
      { field: "id", headerName: "ID", width: 70 },
      { field: "source", headerName: "Source", width: 120 },
      { field: "name", headerName: "Name", width: 150 },
      { field: "cellID", headerName: "Cell ID", width: 100 },
      { field: "ueID", headerName: "UE ID", width: 80 },
      { field: "time", headerName: "Time", width: 200 },
      {
        field: "severity",
        headerName: "Severity",
        width: 120,
        renderCell: ({ value }) =>
          SEVERITY_ICONS[value] ? (
            <>
              {SEVERITY_ICONS[value]} {value}
            </>
          ) : (
            value
          ),
      },
      { field: "description", headerName: "Description", width: 500 },
      {
        field: "insight",
        headerName: "",
        width: 200,
        sortable: false,
        renderCell: ({ row }) => (
          <Button
            variant="contained"
            size="small"
            startIcon={<AutoAwesomeIcon sx={{ fontSize: 20 }} />}
            onClick={() => onInsight(row)}
          >
            MobiLLM Insight
          </Button>
        ),
      },
    ],
    [onInsight],
  );

  return (
    <>
      <FormControl
        variant="outlined"
        sx={{
          width: { xs: "100%", md: "25ch" },
          mb: 2,
          "& .MuiOutlinedInput-root": {
            borderRadius: 2,
            bgcolor: c.bgInput,
            color: c.textPrimary,
            "& fieldset": { borderColor: c.border },
            "&:hover fieldset": { borderColor: c.inputBorderHover },
            "&.Mui-focused fieldset": { borderColor: c.accentStrong, borderWidth: 2 },
          },
          "& input::placeholder": { color: c.textMuted, opacity: 1 },
        }}
      >
        <OutlinedInput
          size="small"
          placeholder="Search…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputProps={{ "aria-label": "search events" }}
          startAdornment={
            <InputAdornment position="start" sx={{ color: c.accent }}>
              <SearchRounded fontSize="small" />
            </InputAdornment>
          }
          sx={{ flexGrow: 1, fontWeight: 500, "& input": { color: c.textPrimary } }}
        />
      </FormControl>

      <Box
        sx={{
          height: 600,
          width: "100%",
          mt: 2,
          background: c.bgSurface,
          borderRadius: 2,
          border: `1px solid ${c.border}`,
          boxShadow: c.shadowRaised,
        }}
      >
        <DataGrid
          rows={filteredRows}
          columns={columns}
          loading={loading}
          getRowClassName={({ row, indexRelativeToCurrentPage }) => {
            const parity = indexRelativeToCurrentPage % 2 === 0 ? "even" : "odd";
            return row.active ? parity : `${parity} inactive`;
          }}
          initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
          pageSizeOptions={[5, 10, 25]}
          disableColumnResize
          density="compact"
          sx={{
            bgcolor: c.bgSurface,
            border: "none",
            color: c.textPrimary,
            fontSize: 15,
            // Data Grid v7+ paints each header cell; keep them transparent so the
            // columnHeaders gradient shows through.
            "& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller": {
              backgroundColor: "transparent",
            },
            "& .MuiDataGrid-columnHeaders": {
              background: c.headerGradient,
              color: c.textOnPrimary,
              fontWeight: "bold",
              fontSize: 16,
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
              borderColor: c.border,
            },
            "& .MuiDataGrid-columnHeader": { outline: "none" },
            "& .MuiDataGrid-columnSeparator": { color: c.gridColumnSeparator },
            "& .MuiDataGrid-row": {
              bgcolor: c.bgElevated,
              color: c.textPrimary,
              "&.even": { bgcolor: c.bgAlt },
              "&:hover": { bgcolor: c.rowHover },
              // Events not related to an active UE are dimmed.
              "&.inactive": {
                opacity: 0.45,
                bgcolor: `${c.rowInactiveBg} !important`,
                "&:hover": { bgcolor: `${c.rowInactiveHover} !important` },
                "&.even": { bgcolor: `${c.rowInactiveAltBg} !important` },
                "&.odd": { bgcolor: `${c.rowInactiveBg} !important` },
              },
            },
            "& .MuiDataGrid-cell": { borderBottom: `1px solid ${c.border}`, color: c.textPrimary },
            "& .MuiDataGrid-footerContainer": {
              background: c.bgSurface,
              borderTop: `1px solid ${c.border}`,
              color: c.textPrimary,
            },
            "& .MuiTablePagination-root, & .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
              { color: c.textPrimary },
            "& .MuiTablePagination-selectIcon, & .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton":
              {
                color: c.textSecondary,
              },
            "& .MuiIconButton-root.Mui-disabled": { color: c.textPlaceholder },
            "& .MuiDataGrid-overlay": { backgroundColor: c.bgSurface, color: c.textMuted },
          }}
        />
      </Box>
    </>
  );
}
