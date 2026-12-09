/** Helpers for page tests: a fake backend and a render with the app's providers. */
import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";

import { AppProviders } from "../AppProviders";

type Handler =
  ((body: unknown) => unknown) | Response | string | Record<string, unknown> | unknown[] | null;

export interface RecordedRequest {
  method: string;
  path: string;
  body: unknown;
}

/**
 * Replaces fetch with a fake backend. Routes are keyed "METHOD /path"; a value
 * is the JSON (or text) reply, a function of the request body, or a Response.
 * Unknown routes fail the test. Returns the list of requests made.
 */
export function stubBackend(routes: Record<string, Handler>): RecordedRequest[] {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const path = new URL(url).pathname;
      const raw = init?.body === undefined ? undefined : String(init.body);
      let body: unknown = raw;
      try {
        body = raw === undefined ? undefined : JSON.parse(raw);
      } catch {
        // plain-text body
      }
      requests.push({ method, path, body });

      const key = `${method} ${path}`;
      if (!(key in routes)) throw new Error(`unexpected request: ${key}`);
      const handler = routes[key];
      const result = typeof handler === "function" ? await handler(body) : handler;
      if (result instanceof Response) return result;
      return new Response(typeof result === "string" ? result : JSON.stringify(result ?? {}), {
        status: 200,
      });
    }),
  );
  return requests;
}

/** A JSON error reply, as the Flask backend sends them. */
export const errorReply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status });

export function renderWithProviders(ui: ReactNode, { path = "/" } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <AppProviders queryClient={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </AppProviders>,
  );
}
