/**
 * App-wide store for MobiLLM event analyses, so an analysis (and any pending
 * config review) survives navigating away from the Issues page and back.
 *
 * One record per event replaces the previous nine parallel maps keyed by
 * thread id (GenAIContext).
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { ConfigPayload } from "../../../api";

export interface EventAnalysis {
  status: "loading" | "done" | "error";
  error?: string;
  /** MobiLLM conversation thread; needed to resume an interrupted analysis. */
  threadId?: string;
  /** Markdown analysis report. */
  output: string;
  /** true when the agent proposed a config change that needs human review. */
  interrupted: boolean;
  actionStrategy?: string;
  interruptPrompt?: string;
  originalConfig?: ConfigPayload;
  updatedConfig?: ConfigPayload;
  /** Review-dialog action (deny / approve) state. */
  actionRunning: boolean;
  actionOutcome?: string;
  actionError?: string;
}

type Update = Partial<EventAnalysis> | ((prev: EventAnalysis | undefined) => EventAnalysis);

interface AnalysisStore {
  analyses: Record<number, EventAnalysis>;
  update: (eventId: number, update: Update) => void;
  /** Latest request id per event; replies from older requests are ignored. */
  requestIds: React.MutableRefObject<Record<number, number>>;
}

const AnalysisContext = createContext<AnalysisStore | null>(null);

export const EMPTY_ANALYSIS: EventAnalysis = {
  status: "loading",
  output: "",
  interrupted: false,
  actionRunning: false,
};

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [analyses, setAnalyses] = useState<Record<number, EventAnalysis>>({});
  const requestIds = useRef<Record<number, number>>({});

  const update = useCallback((eventId: number, change: Update) => {
    setAnalyses((prev) => {
      const current = prev[eventId];
      const next =
        typeof change === "function"
          ? change(current)
          : { ...EMPTY_ANALYSIS, ...current, ...change };
      return { ...prev, [eventId]: next };
    });
  }, []);

  const value = useMemo(() => ({ analyses, update, requestIds }), [analyses, update]);
  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysisStore(): AnalysisStore {
  const store = useContext(AnalysisContext);
  if (!store) throw new Error("useAnalysisStore must be used inside <AnalysisProvider>");
  return store;
}
