import { createClient } from "npm:@supabase/supabase-js@2";
import { isCacheFresh, isValidDateRange, isValidRound, staleFallback } from "./logic.ts";
import {
  fetchBigBallsSeason,
  fetchBigBallsMatchRounds,
  normalizeBigBallsMatches,
  isCompleteSerieARound,
  selectBigBallsDateRange,
  selectBigBallsRound,
} from "./bigballs.ts";
import { validSession } from "./test_helpers.ts";

import { approvedTest, type Approval, cacheRows, previewData, provenance } from "./calendar_gate.ts";

const ALLOWED_ORIGINS = new Set([
  "https://valerioserpe-svg.github.io",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://valerioserpe-svg.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (data: unknown, status = 200, origin: string | null = null, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json", ...extra } });

function safeErrorClass(error: unknown): string {
  if (error instanceof Error) {
    const name = error.name.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40);
    return name || "Error";
  }
  return typeof error;
}

function safeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "non_error_throwable";
  const message = error.message;
  if (/Big Balls HTTP 429/.test(message)) return "provider_http_429";
  if (/Big Balls HTTP 401/.test(message)) return "provider_http_401";
  if (/Big Balls HTTP 403/.test(message)) return "provider_http_403";
  if (/Big Balls HTTP 5\d\d/.test(message)) return "provider_http_5xx";
  if (/Big Balls payload non valido/.test(message)) return "provider_payload_invalid";
  if (/Paginazione Big Balls/.test(message)) return "provider_pagination_limit";
  if (/JSON/.test(message)) return "provider_json_invalid";
  return "unclassified";
}

