/** Pure helpers for the dashboard status section (services and metrics). */
import type { ServiceName, ServiceStatus, TimeSeries, TimeSeriesData } from "../../../api";

/* --------------------------------------------------------------- services */

export interface ServiceRow {
  id: number;
  service: ServiceName;
  /** e.g. "Running (1d)", or "Inactive". */
  status: string;
}

/**
 * Status strings look like "name;ready;status;restarts;age", or "" when not running.
 * The age is left out when unknown, e.g. "Unreachable" when Docker cannot be reached.
 */
export function toServiceRows(services: ServiceStatus | undefined): ServiceRow[] {
  return Object.entries(services ?? {}).map(([service, raw], id) => {
    const parts = (raw || "").split(";");
    const status = parts[2] || "Inactive";
    const age = parts[4] || "";
    return { id, service, status: status === "Inactive" || !age ? status : `${status} (${age})` };
  });
}

export type ServiceState = "running" | "pending" | "inactive" | "unknown";

export function serviceState(status: string): ServiceState {
  if (status.startsWith("Running")) return "running";
  const pending = ["ContainerCreating", "Terminating", "Pending", "Starting", "Created"];
  if (pending.some((p) => status.startsWith(p))) return "pending";
  // "Exited (0)": a stopped Docker container, e.g. the MobiFlow Agent.
  if (status.startsWith("Inactive") || status.startsWith("Exited")) return "inactive";
  return "unknown";
}

/* ---------------------------------------------------------------- metrics */

export interface Point {
  ts: number;
  val: number;
}

export interface Metric {
  key: keyof TimeSeriesData;
  label: string;
  /** Rising counts are bad news (shown in red); falling is good. */
  risingIsBad: boolean;
}

export const METRICS: Metric[] = [
  { key: "active_bs", label: "Active Cells", risingIsBad: false },
  { key: "active_ue", label: "Active UEs", risingIsBad: false },
  { key: "critical_event", label: "Critical Events", risingIsBad: true },
  { key: "total_event", label: "Total Events", risingIsBad: true },
];

export function toPoints(series: TimeSeries | undefined): Point[] {
  return Object.entries(series ?? {}).map(([ts, val]) => ({ ts: Number(ts), val }));
}

export type TrendDirection = "up" | "down" | "flat";

export interface Trend {
  direction: TrendDirection;
  /** Absolute percent change, rounded. */
  percent: number;
}

/**
 * Change between the latest value and the most recent value that differs
 * from it, so a long flat stretch still shows the last real change.
 */
export function computeTrend(values: number[]): Trend {
  if (values.length === 0) return { direction: "flat", percent: 0 };
  const last = values[values.length - 1];
  let previous = last;
  for (let i = values.length - 2; i >= 0; i--) {
    if (values[i] !== last) {
      previous = values[i];
      break;
    }
  }
  if (previous === last) return { direction: "flat", percent: 0 };
  if (previous === 0) return { direction: "up", percent: 100 };
  const change = ((last - previous) / Math.abs(previous)) * 100;
  return { direction: change > 0 ? "up" : "down", percent: Math.round(Math.abs(change)) };
}

/** Y range with some headroom; a flat zero line sits in the middle. */
export function valueRange(values: number[]): { min: number; max: number } | undefined {
  if (values.length === 0) return undefined;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return { min: lo === 0 ? -0.5 : lo * 0.9, max: hi === 0 ? 0.5 : hi * 1.1 };
}
