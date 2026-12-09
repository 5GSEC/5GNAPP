/** Turns the compliance CSV (first row = headers) into table columns and rows. */
import type { ComplianceData } from "../../api";

export interface ComplianceColumn {
  field: string;
  header: string;
  /** The first (category) column is narrower. */
  flex: number;
  /** The "SE-RAN Solutions" column gets a check mark. */
  checked: boolean;
}

export type ComplianceRow = { id: number } & Record<string, string | number>;

export function toComplianceTable(data: ComplianceData | undefined): {
  columns: ComplianceColumn[];
  rows: ComplianceRow[];
} {
  const [headerRow, ...lines] = data?.data ?? [];
  if (!headerRow) return { columns: [], rows: [] };

  const headers = headerRow.map((h) => h.trim());
  const columns = headers.map((header, i) => ({
    field: `col${i}`,
    header,
    flex: i === 0 || header.toLowerCase() === "category" ? 1 : 2,
    checked: header.toLowerCase() === "se-ran solutions",
  }));
  const rows = lines.map((line, id) => {
    const row: ComplianceRow = { id };
    headers.forEach((_, i) => {
      row[`col${i}`] = (line[i] ?? "").trim();
    });
    return row;
  });
  return { columns, rows };
}
