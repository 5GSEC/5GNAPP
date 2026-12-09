import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnalysisProvider } from "../analysis/AnalysisProvider";
import { useEventAnalysis } from "../analysis/useEventAnalysis";
import type { EventRow } from "../eventRows";

const EVENT: EventRow = {
  id: 1,
  cellID: "20000",
  ueID: "7",
  source: "MobieXpert",
  name: "Blind DoS",
  time: "N/A",
  description: "RRC flood",
  severity: "Critical",
  active: true,
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <AnalysisProvider>{children}</AnalysisProvider>
);

/** Stubs fetch with a queue of handlers, one per request; records request bodies. */
function stubBackend(
  handlers: Array<(body: Record<string, unknown>) => Response | Promise<Response>>,
) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body ?? "{}"));
      calls.push({ path: new URL(url).pathname, body });
      const handler = handlers.shift();
      if (!handler) throw new Error("unexpected request");
      return handler(body);
    }),
  );
  return calls;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe("useEventAnalysis", () => {
  it("runs the analysis once and keeps the result", async () => {
    const calls = stubBackend([
      () => json({ output: "**Threat**", thread_id: "t1", interrupted: true }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });

    await act(() => result.current.analyze());
    expect(result.current.analysis).toMatchObject({
      status: "done",
      output: "**Threat**",
      threadId: "t1",
      interrupted: true,
    });

    await act(() => result.current.analyze()); // cached: no second request
    expect(calls).toHaveLength(1);
    expect(calls[0].body.message).toContain("Blind DoS");
  });

  it("does not start a duplicate request while one is in flight", async () => {
    let release!: (r: Response) => void;
    const calls = stubBackend([() => new Promise<Response>((r) => (release = r))]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });

    act(() => {
      result.current.analyze();
      result.current.analyze(); // e.g. StrictMode running the effect twice
    });
    expect(calls).toHaveLength(1);
    await act(async () => release(json({ output: "ok", thread_id: "t1" })));
    expect(result.current.analysis?.status).toBe("done");
  });

  it("ignores a stale reply that arrives after Regenerate", async () => {
    let releaseFirst!: (r: Response) => void;
    stubBackend([
      () => new Promise<Response>((r) => (releaseFirst = r)),
      () => json({ output: "fresh", thread_id: "t2" }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });

    act(() => void result.current.analyze());
    await act(() => result.current.analyze({ force: true })); // Regenerate
    await act(async () => releaseFirst(json({ output: "stale", thread_id: "t1" })));

    expect(result.current.analysis).toMatchObject({ output: "fresh", threadId: "t2" });
  });

  it("records errors and retries on the next analyze()", async () => {
    stubBackend([
      () => json({ error: "LLM quota exceeded" }, 500),
      () => json({ output: "ok", thread_id: "t1" }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });

    await act(() => result.current.analyze());
    expect(result.current.analysis).toMatchObject({ status: "error", error: "LLM quota exceeded" });

    await act(() => result.current.analyze());
    expect(result.current.analysis?.status).toBe("done");
  });

  it("approve with reboot: sends the edited config, then accepts the reboot", async () => {
    const calls = stubBackend([
      () => json({ output: "plan", thread_id: "t1", interrupted: true }),
      () => json({ interrupted: true, interrupt_prompt: "Reboot the RAN?" }),
      () => json({ outcome: "Config applied successfully" }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });
    await act(() => result.current.analyze());

    await act(() => result.current.approve("x=2", { reboot: true }));

    expect(calls.slice(1).map((c) => c.body)).toEqual([
      { type: "edit", config_data: "x=2", thread_id: "t1" },
      { type: "accept", thread_id: "t1" },
    ]);
    expect(result.current.analysis).toMatchObject({
      actionRunning: false,
      actionOutcome: "Config applied successfully",
    });
  });

  it("approve without reboot answers the reboot question with deny", async () => {
    const calls = stubBackend([
      () => json({ output: "plan", thread_id: "t1", interrupted: true }),
      () => json({ interrupted: true }),
      () => json({ outcome: "Applied without reboot" }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });
    await act(() => result.current.analyze());

    await act(() => result.current.approve("x=2", { reboot: false }));

    expect(calls[2].body).toEqual({ type: "deny", thread_id: "t1" });
  });

  it("deny sends a single deny command", async () => {
    const calls = stubBackend([
      () => json({ output: "plan", thread_id: "t1", interrupted: true }),
      () => json({ outcome: "Changes rejected" }),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });
    await act(() => result.current.analyze());

    await act(() => result.current.deny());

    expect(calls[1].body).toEqual({ type: "deny", thread_id: "t1" });
    expect(result.current.analysis?.actionOutcome).toBe("Changes rejected");
  });

  it("surfaces action failures instead of swallowing them", async () => {
    stubBackend([
      () => json({ output: "plan", thread_id: "t1", interrupted: true }),
      () => json({ error: "thread not found" }, 500),
    ]);
    const { result } = renderHook(() => useEventAnalysis(EVENT), { wrapper });
    await act(() => result.current.analyze());

    await act(() => result.current.deny());

    await waitFor(() => expect(result.current.analysis?.actionError).toBe("thread not found"));
    expect(result.current.analysis?.actionOutcome).toBeUndefined();
  });
});
