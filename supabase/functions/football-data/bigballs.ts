export type BigBallsMatch = {
  id?: string;
  sport?: string;
  league?: string;
  home?: { name?: string; logo_url?: string | null };
  away?: { name?: string; logo_url?: string | null };
  kickoff_utc?: string;
  status?: string;
  score?: { home?: number | null; away?: number | null } | null;
  round?: string | null;
};

export type NormalizedFixture = {
  id: number;
  source_id: string;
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

export function stableNumericId(sourceId: string): number {
  // 52-bit FNV-1a keeps the legacy integer client contract while retaining UUID separately.
  let hash = 0xcbf29ce484222325n;
  for (let i = 0; i < sourceId.length; i++) {
    hash ^= BigInt(sourceId.charCodeAt(i));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return Number(hash & ((1n << 52n) - 1n)) + 1;
}

function statusCode(value: unknown): { short: string; long: string } {
  const raw = typeof value === "string" ? value.trim() : "";
  const key = raw.toLowerCase().replace(/[ -]+/g, "_");
  const known: Record<string, string> = {
    scheduled: "NS", not_started: "NS", upcoming: "NS", fixture: "NS",
    live: "1H", in_progress: "1H", inplay: "1H", in_play: "1H",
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
  const kickoff = typeof input.kickoff_utc === "string" ? Date.parse(input.kickoff_utc) : NaN;
  const homeName = input.home?.name?.trim();
  const awayName = input.away?.name?.trim();
  if (!Number.isFinite(kickoff) || !homeName || !awayName) return null;
  const scoreHome = validScore(input.score?.home);
  const scoreAway = validScore(input.score?.away);
  const round = typeof input.round === "string" && input.round.trim() ? input.round.trim() : null;
  return {
    id: stableNumericId(input.id),
    source_id: input.id,
    date: new Date(kickoff).toISOString(),
    timestamp: Math.floor(kickoff / 1000),
    status: { ...statusCode(input.status), elapsed: null },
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
  if (source.length > 0 && fixtures.length !== source.length) return null;
  const ids = new Set<number>();
  const sourceIds = new Set<string>();
  for (const fixture of fixtures) {
    if (ids.has(fixture.id) || sourceIds.has(fixture.source_id)) return null;
    ids.add(fixture.id);
    sourceIds.add(fixture.source_id);
  }
  return fixtures;
}

export function bigBallsRoundNumber(value: unknown): number | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim();
  if (/^\\d{1,2}$/.test(raw)) {
    const number = Number(raw);
    return number >= 1 && number <= 38 ? number : null;
  }
  const patterns = [
    /(?:regular\\s*season|match\\s*day|matchday|giornata|round|serie\\s*a)\\s*[-:#]?\\s*(\\d{1,2})\\b/i,
    /\\b(\\d{1,2})(?:st|nd|rd|th)\\s*(?:match\\s*day|matchday|round)\\b/i,
  ];
  for (const pattern of patterns) {
    const match = raw.match(pattern);
    if (match) {
      const number = Number(match[1]);
      if (number >= 1 && number <= 38) return number;
    }
  }
  return null;
}

export function selectBigBallsRound(fixtures: NormalizedFixture[], round: string): NormalizedFixture[] {
  const requested = bigBallsRoundNumber(round);
  if (requested === null) return [];
  return fixtures.filter(fixture => bigBallsRoundNumber(fixture.league.round) === requested);
}

function romeDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(isoDate));
}

export function selectBigBallsDateRange(fixtures: NormalizedFixture[], from: string, to: string): NormalizedFixture[] {
  return fixtures.filter(fixture => {
    const localDate = romeDate(fixture.date);
    return localDate >= from && localDate <= to;
  });
}

export async function fetchBigBallsSeason(
  apiKey: string,
  fetcher: typeof fetch = fetch,
  maxPages = 5,
  season = 2026,
): Promise<BigBallsMatch[]> {
  const matches: BigBallsMatch[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = new URL("https://api.bigballsdata.com/v1/matches");
    url.searchParams.set("sport", "football");
    url.searchParams.set("league", "serie-a");
    // Big Balls defines season as the competition's start year (2026 = 2026-27).
    url.searchParams.set("season", String(season));
    url.searchParams.set("limit", "200");
    url.searchParams.set("offset", String((page - 1) * 200));
    const response = await fetcher(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Big Balls HTTP ${response.status}`);
    const payload = await response.json();
    if (!isBigBallsMatchesPayload(payload)) throw new Error("Big Balls payload non valido");
    const pageRows = payload.data as BigBallsMatch[];
    matches.push(...pageRows);
    if (pageRows.length < 200) return matches;
  }
  throw new Error("Paginazione Big Balls oltre il limite di sicurezza");
}

export function isCompleteSerieARound(fixtures: NormalizedFixture[]): boolean {
  return fixtures.length === 10 && new Set(fixtures.map(fixture => fixture.source_id)).size === 10
    && new Set(fixtures.map(fixture => fixture.id)).size === 10;
}
