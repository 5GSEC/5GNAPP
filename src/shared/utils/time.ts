/**
 * Timestamp helpers. The backend sends epoch timestamps as strings or numbers,
 * in seconds (10 digits) or milliseconds (13 digits).
 */

/** Returns a Date, or null when the value is missing or not numeric. */
export function parseTimestamp(raw: string | number | null | undefined): Date | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  if (Number.isNaN(n)) return null;
  // Values below 1e12 are treated as seconds, otherwise milliseconds.
  return n < 1e12 ? new Date(n * 1000) : new Date(n);
}

/** Locale date and time, or `fallback` when the value can't be parsed. */
export function formatTimestamp(raw: string | number | null | undefined, fallback = "N/A"): string {
  return parseTimestamp(raw)?.toLocaleString() ?? fallback;
}
