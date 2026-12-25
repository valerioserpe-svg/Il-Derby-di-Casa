export type ApiFootballFixture = {
  fixture?: { id?: number; date?: string; timestamp?: number; status?: { short?: string; long?: string; elapsed?: number | null }; venue?: { name?: string | null } };
  league?: { id?: number; name?: string; season?: number; round?: string };
  teams?: { home?: { id?: number; name?: string; logo?: string | null }; away?: { id?: number; name?: string; logo?: string | null } };
  goals?: { home?: number | null; away?: number | null };
  score?: { halftime?: { home?: number | null; away?: number | null }; fulltime?: { home?: number | null; away?: number | null } };
};

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function normalizeFixture(input: ApiFootballFixture) {
  const fixture = input?.fixture;
  const home = input?.teams?.home;
  const away = input?.teams?.away;
  if (!fixture || !Number.isInteger(fixture.id) || !home?.name || !away?.name) return null;
  return {
    id: fixture.id,
    date: fixture.date ?? null,
    timestamp: fixture.timestamp ?? null,
    status: {
      short: fixture.status?.short ?? "TBD",
      long: fixture.status?.long ?? "Da definire",
      elapsed: fixture.status?.elapsed ?? null,
    },
    venue: fixture.venue?.name ?? null,
    league: {
      id: input.league?.id ?? null,
      name: input.league?.name ?? "Serie A",
      season: input.league?.season ?? null,
      round: input.league?.round ?? null,
    },
    home: { id: home.id ?? null, name: home.name, logo: home.logo ?? null },
    away: { id: away.id ?? null, name: away.name, logo: away.logo ?? null },
    goals: {
      home: Number.isInteger(input.goals?.home) ? input.goals!.home : null,
      away: Number.isInteger(input.goals?.away) ? input.goals!.away : null,
    },
    halftime: {
      home: Number.isInteger(input.score?.halftime?.home) ? input.score!.halftime!.home : null,
      away: Number.isInteger(input.score?.halftime?.away) ? input.score!.halftime!.away : null,
    },
    fulltime: {
      home: Number.isInteger(input.score?.fulltime?.home) ? input.score!.fulltime!.home : null,
      away: Number.isInteger(input.score?.fulltime?.away) ? input.score!.fulltime!.away : null,
    },
  };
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

export function hasApiFootballErrors(errors: unknown): boolean {
  if (errors === null || errors === undefined || errors === "") return false;
  if (typeof errors === "object") return Object.keys(errors as Record<string, unknown>).length > 0;
  return Boolean(errors);
}

/** Reject malformed HTTP-200 bodies instead of caching an empty fixture list. */
export function isApiFootballPayload(value: unknown): value is { response: unknown[]; errors?: unknown } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const body = value as Record<string, unknown>;
  return Array.isArray(body.response) && !hasApiFootballErrors(body.errors);
}

export function isValidRound(value: unknown): value is string {
  return typeof value === "string" && /^Regular Season - (?:[1-9]|[12][0-9]|3[0-8])$/.test(value);
}
