/**
 * One function per backend endpoint (server/server.py). No React here:
 * components use the hooks in ./queries, which wrap these.
 */
import { request } from "./client";
import type {
  ChatResponse,
  ComplianceData,
  EventData,
  LLMConfig,
  LLMConfigUpdate,
  LLMModelList,
  NetworkData,
  ResumeCommand,
  SecurityAnalysisResponse,
  ServiceName,
  ServiceStatus,
  TimeSeriesData,
  XappActionResult,
} from "./types";

type Opts = { signal?: AbortSignal };

/* ------------------------------------------------------ network telemetry */

export const networkApi = {
  getNetwork: (o?: Opts) => request<NetworkData>("/fetchSdlData", o),
  getEvents: (o?: Opts) => request<EventData>("/fetchSdlEventData", o),
  getTimeSeries: (o?: Opts) => request<TimeSeriesData>("/fetchTimeSeriesData", o),
};

/* ------------------------------------------------------------------ xApps */

const xappAction = (path: string, xappName: ServiceName) =>
  request<XappActionResult>(path, { method: "POST", json: { xapp_name: xappName } });

export const xappApi = {
  getServiceStatus: (o?: Opts) => request<ServiceStatus>("/fetchServiceStatus", o),
  build: (xappName: ServiceName) => xappAction("/buildXapp", xappName),
  deploy: (xappName: ServiceName) => xappAction("/deployXapp", xappName),
  undeploy: (xappName: ServiceName) => xappAction("/unDeployXapp", xappName),
};

/* ------------------------------------------------------- MobieXpert rules */

export const mobieXpertApi = {
  /** Contents of rules.pbest. */
  getRules: (o?: Opts) => request<string>("/api/mobieexpert/rules", { ...o, responseType: "text" }),
  saveRules: (rules: string) =>
    request<void>("/api/mobieexpert/rules", { method: "PUT", text: rules, responseType: "none" }),
};

/* ---------------------------------------------------------------- MobiLLM */

export const mobiLLMApi = {
  chat: (message: string) =>
    request<ChatResponse>("/mobillm/chat", { method: "POST", json: { message } }),
  securityAnalysis: (message: string) =>
    request<SecurityAnalysisResponse>("/mobillm/security_analysis", {
      method: "POST",
      json: { message },
    }),
  resume: (command: ResumeCommand) =>
    request<SecurityAnalysisResponse>("/mobillm/sendLLMResumeCommand", {
      method: "POST",
      json: command,
    }),
  getConfig: (o?: Opts) => request<LLMConfig>("/llm/config", o),
  saveConfig: (config: LLMConfigUpdate) =>
    request<{ status: string }>("/llm/config", { method: "POST", json: config }),
  getModels: (o?: Opts) => request<LLMModelList>("/llm/models", o),
};

/* ------------------------------------------------------------- compliance */

export const complianceApi = {
  getCompliance: (o?: Opts) => request<ComplianceData>("/getComplianceData", o),
};
