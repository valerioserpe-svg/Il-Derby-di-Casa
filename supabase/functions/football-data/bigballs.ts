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

export function selectBigBallsRound(fixtures: NormalizedFixture[], round: string): NormalizedFixture[] {
  return fixtures.filter(fixture => fixture.league.round === round);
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

export type BigBallsListPageDiagnostics = {
  page: number;
  row_count: number;
  round_present_count: number;
  round_string_count: number;
  round_other_type_count: number;
  bbs_version: string | null;
  meta_source: string | null;
  meta_cached: boolean | null;
};

export async function fetchBigBallsSeason(
  apiKey: string,
  fetcher: typeof fetch = fetch,
  maxPages = 5,
  season = 2026,
  onPageDiagnostics?: (diagnostics: BigBallsListPageDiagnostics) => void,
): Promise<BigBallsMatch[]> {
  const matches: BigBallsMatch[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = new URL("https://api.bigballsdata.com/v1/matches");
    url.searchParams.set("sport", "football");
    url.searchParams.set("league", "seriea");
    // Big Balls defines season as the competition's start year (2026 = 2026-27).
    url.searchParams.set("season", String(season));
    url.searchParams.set("limit", "200");
    url.searchParams.set("page", String(page));
    const response = await fetcher(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Bbs-Version": "2026-11-09",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Big Balls HTTP ${response.status}`);
    const payload = await response.json();
    if (!isBigBallsMatchesPayload(payload)) throw new Error("Big Balls payload non valido");
    const pageRows = payload.data as BigBallsMatch[];
    if (onPageDiagnostics) {
      let roundPresent = 0;
      let roundStrings = 0;
      let roundOtherTypes = 0;
      for (const row of pageRows) {
        if (row.round !== undefined && row.round !== null) {
          roundPresent++;
          if (typeof row.round === "string") roundStrings++;
          else roundOtherTypes++;
        }
      }
      const meta = payload as Record<string, unknown>;
      const responseMeta = meta.meta && typeof meta.meta === "object"
        ? meta.meta as Record<string, unknown> : {};
      onPageDiagnostics({
        page,
        row_count: pageRows.length,
        round_present_count: roundPresent,
        round_string_count: roundStrings,
        round_other_type_count: roundOtherTypes,
        bbs_version: response.headers.get("Bbs-Version"),
        meta_source: typeof responseMeta.source === "string" ? responseMeta.source : null,
        meta_cached: typeof responseMeta.cached === "boolean" ? responseMeta.cached : null,
      });
    }
    matches.push(...pageRows);
    if (pageRows.length < 200) return matches;
  }
  throw new Error("Paginazione Big Balls oltre il limite di sicurezza");
}

export type BigBallsRoundLookupResult = {
  rounds: Record<string, string | null>;
  attempted: string[];
  failed: string[];
  requestsMade: number;
};

export async function fetchBigBallsMatchRounds(
  apiKey: string,
  matchIds: string[],
  fetcher: typeof fetch = fetch,
  maxMatches = 60,
): Promise<BigBallsRoundLookupResult> {
  const ids = [...new Set(matchIds.filter(id => typeof id === "string" && id.trim()))].slice(0, maxMatches);
  const rounds: Record<string, string | null> = {};
  const attempted: string[] = [];
  const failed: string[] = [];
  let requestsMade = 0;
  // 20 concurrent requests keep two 50-match batches below the Free Edge 150s runtime ceiling.
  const concurrency = 20;
  for (let offset = 0; offset < ids.length; offset += concurrency) {
    const batch = ids.slice(offset, offset + concurrency);
    const results = await Promise.all(batch.map(async id => {
      try {
        requestsMade++;
        const url = new URL("https://api.bigballsdata.com/v1/matches/" + encodeURIComponent(id));
        const response = await fetcher(url, {
          method: "GET",
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) return { id, ok: false as const };
        const payload = await response.json();
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { id, ok: false as const };
        const body = payload as Record<string, unknown>;
        if (body.error !== null && body.error !== undefined) return { id, ok: false as const };
        const data = body.data;
        if (!data || typeof data !== "object" || Array.isArray(data)) return { id, ok: false as const };
        const detail = data as Record<string, unknown>;
        if (detail.id !== id) return { id, ok: false as const };
        const round = detail.round;
        if (typeof round !== "string" || !/^Regular Season - (?:[1-9]|[12][0-9]|3[0-8])$/.test(round.trim())) {
          return { id, ok: false as const };
        }
        return { id, ok: true as const, round: round.trim() };
      } catch {
        return { id, ok: false as const };
      }
    }));
    for (const result of results) {
      if (result.ok) {
        attempted.push(result.id);
        rounds[result.id] = result.round;
      } else {
        failed.push(result.id);
      }
    }
  }
  return { rounds, attempted, failed, requestsMade };
}

export type BigBallsRoundLookupResult = {
  rounds: Record<string, string>;
  attempted: string[];
  failed: string[];
  requestsMade: number;
  httpStatusCounts: Record<string, number>;
  failureCounts: Record<string, number>;
};

export async function fetchBigBallsMatchRounds(
  apiKey: string,
  matchIds: string[],
  fetcher: typeof fetch = fetch,
  maxMatches = 10,
): Promise<BigBallsRoundLookupResult> {
  const ids = [...new Set(matchIds.filter(id => typeof id === "string" && id.trim()))].slice(0, maxMatches);
  const rounds: Record<string, string> = {};
  const attempted: string[] = [];
  const failed: string[] = [];
  const httpStatusCounts: Record<string, number> = {};
  const failureCounts: Record<string, number> = {};
  let requestsMade = 0;
  const count = (target: Record<string, number>, key: string) => {
    target[key] = (target[key] || 0) + 1;
  };
  // Conservative fan-out: avoid the 20-way burst used by the earlier worker.
  const concurrency = 2;
  for (let offset = 0; offset < ids.length; offset += concurrency) {
    const batch = ids.slice(offset, offset + concurrency);
    const results = await Promise.all(batch.map(async id => {
      requestsMade++;
      try {
        const url = new URL("https://api.bigballsdata.com/v1/matches/" + encodeURIComponent(id));
        const response = await fetcher(url, {
          method: "GET",
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(10000),
        });
        count(httpStatusCounts, String(response.status));
        if (!response.ok) return { id, ok: false as const, failure: `http_${response.status}` };
        let payload: unknown;
        try { payload = await response.json(); } catch { return { id, ok: false as const, failure: "invalid_json" }; }
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
          return { id, ok: false as const, failure: "invalid_envelope" };
        }
        const body = payload as Record<string, unknown>;
        if (body.error !== null && body.error !== undefined) return { id, ok: false as const, failure: "provider_error_envelope" };
        const data = body.data;
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          return { id, ok: false as const, failure: "missing_detail" };
        }
        const detail = data as Record<string, unknown>;
        if (detail.id !== id) return { id, ok: false as const, failure: "detail_id_mismatch" };
        const round = detail.round;
        if (typeof round !== "string" || !/^Regular Season - (?:[1-9]|[12][0-9]|3[0-8])$/.test(round.trim())) {
          return { id, ok: false as const, failure: "canonical_round_missing" };
        }
        return { id, ok: true as const, round: round.trim() };
      } catch (error) {
        const failure = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "fetch_error";
        return { id, ok: false as const, failure };
      }
    }));
    for (const result of results) {
      if (result.ok) {
        attempted.push(result.id);
        rounds[result.id] = result.round;
      } else {
        failed.push(result.id);
        count(failureCounts, result.failure);
      }
    }
  }
  return { rounds, attempted, failed, requestsMade, httpStatusCounts, failureCounts };
}

export function isCompleteSerieARound(fixtures: NormalizedFixture[]): boolean {
  return fixtures.length === 10 && new Set(fixtures.map(fixture => fixture.source_id)).size === 10
    && new Set(fixtures.map(fixture => fixture.id)).size === 10;
}


export type BigBallsRoundIndexCheckpoint = {
  rounds: Record<string, string | null>;
  retryAfterById: Record<string, string>;
  detailCallsDay: string;
  detailCallsToday: number;
  leaseOwner: string | null;
  leaseUntilMs: number;
};

export type BigBallsRoundIndexWorkerResult = {
  status: "complete" | "partial" | "retry_wait" | "daily_budget";
  indexedCount: number;
  totalCount: number;
  pendingCount: number;
  detailCallsToday: number;
  requestsMade: number;
  batches: number;
  retryAfterSeconds: number;
};

export async function runBigBallsRoundIndexWorker(options: {
  apiKey: string;
  matchIds: string[];
  rounds: Record<string, string | null>;
  retryAfterById: Record<string, string>;
  detailCallsDay: string;
  detailCallsToday: number;
  dailyDetailBudget: number;
  leaseOwner: string;
  fetcher?: typeof fetch;
  now?: () => number;
  sleep?: (milliseconds: number) => Promise<void>;
  persist: (checkpoint: BigBallsRoundIndexCheckpoint) => Promise<void>;
  batchSize?: number;
  maxBatches?: number;
  minimumIntervalMs?: number;
}): Promise<BigBallsRoundIndexWorkerResult> {
  const {
    apiKey, matchIds, fetcher = fetch, persist,
    batchSize = 50, maxBatches = 2, minimumIntervalMs = 61_000,
  } = options;
  const now = options.now || Date.now;
  const sleep = options.sleep || ((milliseconds: number) =>
    new Promise<void>(resolve => setTimeout(resolve, milliseconds)));
  const rounds = { ...options.rounds };
  const retryAfterById = { ...options.retryAfterById };
  let detailCallsToday = Math.max(0, options.detailCallsToday);
  let requestsMade = 0;
  let batches = 0;

  const pendingIds = () => matchIds.filter(id =>
    typeof rounds[id] !== "string" || !rounds[id]?.trim()
  );
  const retryableIds = (ids: string[]) => ids.filter(id => {
    const retryAt = Date.parse(retryAfterById[id] || "");
    return !Number.isFinite(retryAt) || retryAt <= now();
  });
  const checkpoint = async (leaseOwner: string | null, leaseUntilMs: number) => {
    await persist({
      rounds: { ...rounds },
      retryAfterById: { ...retryAfterById },
      detailCallsDay: options.detailCallsDay,
      detailCallsToday,
      leaseOwner,
      leaseUntilMs,
    });
  };

  let retryAfterSeconds = 0;
  try {
    while (batches < maxBatches) {
      const pending = pendingIds();
      if (!pending.length) break;
      const available = retryableIds(pending);
      if (!available.length) {
        const retryTimes = pending.map(id => Date.parse(retryAfterById[id] || ""))
          .filter(value => Number.isFinite(value) && value > now());
        retryAfterSeconds = retryTimes.length
          ? Math.max(1, Math.ceil((Math.min(...retryTimes) - now()) / 1000))
          : 60;
        break;
      }
      const remainingBudget = Math.max(0, options.dailyDetailBudget - detailCallsToday);
      if (!remainingBudget) {
        retryAfterSeconds = 60;
        break;
      }
      const batch = available.slice(0, Math.min(batchSize, remainingBudget));
      if (!batch.length) break;
      const lookup = await fetchBigBallsMatchRounds(apiKey, batch, fetcher, batch.length);
      const batchFinishedAt = now();
      requestsMade += lookup.requestsMade;
      detailCallsToday += lookup.requestsMade;
      for (const [id, round] of Object.entries(lookup.rounds)) {
        rounds[id] = round;
        delete retryAfterById[id];
      }
      const retryAt = new Date(now() + 5 * 60 * 1000).toISOString();
      for (const id of lookup.failed) retryAfterById[id] = retryAt;
      batches++;
      await checkpoint(options.leaseOwner, now() + 150_000);

      const pendingAfterBatch = pendingIds();
      if (!pendingAfterBatch.length) break;
      if (detailCallsToday >= options.dailyDetailBudget || batches >= maxBatches) break;
      if (!retryableIds(pendingAfterBatch).length) break;
      const remaining = minimumIntervalMs - (now() - batchFinishedAt);
      if (remaining > 0) await sleep(remaining);
    }
  } finally {
    await checkpoint(null, 0);
  }

  const pending = pendingIds();
  const available = retryableIds(pending);
  const retryTimes = pending.map(id => Date.parse(retryAfterById[id] || ""))
    .filter(value => Number.isFinite(value) && value > now());
  if (!pending.length) retryAfterSeconds = 0;
  else if (detailCallsToday >= options.dailyDetailBudget) retryAfterSeconds = 60;
  else if (!available.length && retryTimes.length) {
    retryAfterSeconds = Math.max(1, Math.ceil((Math.min(...retryTimes) - now()) / 1000));
  } else if (available.length) retryAfterSeconds = 60;

  return {
    status: !pending.length ? "complete"
      : detailCallsToday >= options.dailyDetailBudget ? "daily_budget"
      : !available.length ? "retry_wait" : "partial",
    indexedCount: matchIds.length - pending.length,
    totalCount: matchIds.length,
    pendingCount: pending.length,
    detailCallsToday,
    requestsMade,
    batches,
    retryAfterSeconds,
  };
}
