export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isCacheFresh(
  cached: { expires_at?: string | null } | null | undefined,
  now = Date.now(),
): boolean {
  const expiresAt = typeof cached?.expires_at === "string" ? Date.parse(cached.expires_at) : NaN;
  return Number.isFinite(expiresAt) && expiresAt > now;
}

export function isValidDateRange(from: unknown, to: unknown): boolean {
  if (!isIsoDate(from) || !isIsoDate(to)) return false;
  const start = Date.parse(from + "T00:00:00.000Z");
  const end = Date.parse(to + "T00:00:00.000Z");
  const days = (end - start) / 86400000;
  return days >= 0 && days <= 6;
}


export function staleFallback(
  cached: { payload?: unknown; fetched_at?: string } | null | undefined,
  reason: string,
) {
  if (!cached || cached.payload === null || cached.payload === undefined) return null;
  return {
    data: cached.payload,
    cache: { hit: true, stale: true, fetched_at: cached.fetched_at ?? null },
    provider_error: reason,
  };
}

export function isValidRound(value: unknown): value is string {
  return typeof value === "string" && /^Regular Season - (?:[1-9]|[12][0-9]|3[0-8])$/.test(value);
}
