/**
 * MobiLLM analysis for one event: run / regenerate the analysis, and resolve
 * a proposed config change (deny, approve without reboot, approve and reboot).
 */
import { useCallback } from "react";

import { mobiLLMApi } from "../../../api";
import { buildAnalysisPrompt, type EventRow } from "../eventRows";
import { EMPTY_ANALYSIS, useAnalysisStore, type EventAnalysis } from "./AnalysisProvider";

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Unknown error");

export function useEventAnalysis(event: EventRow | null) {
  const { analyses, update, requestIds } = useAnalysisStore();
  const eventId = event?.id;
  const analysis: EventAnalysis | undefined = eventId === undefined ? undefined : analyses[eventId];

  /** Runs the analysis. Without `force`, keeps a finished or in-flight one. */
  const analyze = useCallback(
    async ({ force = false } = {}) => {
      if (!event) return;
      const id = event.id;
      const existing = analyses[id];
      if (!force) {
        // Keep a finished or in-flight analysis; only retry after an error.
        if (existing && existing.status !== "error") return;
        // Started but not yet in state (e.g. StrictMode runs effects twice).
        if (!existing && requestIds.current[id] !== undefined) return;
      }

      const requestId = (requestIds.current[id] ?? 0) + 1;
      requestIds.current[id] = requestId;
      update(id, () => ({ ...EMPTY_ANALYSIS, status: "loading" }));

      const isLatest = () => requestIds.current[id] === requestId;
      try {
        const data = await mobiLLMApi.securityAnalysis(buildAnalysisPrompt(event));
        if (!isLatest()) return;
        update(id, () => ({
          ...EMPTY_ANALYSIS,
          status: "done",
          threadId: data.thread_id,
          output: data.output || "",
          interrupted: data.interrupted || false,
          actionStrategy: data.action_strategy,
          interruptPrompt: data.interrupt_prompt,
          originalConfig: data.original_config,
          updatedConfig: data.updated_config,
        }));
      } catch (e) {
        if (!isLatest()) return;
        update(id, () => ({ ...EMPTY_ANALYSIS, status: "error", error: errorMessage(e) }));
      }
    },
    [event, analyses, update, requestIds],
  );

  /** Runs a resume action and records its outcome (or error) on the analysis. */
  const runAction = useCallback(
    async (action: (threadId: string) => Promise<string | undefined>) => {
      if (eventId === undefined || !analysis?.threadId) return;
      update(eventId, { actionRunning: true, actionError: undefined });
      try {
        const outcome = await action(analysis.threadId);
        update(eventId, {
          actionRunning: false,
          actionOutcome: outcome || "The action finished, but MobiLLM returned no outcome message.",
        });
      } catch (e) {
        update(eventId, { actionRunning: false, actionError: errorMessage(e) });
      }
    },
    [eventId, analysis?.threadId, update],
  );

  /** Reject the proposed config change. */
  const deny = useCallback(
    () =>
      runAction(
        async (threadId) =>
          (await mobiLLMApi.resume({ type: "deny", thread_id: threadId })).outcome,
      ),
    [runAction],
  );

  /**
   * Apply the (possibly edited) config. The agent then asks whether to reboot
   * the RAN; answer "accept" to reboot or "deny" to apply without rebooting.
   */
  const approve = useCallback(
    (config: string, { reboot }: { reboot: boolean }) =>
      runAction(async (threadId) => {
        const edited = await mobiLLMApi.resume({
          type: "edit",
          config_data: config,
          thread_id: threadId,
        });
        if (!edited.interrupted) {
          // Expected a reboot question; surface whatever the agent returned.
          console.warn("MobiLLM applied the config without asking about a reboot:", edited);
          return edited.outcome;
        }
        const final = await mobiLLMApi.resume({
          type: reboot ? "accept" : "deny",
          thread_id: threadId,
        });
        return final.outcome;
      }),
    [runAction],
  );

  return { analysis, analyze, deny, approve };
}