export function handler(
  env: Pick<typeof Deno.env, "get">,
  transport: typeof fetch,
  approval?: Approval,
  readProviderKey = () => env.get("BBS_API_KEY"),
) {
 return async (req: Request) => {
  const origin = req.headers.get("Origin");
  const respond = (data: unknown, status = 200, extra: Record<string, string> = {}) => reply(data, status, origin, extra);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return respond({ error: "Metodo non consentito" }, 405);

  try {
    const secret = env.get("DERBY_SESSION_SECRET");
    const apiKey = readProviderKey();
    const url = env.get("SUPABASE_URL");
    let service = "";
    try {
      const keys = JSON.parse(env.get("SUPABASE_SECRET_KEYS") || "{}");
      service = typeof keys.default === "string" ? keys.default : "";
    } catch { /* use legacy key fallback below */ }
    service = service || env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!secret || !apiKey || !url || !service) {
      return respond({ error: "Servizio calcio non configurato. Verifica i secrets server." }, 503);
    }

    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!await validSession(token, secret)) return respond({ error: "Sessione non valida o scaduta" }, 401);

    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return respond({ error: "Corpo JSON non valido." }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return respond({ error: "Corpo JSON non valido." }, 400);
    }

    const round = body.round;
    const byRound = isValidRound(round);
    const fromInput = body.from ?? body.date;
    const toInput = body.to ?? body.date;
    const byDate = isValidDateRange(fromInput, toInput);
    if (body.action !== "fixtures" || (!byRound && !byDate)) {
      return respond({ error: "Richiesta non valida: usa un turno Regular Season - N oppure una data/intervallo YYYY-MM-DD di massimo sette giorni." }, 400);
    }

    const from = byDate ? fromInput as string : null;
    const to = byDate ? toInput as string : null;
    const season = Number(env.get("BBS_SERIE_A_SEASON") || "2026");
    if (!Number.isInteger(season) || season < 2000 || season > 2100) {
      return respond({ error: "Configurazione stagione non valida." }, 500);
    }

    const preview = env.get("DERBY_CALENDAR_TEST") === "1";
    if (preview && (!approval || !approval.revision || approval.pins.size !== 10 || url !== approval.url ||
        season !== 2026 || round !== "Regular Season - 17" || byDate)) {
      return respond({ error: "Anteprima TEST non autorizzata" }, 403);
    }
    const db = createClient(url, service, { auth: { persistSession: false }, global: { fetch: transport } });
    const startedAt = Date.now();
    const cacheKey = preview ? `preview:lega:v2:2026:17:${approval!.revision}` : byRound
      ? `fixtures:serie-a:bigballs:${season}:round:${round}:Europe-Rome`
      : `fixtures:serie-a:bigballs:${season}:${from}:${to}:Europe-Rome`;
    const roundIndexKey = `round-index:serie-a:bigballs:${season}`;
    const readCache = () => db
      .from("football_api_cache")
      .select("payload,fetched_at,expires_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();
    const { data: stored, error: cacheReadError } = await readCache();
    if (cacheReadError) {
      console.error("football-data stage failed", { stage: "cache_read", error_class: safeErrorClass(cacheReadError) });
      throw cacheReadError;
    }

    let cached = stored;
    if (preview && stored) {
      try {
        cached = { ...stored, payload: previewData(stored.payload, approval!.pins) };
      } catch {
        cached = null;
      }
    }
    const now = Date.now();
    const cacheFresh = cached !== null && isCacheFresh(cached, now);
    if (cacheFresh && cached) {
      return respond({ data: cached.payload, cache: { hit: true, stale: false, fetched_at: cached.fetched_at } });
    }

    let roundIndexCache: { payload?: unknown; fetched_at?: string; expires_at?: string } | null = null;
    let savedIndex: Record<string, unknown> = {};
    let indexFresh = false;
    if (byRound && !preview) {
      const { data, error } = await db.from("football_api_cache")
        .select("payload,fetched_at,expires_at")
        .eq("cache_key", roundIndexKey)
        .maybeSingle();
      if (error) {
        console.error("football-data stage failed", { stage: "round_index_read", error_class: safeErrorClass(error) });
        throw error;
      }
      roundIndexCache = data;
      indexFresh = Boolean(roundIndexCache?.expires_at && Date.parse(roundIndexCache.expires_at) > Date.now());
      savedIndex = indexFresh && roundIndexCache?.payload && typeof roundIndexCache.payload === "object"
        ? roundIndexCache.payload as Record<string, unknown> : {};
      const activeLeaseUntil = Number(savedIndex.lease_until_ms) || 0;
      const activeLeaseOwner = typeof savedIndex.lease_owner === "string" ? savedIndex.lease_owner : "";
      if (activeLeaseOwner && activeLeaseUntil > Date.now()) {
        const retryAfter = Math.max(5, Math.ceil((activeLeaseUntil - Date.now()) / 1000));
        return respond({
          error: "L'indicizzazione ufficiale delle giornate è già in esecuzione.",
          diagnostic_code: "round_index_worker_busy",
          retry_after_seconds: retryAfter,
        }, 503, { "Retry-After": String(retryAfter) });
      }
    }

    // One logical refresh fetches up to five pages of 200 rows each.
    // Pagination stops early when the provider returns a page shorter than 200 rows.
    // The shared limiter caps refreshes at one per minute and 80 per day; the
    // worst-case provider-call ceiling is therefore 400 calls per refresh day.
    // Keep this internal ceiling below any provider plan limit configured for the key.
    const { data: quota, error: quotaError } = await db.rpc("claim_football_api_request", {
      p_min_interval_seconds: 60,
      p_daily_limit: 80,
    });
    if (quotaError) {
      console.error("football-data stage failed", { stage: "quota_claim", error_class: safeErrorClass(quotaError) });
      const stale = staleFallback(cached, "quota_unavailable");
      if (stale) return respond({ ...stale, refresh: { blocked: "quota_unavailable" } });
      throw quotaError;
    }
    if (preview && (typeof quota?.allowed !== "boolean" ||
      (quota.allowed && (!Number.isInteger(quota.request_count) || quota.request_count < 1 ||
        quota.request_count > 80 || quota.remaining !== 80 - quota.request_count)))) {
      const stale = staleFallback(cached, "quota_unverified");
      return stale ? respond(stale) : respond({ error: "Quota non verificata" }, 503);
    }
    if (!quota?.allowed) {
      if (cached?.payload) {
        const stale = staleFallback(cached, quota.reason || "quota_blocked");
        return respond({ ...stale, refresh: { blocked: quota.reason, retry_after_seconds: quota.retry_after_seconds } });
      }
      return respond({
        error: quota.reason === "daily_limit" ? "Limite giornaliero interno raggiunto." : "Aggiornamento già eseguito da poco.",
        retry_after_seconds: quota.retry_after_seconds,
        request_count: quota.request_count,
      }, 429, { "Retry-After": String(quota.retry_after_seconds || 60) });
    }

    if (preview) {
      // A claim serializes admissions, not the provider fetch. Never reuse a
      // snapshot that changed while waiting for the shared quota.
      const latest = await readCache();
      if (latest.error || latest.data?.fetched_at !== stored?.fetched_at) {
        return respond({ error: "Cache cambiata o non verificabile" }, 503);
      }
    }
    const pages: { meta_source: string | null; meta_cached: boolean | null }[] = [];
    let sourceMatches;
    try {
      sourceMatches = await fetchBigBallsSeason(apiKey, transport, preview ? 2 : 5, season, diagnostics => {
        if (preview) pages.push(diagnostics);
        console.info("football-data Big Balls list contract", {
          stage: "provider_list_contract",
          ...diagnostics,
        });
      });
    } catch (error) {
      const errorClass = safeErrorClass(error);
      const errorCode = safeErrorMessage(error);
      console.warn("football-data stage failed", {
        stage: "provider_fetch",
        error_class: errorClass,
        error_code: errorCode,
        elapsed_ms: Date.now() - startedAt,
      });
      const message = error instanceof Error ? error.message : "Big Balls non disponibile";
      const stale = staleFallback(cached, message.includes("429") ? "provider_rate_limited" : "provider_unavailable");
      if (stale) return respond(stale);
      const status = message.includes("429") ? 429 : message.includes("401") || message.includes("403") ? 503 : 502;
      console.warn("football-data Big Balls request failed", status);
      return respond({
        error: status === 503 ? "La chiave Big Balls non è stata accettata." : status === 429 ? "Limite richieste Big Balls raggiunto." : "Big Balls non raggiungibile o risposta non valida.",
        diagnostic_code: status === 503 ? "provider_unauthorized" : status === 429 ? "provider_rate_limited" : "provider_unavailable",
      }, status, status === 429 ? { "Retry-After": "60" } : {});
    }

    if (preview) {
      let payload;
      try {
        payload = { rows: cacheRows(sourceMatches, approval!.pins), ...provenance(pages) };
      } catch {
        const stale = staleFallback(cached, "calendar_unverified");
        if (stale) return respond(stale);
        return respond({ error: "G17 non verificata", diagnostic_code: "calendar_unverified" }, 502);
      }
      if (Date.now() - startedAt >= 60000) return respond({ error: "Refresh scaduto" }, 503);
      const fetched_at = new Date().toISOString();
      const record = {
        cache_key: cacheKey, payload, fetched_at, provider_status: 200,
        expires_at: new Date(Date.now() + 60000).toISOString(),
      };
      // Cold insert relies on the primary key. Warm updates compare the
      // exact version read before the claim. Never upsert over another writer.
      const table = db.from("football_api_cache");
      const write = stored
        ? table.update(record).eq("cache_key", cacheKey).eq("fetched_at", stored.fetched_at)
        : table.insert(record);
      const { data: written, error } = await write.select("cache_key");
      if (error || written?.length !== 1) return respond({ error: "Cache non confermata" }, 503);
      return respond({
        data: previewData(payload, approval!.pins),
        cache: { hit: false, stale: false, fetched_at },
      });
    }

    const normalized = normalizeBigBallsMatches({ data: sourceMatches, error: null }, season);
    if (!normalized) {
      console.warn("football-data stage failed", {
        stage: "provider_normalize",
        error_code: "provider_payload_invalid",
        source_count: sourceMatches.length,
        elapsed_ms: Date.now() - startedAt,
      });
      const stale = staleFallback(cached, "invalid_provider_payload");
      if (stale) return respond(stale);
      return respond({ error: "Big Balls ha restituito partite non valide o identificativi duplicati.", diagnostic_code: "provider_invalid_payload" }, 502);
    }

    let enrichedFixtures = normalized;
    let savedRounds: Record<string, string | null> = {};
    if (byRound) {
      // Prefer the canonical round already published on each list record.
      // Only missing/invalid list rounds use the durable, quota-safe detail fallback.
      savedRounds = savedIndex.rounds && typeof savedIndex.rounds === "object" && !Array.isArray(savedIndex.rounds)
        ? { ...(savedIndex.rounds as Record<string, string | null>) } : {};
      const retryAfterById = savedIndex.retry_after_by_id && typeof savedIndex.retry_after_by_id === "object" && !Array.isArray(savedIndex.retry_after_by_id)
        ? { ...(savedIndex.retry_after_by_id as Record<string, string>) } : {};
      let roundsUpdatedFromList = false;
      for (const fixture of normalized) {
        const listRound = fixture.league?.round;
        if (typeof listRound === "string" && isValidRound(listRound)) {
          if (savedRounds[fixture.source_id] !== listRound) {
            savedRounds[fixture.source_id] = listRound;
            roundsUpdatedFromList = true;
          }
          delete retryAfterById[fixture.source_id];
        }
      }
      const utcDay = new Date().toISOString().slice(0, 10);
      let detailCallsToday = savedIndex.detail_calls_day === utcDay
        ? Math.max(0, Number(savedIndex.detail_calls_today) || 0) : 0;
      const dailyDetailBudget = 240;
      const missingRoundIds = normalized
        .filter(fixture => !isValidRound(savedRounds[fixture.source_id]))
        .map(fixture => fixture.source_id);
      if (roundsUpdatedFromList) {
        const fetchedAt = new Date().toISOString();
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        const { error } = await db.from("football_api_cache").upsert({
          cache_key: roundIndexKey,
          payload: {
            season,
            rounds: savedRounds,
            retry_after_by_id: retryAfterById,
            detail_calls_day: utcDay,
            detail_calls_today: detailCallsToday,
            lease_owner: null,
            lease_until_ms: 0,
          },
          fetched_at: fetchedAt,
          expires_at: expiresAt,
          provider_status: 200,
        }, { onConflict: "cache_key" });
        if (error) {
          console.error("football-data stage failed", { stage: "round_index_list_write", error_class: safeErrorClass(error) });
          throw error;
        }
      }
      if (missingRoundIds.length) {
        const retryableIds = missingRoundIds.filter(id => {
          const retryAt = Date.parse(retryAfterById[id] || "");
          return !Number.isFinite(retryAt) || retryAt <= Date.now();
        });
        if (detailCallsToday >= dailyDetailBudget) {
          const resetAt = Date.parse(utcDay + "T23:59:59.000Z") + 1000;
          const retryAfter = Math.max(60, Math.ceil((resetAt - Date.now()) / 1000));
          return respond({
            error: "Preparazione del calendario in pausa: raggiunto il limite giornaliero di arricchimento dei turni.",
            diagnostic_code: "round_index_daily_budget",
            retry_after_seconds: retryAfter,
            round_index_progress: { completed: normalized.length - missingRoundIds.length, total: normalized.length, pending: missingRoundIds.length },
          }, 429, { "Retry-After": String(retryAfter) });
        }
        if (retryableIds.length) {
          const batch = retryableIds.slice(0, Math.min(10, dailyDetailBudget - detailCallsToday));
          const lookup = await fetchBigBallsMatchRounds(apiKey, batch, transport, batch.length);
          detailCallsToday += lookup.requestsMade;
          Object.assign(savedRounds, lookup.rounds);
          const retryAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
          for (const id of lookup.failed) retryAfterById[id] = retryAt;
          for (const id of lookup.attempted) delete retryAfterById[id];

          const fetchedAt = new Date().toISOString();
          const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          const { error } = await db.from("football_api_cache").upsert({
            cache_key: roundIndexKey,
            payload: {
              season,
              rounds: savedRounds,
              retry_after_by_id: retryAfterById,
              detail_calls_day: utcDay,
              detail_calls_today: detailCallsToday,
              lease_owner: null,
              lease_until_ms: 0,
            },
            fetched_at: fetchedAt,
            expires_at: expiresAt,
            provider_status: 200,
          }, { onConflict: "cache_key" });
          if (error) {
            console.error("football-data stage failed", { stage: "round_index_detail_write", error_class: safeErrorClass(error) });
            throw error;
          }
          console.info("football-data match-detail round lookup", {
            stage: "round_index_detail_batch",
            batch_size: lookup.requestsMade,
            indexed_count: lookup.attempted.length,
            failed_count: lookup.failed.length,
            http_status_counts: lookup.httpStatusCounts,
            failure_counts: lookup.failureCounts,
            detail_calls_today: detailCallsToday,
          });
        }
        const remainingMissing = normalized.filter(fixture => !isValidRound(savedRounds[fixture.source_id]));
        if (remainingMissing.length) {
          const retryTimes = remainingMissing.map(fixture => Date.parse(retryAfterById[fixture.source_id] || ""))
            .filter(value => Number.isFinite(value) && value > Date.now());
          const retryAfter = retryTimes.length
            ? Math.max(60, Math.ceil((Math.min(...retryTimes) - Date.now()) / 1000)) : 60;
          return respond({
            error: "Sto completando l'indice ufficiale delle giornate. Il progresso viene conservato e ripreso automaticamente.",
            diagnostic_code: "round_index_building",
            retry_after_seconds: retryAfter,
            round_index_progress: {
              completed: normalized.length - remainingMissing.length,
              total: normalized.length,
              pending: remainingMissing.length,
            },
          }, 503, { "Retry-After": String(retryAfter) });
        }
      }

      const missingRoundMetadata = normalized.filter(fixture => !isValidRound(savedRounds[fixture.source_id]));
      if (missingRoundMetadata.length) {
        console.warn("football-data round metadata unavailable", {
          stage: "round_index_complete",
          missing_round_count: missingRoundMetadata.length,
          total_count: normalized.length,
        });
        return respond({
          error: "Big Balls non pubblica il turno ufficiale per alcune partite. Nessuna giornata è stata ricostruita per supposizione.",
          diagnostic_code: "round_metadata_missing",
          missing_round_count: missingRoundMetadata.length,
        }, 502);
      }
      enrichedFixtures = normalized.map(fixture => ({
        ...fixture,
        league: { ...fixture.league, round: savedRounds[fixture.source_id] as string },
      }));
    }

    const fixtures = byRound
      ? selectBigBallsRound(enrichedFixtures, round as string)
      : selectBigBallsDateRange(enrichedFixtures, from as string, to as string);

    // Serie A has ten matches per regular-season round. Never cache or publish
    // a partial round: it could hide a missing fixture from the Schedina.
    if (byRound && !isCompleteSerieARound(fixtures)) {
      const roundLabelCounts = new Map<string, number>();
      for (const fixture of normalized) {
        const label = typeof fixture.league.round === "string"
          ? fixture.league.round.replace(/[\r\n\t]/g, " ").trim().slice(0, 80)
          : "(missing)";
        roundLabelCounts.set(label || "(missing)", (roundLabelCounts.get(label || "(missing)") || 0) + 1);
      }
      console.warn("football-data stage failed", {
        stage: "round_select",
        error_code: "incomplete_round",
        requested_round: round,
        normalized_count: normalized.length,
        round_match_count: fixtures.length,
        round_label_counts: [...roundLabelCounts.entries()].slice(0, 12).map(([label, count]) => ({ label, count })),
        distinct_round_label_count: roundLabelCounts.size,
        elapsed_ms: Date.now() - startedAt,
      });
      const stale = staleFallback(cached, "incomplete_round");
      if (stale) return respond(stale);
      return respond({
        error: "Il provider non ha restituito tutte le 10 partite del turno richiesto.",
        diagnostic_code: "incomplete_round",
        expected_matches: 10,
        received_matches: fixtures.length,
      }, 502);
    }

    const fetchedAt = new Date().toISOString();
    const payload = {
      ...(byRound ? { round } : { from, to }),
      league: { id: 135, name: "Serie A", season, timezone: "Europe/Rome" },
      results: fixtures,
      provider: "Big Balls Sports Data",
      fetched_at: fetchedAt,
      quota: {
        request_count: quota.request_count,
        remaining: quota.remaining,
        daily_limit: 80,
        min_interval_seconds: 60,
      },
    };
    const expiresAt = new Date(Date.now() + 60000).toISOString();
    const { error: cacheWriteError } = await db.from("football_api_cache").upsert({
      cache_key: cacheKey,
      payload,
      fetched_at: fetchedAt,
      expires_at: expiresAt,
      provider_status: 200,
    }, { onConflict: "cache_key" });
    if (cacheWriteError) {
      console.error("football-data stage failed", { stage: "cache_write", error_class: safeErrorClass(cacheWriteError) });
      throw cacheWriteError;
    }

    console.info("football-data refresh completed", {
      stage: "complete",
      result_count: fixtures.length,
      elapsed_ms: Date.now() - startedAt,
    });
    return respond({ data: payload, cache: { hit: false, stale: false, fetched_at: fetchedAt } });
  } catch (error) {
    console.error("football-data unexpected failure", {
      stage: "request",
      error_class: safeErrorClass(error),
      error_code: safeErrorMessage(error),
    });
    return respond({ error: "Errore temporaneo nel servizio risultati.", diagnostic_code: "internal_error" }, 500);
  }
 };
}

Deno.serve(handler(Deno.env, fetch, approvedTest, () => Deno.env.get("BBS_API_KEY")));
