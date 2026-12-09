/**
 * Pure helpers for the network topology views: decoding UE/BS fields and
 * summarizing events. No React, so they are easy to unit-test.
 */
import type {
  BaseStation,
  EventData,
  MobiFlowRecord,
  NetworkEvent,
  UserEquipment,
} from "../../../api";

/* --------------------------------------------------------- field decoding */

type CodeMap = Record<string, string>;

const RRC_STATE: CodeMap = {
  0: "RRC_Inactive",
  1: "RRC_Idle",
  2: "RRC_Connected",
  3: "RRC_Reconfigured",
};
const NAS_STATE: CodeMap = { 0: "EMM_Deregistered", 1: "EMM_Registered_Init", 2: "EMM_Registered" };
const RRC_SEC_STATE: CodeMap = {
  0: "SEC_CONTEXT_NOT_EXIST",
  1: "RRC_SEC_CONTEXT_INTEGRITY_PROTECTED",
  2: "RRC_SEC_CONTEXT_CIPHERED",
  3: "RRC_SEC_CONTEXT_CIPHERED_AND_INTEGRITY_PROTECTED",
};
const RRC_CIPHER: CodeMap = { 0: "NEA0", 1: "128-NEA1", 2: "128-NEA2", 3: "128-NEA3" };
const RRC_INTEGRITY: CodeMap = { 0: "NIA0", 1: "128-NIA1", 2: "128-NIA2", 3: "128-NIA3" };
const NAS_CIPHER: CodeMap = {
  0: "5G-EA0",
  1: "128-5G-EA1",
  2: "128-5G-EA2",
  3: "128-5G-EA3",
  4: "5G-EA4",
  5: "5G-EA5",
  6: "5G-EA6",
  7: "5G-EA7",
};
const NAS_INTEGRITY: CodeMap = {
  0: "5G-IA0",
  1: "128-5G-IA1",
  2: "128-5G-IA2",
  3: "128-5G-IA3",
  4: "5G-IA4",
  5: "5G-IA5",
  6: "5G-IA6",
  7: "5G-IA7",
};

const isBlank = (v: unknown) => v === undefined || v === null || v === "";

/**
 * How to decode each field, and what to show for an unknown code: either a
 * fixed label or the raw value (`null`).
 */
const DECODERS: Record<string, [CodeMap, string | null]> = {
  rrc_state: [RRC_STATE, null],
  nas_state: [NAS_STATE, "Unknown"],
  rrc_sec_state: [RRC_SEC_STATE, "Unknown"],
  rrc_cipher_alg: [RRC_CIPHER, "Unknown"],
  rrc_integrity_alg: [RRC_INTEGRITY, "Unknown"],
  nas_cipher_alg: [NAS_CIPHER, null],
  nas_integrity_alg: [NAS_INTEGRITY, "Unknown"],
};

/** Human-readable value for a UE or MobiFlow field; "N/A" when empty. */
export function formatField(field: string, value: unknown): string {
  if (isBlank(value)) return "N/A";
  const decoder = DECODERS[field];
  if (!decoder) return String(value);
  const [map, unknown] = decoder;
  return map[String(value)] ?? unknown ?? String(value);
}

/** Identity and security columns of the UE details table. */
export const UE_SECURITY_FIELDS = [
  "gnb_cu_ue_f1ap_id",
  "rnti",
  "s_tmsi",
  "rrc_cipher_alg",
  "rrc_integrity_alg",
  "nas_cipher_alg",
  "nas_integrity_alg",
] as const satisfies readonly (keyof UserEquipment)[];

/** Columns of the MobiFlow telemetry table. */
export const MOBIFLOW_FIELDS = [
  "msg_id",
  "rrc_msg",
  "nas_msg",
  "rrc_state",
  "nas_state",
  "rrc_sec_state",
] as const satisfies readonly (keyof MobiFlowRecord)[];

/** RRC state from the UE's latest MobiFlow record. */
export function ueStateLabel(ue: UserEquipment | undefined): string {
  const last = ue?.mobiflow?.at(-1);
  if (!last) return "Unknown";
  return RRC_STATE[last.rrc_state] ?? String(last.rrc_state);
}

/** Latest update time, falling back to when the UE was first seen. */
export function ueLastUpdate(ue: UserEquipment | undefined): string | undefined {
  return ue?.Timestamp ?? ue?.timestamp;
}

/* ---------------------------------------------------------- base stations */

export type BsStatusLabel = "Connected" | "Disconnected" | "Unknown";

export function bsStatusLabel(status: BaseStation["status"] | undefined): BsStatusLabel | null {
  if (!status) return null;
  if (String(status) === "1") return "Connected";
  if (String(status) === "2") return "Disconnected";
  return "Unknown";
}

export const isConnected = (bs: BaseStation) => String(bs.status) === "1";
export const isDisconnected = (bs: BaseStation) => String(bs.status) === "2";

/**
 * Spreads UEs around their base station: 0°, then alternating either side
 * (0, -step, +step, -2·step, …), so new UEs don't all pile up on one side.
 */
export function everyOtherDegree(index: number, count: number): number {
  return index % 2 === 0 ? (index / 2) * (360 / count) : 360 - ((index + 1) / 2) * (360 / count);
}

/* ----------------------------------------------------------------- events */

export function eventsForCell(events: EventData | undefined, cellId: string): NetworkEvent[] {
  return Object.values(events ?? {}).filter((ev) => ev.cellID === cellId);
}

export function eventsForUe(events: NetworkEvent[], ueId: string): NetworkEvent[] {
  return events.filter((ev) => ev.ueID === ueId);
}

export type Health = "healthy" | "warning" | "critical";

export interface EventSummary {
  total: number;
  critical: number;
  health: Health;
}

export function summarizeEvents(events: NetworkEvent[]): EventSummary {
  const critical = events.filter((ev) => ev.severity === "Critical").length;
  const health: Health = critical > 0 ? "critical" : events.length > 0 ? "warning" : "healthy";
  return { total: events.length, critical, health };
}

/** Most severe level among the events, for the UE icon's background tint. */
export function highestSeverity(events: NetworkEvent[]): "Critical" | "Warning" | "Info" | null {
  let found: "Warning" | "Info" | null = null;
  for (const ev of events) {
    if (ev.severity === "Critical") return "Critical";
    if (ev.severity === "Warning") found = "Warning";
    else if (ev.severity === "Info" && !found) found = "Info";
  }
  return found;
}
