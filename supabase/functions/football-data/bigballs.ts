export type BigBallsMatch = {
  id?: string;
  sport?: string;
  league?: string;
  home?: { name?: string; short_name?: string; logo_url?: string | null };
  away?: { name?: string; short_name?: string; logo_url?: string | null };
  kickoff_utc?: string;
  status?: string;
  score?: { home?: number | null; away?: number | null } | null;
  scores?: { value?: { home?: number | null; away?: number | null } } | null;
  round?: string | null;
};

export type NormalizedFixture = {
  id: number;
  date: string;
  timestamp: number;
  status: { short: string; long: string; elapsed: number | null };
  venue: string | null;
  league: { id: null; name: string; season: number; round: string | null };
  home: { id: null; name: string; logo: string | null };
  away: { id: null; name: string; logo: string | null };
  goals: { home: number | null; away: number | null };
  halftime: { home: null; away: null };
  fulltime: { home: number | null; away: number | null };
};

function stableNumericId(sourceId: string): number {
  // The existing Derby client expects a positive integer match ID. Keep the
  // provider UUID separately in the source field; this hash is only a UI key.
  let hash = 0x811c9dc5;
  for (let i = 0; i < sourceId.length; i++) {
    hash ^= sourceId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % 2_000_000_000 + 1;
}

function statusCode(value: unknown): { short: string; long: string } {
  const raw = typeof value === "string" ? value.trim() : "";
  const key = raw.toLowerCase().replace(/[ -]+/g, "_");
  const known: Record<string, string> = {
    scheduled: "NS", not_started: "NS", upcoming: "NS", fixture: "NS",
    live: "1H", in_progress: "1H", inplay: "1H", "in_play": "1H",
    halftime: "HT", half_time: "HT", finished: "FT", final: "FT", completed: "FT",
    after_extra_time: "AET", penalties: "PEN", postponed: "PST",
    suspended: "SUSP", interrupted: "INT", cancelled: "CANC", canceled: "CANC",
    abandoned: "ABD",
  };
  const short = known[key] || "TBD";
  const labels: Record<string, string> = {
    NS: "In programma", "1H": "In corso", HT: "Intervallo", FT: "Terminata",
    AET: "Terminata d.t.s.", PEN: "Terminata ai rigori", PST: "Rinviata",
    SUSP: "Sospesa", INT: "Interrotta", CANC: "Annullata", ABD: "Abbandonata",
    TBD: raw || "Stato non disponibile",
  };
  return { short, long: labels[short] };
}

function validScore(value: unknown): number | null {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

export function isBigBallsMatchesPayload(value: unknown): value is { data: unknown[]; error?: unknown } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const body = value as Record<string, unknown>;
  return Array.isArray(body.data) && (body.error === null || body.error === undefined);
}

export function normalizeBigBallsMatch(input: BigBallsMatch, season = 2026): NormalizedFixture | null {
  if (!input || typeof input !== "object" || typeof input.id !== "string" || !input.id.trim()) return null;
  const date = input.kickoff_utc;
  const kickoff = typeof date === "string" ? Date.parse(date) : NaN;
  const homeName = input.home?.name?.trim();
  const awayName = input.away?.name?.trim();
  if (!Number.isFinite(kickoff) || !homeName || !awayName) return null;

  const scoreHome = validScore(input.score?.home ?? input.scores?.value?.home);
  const scoreAway = validScore(input.score?.away ?? input.scores?.value?.away);
  const status = statusCode(input.status);
  const round = typeof input.round === "string" && input.round.trim() ? input.round.trim() : null;

  return {
    id: stableNumericId(input.id),
    date: new Date(kickoff).toISOString(),
    timestamp: Math.floor(kickoff / 1000),
    status: { ...status, elapsed: null },
    venue: null,
    league: { id: null, name: input.league || "Serie A", season, round },
    home: { id: null, name: homeName, logo: input.home?.logo_url ?? null },
    away: { id: null, name: awayName, logo: input.away?.logo_url ?? null },
    goals: { home: scoreHome, away: scoreAway },
    halftime: { home: null, away: null },
    fulltime: { home: scoreHome, away: scoreAway },
  };
}

export function normalizeBigBallsMatches(payload: unknown, season = 2026): NormalizedFixture[] | null {
  if (!isBigBallsMatchesPayload(payload)) return null;
  const source = payload.data as BigBallsMatch[];
  const fixtures = source.map(match => normalizeBigBallsMatch(match, season)).filter(
    (match): match is NormalizedFixture => match !== null,
  );
  // A non-empty malformed response must never be cached as a healthy empty round.
  if (source.length > 0 && fixtures.length === 0) return null;
  const ids = new Set<number>();
  for (const fixture of fixtures) {
    if (ids.has(fixture.id)) return null;
    ids.add(fixture.id);
  }
  return fixtures;
}
