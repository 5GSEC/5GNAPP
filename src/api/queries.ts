/**
 * TanStack Query hooks for backend data. Components use these instead of
 * calling fetch, so caching, polling, loading and error state live in one place.
 */
import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { complianceApi, mobieXpertApi, mobiLLMApi, networkApi, xappApi } from "./endpoints";
import type { EventData, LLMConfigUpdate, NetworkData, ServiceName, TimeSeriesData } from "./types";

/** How often live telemetry is refreshed (matches the previous setInterval). */
export const POLL_INTERVAL_MS = 10_000;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Telemetry polls on its own schedule; avoid extra refetches on focus.
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });
}

/** Query keys in one place so invalidation stays consistent. */
export const queryKeys = {
  networkSnapshot: ["network", "snapshot"] as const,
  events: ["network", "events"] as const,
  services: ["xapps", "services"] as const,
  rules: ["mobiexpert", "rules"] as const,
  llmConfig: ["mobillm", "config"] as const,
  llmModels: ["mobillm", "models"] as const,
  compliance: ["compliance"] as const,
};

/* ------------------------------------------------------ network telemetry */

export interface NetworkSnapshot {
  network: NetworkData;
  events: EventData;
  timeSeries: TimeSeriesData;
}

/**
 * Network, events and time series, fetched in that order.
 *
 * The order matters: the backend marks events active/inactive using the UE
 * list it builds while serving /fetchSdlData, so events must be fetched after
 * the network data (same as the old fetchAllData).
 */
export function useNetworkSnapshot() {
  return useQuery({
    queryKey: queryKeys.networkSnapshot,
    queryFn: async ({ signal }): Promise<NetworkSnapshot> => {
      const network = await networkApi.getNetwork({ signal });
      const events = await networkApi.getEvents({ signal });
      const timeSeries = await networkApi.getTimeSeries({ signal });
      return { network, events, timeSeries };
    },
    refetchInterval: POLL_INTERVAL_MS,
  });
}

/** Events only (Issues page). */
export function useEvents() {
  return useQuery({
    queryKey: queryKeys.events,
    queryFn: ({ signal }) => networkApi.getEvents({ signal }),
    refetchInterval: POLL_INTERVAL_MS,
  });
}

/* ------------------------------------------------------------------ xApps */

export function useServiceStatus() {
  return useQuery({
    queryKey: queryKeys.services,
    queryFn: ({ signal }) => xappApi.getServiceStatus({ signal }),
    refetchInterval: POLL_INTERVAL_MS,
  });
}

export type XappAction = "build" | "deploy" | "undeploy";

/** Build, deploy or undeploy an xApp, then refresh service status. */
export function useXappAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, xappName }: { action: XappAction; xappName: ServiceName }) =>
      xappApi[action](xappName),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.services }),
  });
}

/* ------------------------------------------------------- MobieXpert rules */

export function useRules() {
  return useQuery({
    queryKey: queryKeys.rules,
    queryFn: ({ signal }) => mobieXpertApi.getRules({ signal }),
  });
}

export function useSaveRules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rules: string) => mobieXpertApi.saveRules(rules),
    onSuccess: (_data, rules) => queryClient.setQueryData(queryKeys.rules, rules),
  });
}

/* ---------------------------------------------------------------- MobiLLM */

export function useLLMConfig() {
  return useQuery({
    queryKey: queryKeys.llmConfig,
    queryFn: ({ signal }) => mobiLLMApi.getConfig({ signal }),
  });
}

export function useSaveLLMConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (config: LLMConfigUpdate) => mobiLLMApi.saveConfig(config),
    // Refetch the config (the server derives the key hint) and the models,
    // since a new API key can change which models are available.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.llmConfig }),
        queryClient.invalidateQueries({ queryKey: queryKeys.llmModels }),
      ]),
  });
}

/** Available models; only fetched once an API key is configured. */
export function useLLMModels(enabled = true) {
  return useQuery({
    queryKey: queryKeys.llmModels,
    queryFn: ({ signal }) => mobiLLMApi.getModels({ signal }),
    enabled,
  });
}

export function useChat() {
  return useMutation({ mutationFn: (message: string) => mobiLLMApi.chat(message) });
}

export function useSecurityAnalysis() {
  return useMutation({ mutationFn: (message: string) => mobiLLMApi.securityAnalysis(message) });
}

export function useResumeAnalysis() {
  return useMutation({ mutationFn: mobiLLMApi.resume });
}

/* ------------------------------------------------------------- compliance */

export function useCompliance() {
  return useQuery({
    queryKey: queryKeys.compliance,
    queryFn: ({ signal }) => complianceApi.getCompliance({ signal }),
  });
}
