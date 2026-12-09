import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useNetworkSnapshot } from "../queries";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(() => vi.unstubAllGlobals());

describe("useNetworkSnapshot", () => {
  it("fetches network, then events, then time series (backend depends on this order)", async () => {
    const calls: string[] = [];
    const bodies: Record<string, unknown> = {
      "/fetchSdlData": { "20000": { status: "1", ue: {} } },
      "/fetchSdlEventData": { "1": { id: 1, name: "Blind DoS", active: true } },
      "/fetchTimeSeriesData": { active_bs: {}, active_ue: {}, critical_event: {}, total_event: {} },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const path = new URL(url).pathname;
        calls.push(path);
        return new Response(JSON.stringify(bodies[path]), { status: 200 });
      }),
    );

    const { result } = renderHook(() => useNetworkSnapshot(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(calls).toEqual(["/fetchSdlData", "/fetchSdlEventData", "/fetchTimeSeriesData"]);
    expect(result.current.data?.events["1"].name).toBe("Blind DoS");
  });
});
