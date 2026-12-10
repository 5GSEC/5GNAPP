/**
 * Response and request types for the Flask backend (server/server.py).
 *
 * Shapes are derived from the code that produces them:
 *   - network / events / time series / services: server/MobiLLM/tools/sdl_apis.py
 *   - MobiLLM chat / analysis / resume:           server/MobiLLM/service.py, server.py
 * Most values come from parsing SDL strings, so numbers often arrive as strings.
 */

/* ---------------------------------------------------------------- network */

/** One MobiFlow telemetry record for a UE (GET /fetchSdlData). */
export interface MobiFlowRecord {
  msg_id: number;
  abnormal: { value: boolean; source: string };
  rrc_msg: string;
  nas_msg: string;
  rrc_state: string;
  nas_state: string;
  rrc_sec_state: string;
  reserved_field_1: string;
  reserved_field_2: string;
  reserved_field_3: string;
  timestamp: string;
}

export interface UserEquipment {
  gnb_cu_ue_f1ap_id: string;
  rnti: string;
  s_tmsi: string;
  mobile_id: string;
  rrc_cipher_alg: string;
  rrc_integrity_alg: string;
  nas_cipher_alg: string;
  nas_integrity_alg: string;
  /** When the UE was first seen. */
  timestamp: string;
  /**
   * When the UE was last updated. Only present after a second MobiFlow record
   * (sdl_apis.py writes it with a capital T on update).
   */
  Timestamp?: string;
  mobiflow: MobiFlowRecord[];
  event: Record<string, unknown>;
}

export interface BaseStation {
  mcc: string;
  mnc: string;
  tac: string;
  report_period: string;
  /** "1" when the cell is active. */
  status: string;
  timestamp: string;
  /** Connected UEs keyed by gNB-DU UE F1AP ID. */
  ue: Record<string, UserEquipment>;
}

/** GET /fetchSdlData: base stations keyed by NR cell ID. */
export type NetworkData = Record<string, BaseStation>;

/* ----------------------------------------------------------------- events */

export type EventSeverity = "Critical" | "Warning" | (string & {});

/** An event detected by MobieXpert or MobiWatch (GET /fetchSdlEventData). */
export interface NetworkEvent {
  id: number;
  /** "MobieXpert" or "MobiWatch_<model>". */
  source: string;
  name: string;
  cellID: string;
  ueID: string;
  timestamp: string;
  severity: EventSeverity;
  description: string;
  /** false when the event is not related to a currently active UE. */
  active: boolean;
  /** MobiWatch only: index (or list) of the related MobiFlow records. */
  mobiflow_index?: string;
}

/** GET /fetchSdlEventData: events keyed by event ID. */
export type EventData = Record<string, NetworkEvent>;

/* ------------------------------------------------------------ time series */

/** Unix timestamp (seconds, as a JSON key) → value. */
export type TimeSeries = Record<string, number>;

/** GET /fetchTimeSeriesData */
export interface TimeSeriesData {
  active_bs: TimeSeries;
  active_ue: TimeSeries;
  critical_event: TimeSeries;
  total_event: TimeSeries;
}

/* --------------------------------------------------------------- services */

/** Display names the backend reports for known pods. */
export type ServiceName =
  "E2 Manager" | "MobiFlow Auditor xApp" | "MobieXpert xApp" | "MobiWatch xApp" | (string & {});

/**
 * GET /fetchServiceStatus: service name → "name;ready;status;restarts;age",
 * or "" when the service is not running.
 */
export type ServiceStatus = Partial<Record<ServiceName, string>>;

/** POST /buildXapp, /deployXapp, /unDeployXapp (success body). */
export interface XappActionResult {
  message: string;
  logs?: string[];
}

/* ---------------------------------------------------------------- MobiLLM */

/** POST /mobillm/chat */
export interface ChatResponse {
  output: string;
  thread_id?: string;
}

/** Config the agent wants a human to review (string, or parsed JSON). */
export type ConfigPayload = string | Record<string, unknown>;

/** POST /mobillm/security_analysis and /mobillm/sendLLMResumeCommand */
export interface SecurityAnalysisResponse {
  output: string;
  thread_id: string;
  /** true when the agent paused for human approval of a config change. */
  interrupted?: boolean;
  action_strategy?: string;
  interrupt_prompt?: string;
  original_config?: ConfigPayload;
  updated_config?: ConfigPayload;
  /** Resume only: human-readable result of the approved/denied action. */
  outcome?: string;
}

/** Body of POST /mobillm/sendLLMResumeCommand */
export interface ResumeCommand {
  type: "accept" | "deny" | "edit";
  thread_id: string;
  /** Required for "edit": the human-edited config. */
  config_data?: string;
}

/** GET/POST /llm/config */
export interface LLMConfig {
  /** The key itself is never sent back; only whether one is saved. */
  api_key_set: boolean;
  /** Last characters of the saved key, e.g. "…a1b2". */
  api_key_hint: string | null;
  model: string | null;
}

/** POST /llm/config. Omit api_key (or send "") to keep the saved key. */
export interface LLMConfigUpdate {
  api_key?: string;
  model: string;
}

/** GET /llm/models */
export interface LLMModelList {
  models: string[];
}

/* ------------------------------------------------------------- compliance */

/** GET /getComplianceData: CSV rows, first row is the header. */
export interface ComplianceData {
  data: string[][];
}

/* ----------------------------------------------------------------- errors */

/** Error body the backend returns with non-2xx responses. */
export interface ApiErrorBody {
  error?: string;
  hint?: string;
  logs?: string[];
}
