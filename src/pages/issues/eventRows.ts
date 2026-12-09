/** Pure helpers for the Issues table: no React, easy to unit-test. */
import type { ConfigPayload, EventData, EventSeverity } from "../../api";
import { parseTimestamp } from "../../shared/utils/time";

/** One row of the events table. */
export interface EventRow {
  id: number;
  cellID: string;
  ueID: string;
  source: string;
  name: string;
  /** Display string (Date#toString), or "N/A". */
  time: string;
  description: string;
  severity: EventSeverity;
  /** false when the event is not related to a currently active UE. */
  active: boolean;
}

export function toEventRows(events: EventData | undefined): EventRow[] {
  return Object.values(events ?? {}).map((event) => ({
    id: event.id,
    cellID: event.cellID,
    ueID: event.ueID,
    source: event.source || "Unknown",
    name: event.name || "Unknown",
    time: parseTimestamp(event.timestamp)?.toString() ?? "N/A",
    description: event.description || "No description available",
    severity: event.severity || "Medium",
    active: event.active || false,
  }));
}

const SEARCHABLE: (keyof EventRow)[] = [
  "id",
  "source",
  "name",
  "cellID",
  "ueID",
  "time",
  "severity",
  "description",
];

/** Case-insensitive match against any visible column. */
export function filterRows(rows: EventRow[], query: string): EventRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    SEARCHABLE.some((key) =>
      String(row[key] ?? "")
        .toLowerCase()
        .includes(q),
    ),
  );
}

/** Prompt sent to MobiLLM's security analysis agent. */
export function buildAnalysisPrompt(row: EventRow): string {
  return `
Event Details:
- Source: ${row.source}
- Name: ${row.name}
- Cell ID: ${row.cellID}
- UE ID: ${row.ueID}
- Time: ${row.time}
- Severity: ${row.severity}
- Description: ${row.description}
`;
}

/** Config payloads may arrive as JSON objects or strings; show them as text. */
export function configToText(config: ConfigPayload | undefined | null): string {
  if (config && typeof config === "object") return JSON.stringify(config, null, 2);
  return config || "";
}

export type OutcomeKind = "error" | "success" | "info";

/** Picks the icon for an action outcome message. */
export function outcomeKind(outcome: string): OutcomeKind {
  const text = outcome.toLowerCase();
  if (text.includes("error")) return "error";
  if (text.includes("success") || text.includes("approve")) return "success";
  return "info";
}
