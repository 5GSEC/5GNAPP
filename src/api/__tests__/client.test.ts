import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, request } from "../client";

function mockFetch(response: Response | Error) {
  const fn = vi.fn(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("request", () => {
  it("returns parsed JSON and calls the configured base URL", async () => {
    const fetchFn = mockFetch(jsonResponse({ "1": { status: "1" } }));

    const data = await request<Record<string, unknown>>("/fetchSdlData");

    expect(data).toEqual({ "1": { status: "1" } });
    expect(fetchFn).toHaveBeenCalledWith(
      "http://localhost:8080/fetchSdlData",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("sends JSON bodies with a JSON content type", async () => {
    const fetchFn = mockFetch(jsonResponse({ message: "ok" }));

    await request("/deployXapp", { method: "POST", json: { xapp_name: "MobiWatch xApp" } });

    const [, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.body).toBe(JSON.stringify({ xapp_name: "MobiWatch xApp" }));
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("throws ApiError with the backend's error message and logs", async () => {
    mockFetch(jsonResponse({ error: "Invalid xapp_name", logs: ["step 1"] }, 400));

    const err = await request("/buildXapp", { method: "POST", json: {} }).catch((e: ApiError) => e);

    expect(err).toBeInstanceOf(ApiError);
    if (!(err instanceof ApiError)) return;
    expect(err.message).toBe("Invalid xapp_name");
    expect(err.status).toBe(400);
    expect(err.logs).toEqual(["step 1"]);
  });

  it("falls back to a generic message when the error body is not JSON", async () => {
    mockFetch(new Response("Internal Server Error", { status: 500 }));

    await expect(request("/llm/models")).rejects.toMatchObject({
      message: "GET /llm/models failed with HTTP 500",
      status: 500,
    });
  });

  it("reports an unreachable backend as status 0", async () => {
    mockFetch(new TypeError("Failed to fetch"));

    await expect(request("/fetchServiceStatus")).rejects.toMatchObject({ status: 0 });
  });

  it("returns text and empty responses when asked", async () => {
    mockFetch(new Response("rule A", { status: 200 }));
    await expect(request<string>("/api/mobieexpert/rules", { responseType: "text" })).resolves.toBe(
      "rule A",
    );

    mockFetch(new Response(null, { status: 204 }));
    await expect(
      request("/api/mobieexpert/rules", { method: "PUT", text: "x", responseType: "none" }),
    ).resolves.toBeUndefined();
  });
});
