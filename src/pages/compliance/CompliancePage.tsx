import { useMemo } from "react";
import { Alert, Box, Card, CardContent, Grid, useTheme } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import CheckIcon from "@mui/icons-material/Check";

import { useCompliance } from "../../api";
import PageHeader from "../../layout/PageHeader";
import * as recipes from "../../theme/recipes";
import { toComplianceTable, type ComplianceRow } from "./compliance";

const cellSx = {
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  lineHeight: 1.7,
  py: 2,
} as const;

/** 3GPP and NIST requirements and how SE-RAN covers them. */
export default function CompliancePage() {
  const theme = useTheme();
  const c = theme.custom;
  const compliance = useCompliance();
  const { columns, rows } = useMemo(() => toComplianceTable(compliance.data), [compliance.data]);

  const gridColumns = useMemo<GridColDef<ComplianceRow>[]>(
    () =>
      columns.map((col) => ({
        field: col.field,
        headerName: col.header,
        flex: col.flex,
        renderCell: ({ value }) => (
          <Box
            title={String(value ?? "")}
            sx={{
              ...cellSx,
              ...(col.checked && { display: "flex", alignItems: "center", fontWeight: 500 }),
            }}
          >
            {col.checked && (
              <CheckIcon color="success" sx={{ fontSize: "1.3em", mr: 1 }} aria-label="checkmark" />
            )}
            {value}
          </Box>
        ),
      })),
    [columns],
  );

  return (
    <Grid container spacing={3} sx={{ p: "20px" }}>
      <Grid size={12}>
        <PageHeader
          title="Compliance"
          subtitle="SE-RAN ensures the 3GPP & NIST security requirements and compliance for RAN and UEs."
        />
      </Grid>
      <Grid size={12}>
        <Card sx={recipes.panelSx(theme)}>
          <CardContent>
            {compliance.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Could not load compliance data: {compliance.error.message}
              </Alert>
            )}
            <Box
              sx={{
                height: 700,
                width: "100%",
                background: c.bgSurface,
                borderRadius: 2,
                border: `1px solid ${c.border}`,
                boxShadow: c.shadowRaised,
              }}
            >
              <DataGrid
                rows={rows}
                columns={gridColumns}
                loading={compliance.isPending}
                getRowClassName={({ indexRelativeToCurrentPage }) =>
                  indexRelativeToCurrentPage % 2 === 0 ? "even" : "odd"
                }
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
                  "& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller":
                    {
                      backgroundColor: "transparent",
                    },
                  "& .MuiDataGrid-columnHeaders": {
                    background: c.headerGradient,
                    color: c.textOnPrimary,
                    fontWeight: "bold",
                    fontSize: 16,
                    borderTopLeftRadius: 8,
                    borderTopRightRadius: 8,
                  },
                  "& .MuiDataGrid-row": {
                    bgcolor: c.bgElevated,
                    color: c.textPrimary,
                    "&.even": { bgcolor: c.bgAlt },
                    "&:hover": { bgcolor: c.rowHover },
                  },
                  "& .MuiDataGrid-cell": {
                    borderBottom: `1px solid ${c.border}`,
                    color: c.textPrimary,
                  },
                  "& .MuiDataGrid-footerContainer": {
                    background: c.bgSurface,
                    borderTop: `1px solid ${c.border}`,
                    color: c.textPrimary,
                  },
                  "& .MuiTablePagination-root, & .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
                    { color: c.textPrimary },
                }}
              />
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
