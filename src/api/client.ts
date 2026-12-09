import { apiUrl } from "../config";
import type { ApiErrorBody } from "./types";

/** Thrown for any non-2xx response or network failure. */
export class ApiError extends Error {
  /** HTTP status, or 0 when the request never reached the server. */
  readonly status: number;
  /** Build/deploy logs the backend attaches to some errors. */
  readonly logs: string[];
  readonly body: ApiErrorBody | undefined;

  constructor(message: string, status: number, body?: ApiErrorBody) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.logs = body?.logs ?? [];
  }
}

type ResponseType = "json" | "text" | "none";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Sent as a JSON body. */
  json?: unknown;
  /** Sent as a text/plain body. */
  text?: string;
  /** How to read a successful response (default "json"). */
  responseType?: ResponseType;
  signal?: AbortSignal;
}

async function readErrorBody(res: Response): Promise<ApiErrorBody | undefined> {
  try {
    const body: unknown = await res.json();
    return body && typeof body === "object" ? (body as ApiErrorBody) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Calls the backend and returns the parsed body.
 * Throws ApiError with the backend's `error` message when the call fails.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", json, text, responseType = "json", signal } = options;

  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (text !== undefined) {
    headers["Content-Type"] = "text/plain";
    body = text;
  }

  let res: Response;
  try {
    res = await fetch(apiUrl(path), { method, headers, body, signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(`Cannot reach the backend (${method} ${path})`, 0);
  }

  if (!res.ok) {
    const errorBody = await readErrorBody(res);
    const message = errorBody?.error ?? `${method} ${path} failed with HTTP ${res.status}`;
    throw new ApiError(message, res.status, errorBody);
  }

  if (responseType === "none" || res.status === 204) return undefined as T;
  if (responseType === "text") return (await res.text()) as T;
  return (await res.json()) as T;
}
