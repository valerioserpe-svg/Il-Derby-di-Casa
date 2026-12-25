import { createClient } from "npm:@supabase/supabase-js@2";
import { hasApiFootballErrors, isApiFootballPayload, isValidDateRange, isValidRound, normalizeFixture, staleFallback, type ApiFootballFixture } from "./logic.ts";

const ROOM = "derby-casa-2627";
const SESSION_SECONDS = 12 * 60 * 60;
const ALLOWED_ORIGINS = new Set([
  "https://valerioserpe-svg.github.io",
  "https://il-derby-di-casa-test.netlify.app",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://valerioserpe-svg.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (data: unknown, status = 200, origin: string | null = null, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json", ...extra } });
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("=", "").replaceAll("+", "-").replaceAll("/", "_");
const unb64 = (value: string) => Uint8Array.from(
  atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)),
  c => c.charCodeAt(0),
);
import { validSession } from "./test_helpers.ts";
function apiErrorMessage(errors: unknown) {
  if (!errors || (typeof errors === "object" && Object.keys(errors as Record<string, unknown>).length === 0)) return "";
  return "Il provider ha restituito un errore.";
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  const respond = (data: unknown, status = 200, extra: Record<string, string> = {}) => reply(data, status, origin, extra);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return respond({ error: "Metodo non consentito" }, 405);

  try {
    const secret = Deno.env.get("DERBY_SESSION_SECRET");
    const apiKey = Deno.env.get("API_FOOTBALL_KEY");
    const url = Deno.env.get("SUPABASE_URL");
    let service = "";
    try {
      const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
      service = typeof keys.default === "string" ? keys.default : "";
    } catch { /* use legacy key fallback below */ }
    service = service || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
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

    const league = Number(Deno.env.get("API_FOOTBALL_LEAGUE_ID") || "135");
    const season = Number(Deno.env.get("API_FOOTBALL_SEASON") || "2026");
    if (!Number.isInteger(league) || league <= 0 || !Number.isInteger(season) || season < 2000 || season > 2100) {
      return respond({ error: "Configurazione campionato non valida." }, 500);
    }

    const db = createClient(url, service, { auth: { persistSession: false } });
    const cacheKey = byRound
      ? `fixtures:serie-a:${league}:${season}:round:${round}:Europe-Rome`
      : `fixtures:serie-a:${league}:${season}:${from}:${to}:Europe-Rome`;
    const { data: cached, error: cacheReadError } = await db
      .from("football_api_cache")
      .select("payload,fetched_at,expires_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();
    if (cacheReadError) throw cacheReadError;

    const now = Date.now();
    const cacheFresh = cached && Date.parse(cached.expires_at) > now;
    if (cacheFresh) {
      return respond({ data: cached.payload, cache: { hit: true, stale: false, fetched_at: cached.fetched_at } });
    }

    const { data: quota, error: quotaError } = await db.rpc("claim_football_api_request", {
      p_min_interval_seconds: 600,
      p_daily_limit: 80,
    });
    if (quotaError) {
      const stale = staleFallback(cached, "quota_unavailable");
      if (stale) return respond({ ...stale, refresh: { blocked: "quota_unavailable" } });
      throw quotaError;
    }
    if (!quota?.allowed) {
      if (cached?.payload) {
        const stale = staleFallback(cached, quota.reason || "quota_blocked");
        return respond({
          ...stale,
          refresh: { blocked: quota.reason, retry_after_seconds: quota.retry_after_seconds },
        });
      }
      return respond({
        error: quota.reason === "daily_limit" ? "Limite giornaliero di 80 richieste raggiunto." : "Aggiornamento già eseguito da poco.",
        retry_after_seconds: quota.retry_after_seconds,
        request_count: quota.request_count,
      }, 429, { "Retry-After": String(quota.retry_after_seconds || 600) });
    }

    const providerUrl = new URL("https://v3.football.api-sports.io/fixtures");
    if (byRound) providerUrl.searchParams.set("round", round as string);
    else {
      providerUrl.searchParams.set("from", from as string);
      providerUrl.searchParams.set("to", to as string);
    }
    providerUrl.searchParams.set("league", String(league));
    providerUrl.searchParams.set("season", String(season));
    providerUrl.searchParams.set("timezone", "Europe/Rome");
    let providerResponse: Response;
    try {
      providerResponse = await fetch(providerUrl, {
        method: "GET",
        headers: { "x-apisports-key": apiKey },
        signal: AbortSignal.timeout(10000),
      });
    } catch (error) {
      const stale = staleFallback(cached, "network_error");
      if (stale) return respond(stale);
      console.warn("football-data provider network error");
      return respond({ error: "API-Football non raggiungibile.", diagnostic_code: "provider_network_error" }, 502);
    }
    if (!providerResponse.ok) {
      const stale = staleFallback(cached, "http_" + providerResponse.status);
      if (stale) return respond(stale);
      console.warn("football-data provider HTTP error", providerResponse.status);
      return respond({
        error: "API-Football non disponibile.",
        diagnostic_code: "provider_http_error",
        provider_status: providerResponse.status,
      }, 502);
    }
    let providerBody: any;
    try {
      providerBody = providerResponse.status === 204 ? { response: [], errors: {} } : await providerResponse.json();
    } catch (error) {
      const stale = staleFallback(cached, "invalid_response");
      if (stale) return respond(stale);
      console.warn("football-data provider returned invalid JSON");
      return respond({ error: "Risposta JSON di API-Football non valida.", diagnostic_code: "provider_invalid_json" }, 502);
    }
    if (providerBody?.errors && typeof providerBody.errors === "object" &&
        Object.prototype.hasOwnProperty.call(providerBody.errors, "plan")) {
      console.warn("football-data provider plan restriction");
      return respond({
        error: "Il piano API-Football non autorizza questa richiesta.",
        diagnostic_code: "provider_plan_restricted",
      }, 403);
    }
    const providerMessage = apiErrorMessage(providerBody?.errors);
    if (providerMessage || hasApiFootballErrors(providerBody?.errors)) {
      const stale = staleFallback(cached, "provider_error");
      if (stale) return respond(stale);
      const errorKeys = providerBody?.errors && typeof providerBody.errors === "object"
        ? Object.keys(providerBody.errors as Record<string, unknown>).slice(0, 8)
        : [];
      console.warn("football-data provider payload errors", errorKeys);
      return respond({
        error: providerMessage || "Il provider ha restituito un errore.",
        diagnostic_code: "provider_payload_error",
      }, 502);
    }
    if (!isApiFootballPayload(providerBody)) {
      const stale = staleFallback(cached, "invalid_response");
      if (stale) return respond(stale);
      console.warn("football-data provider payload shape invalid");
      return respond({ error: "Risposta API-Football non valida.", diagnostic_code: "provider_invalid_payload" }, 502);
    }

    const fixtures = (providerBody.response as ApiFootballFixture[])
      .map(item => normalizeFixture(item))
      .filter(Boolean);
    const payload = {
      ...(byRound ? { round } : { from, to }),
      league: { id: league, name: "Serie A", season, timezone: "Europe/Rome" },
      results: fixtures,
      provider: "API-Football",
      fetched_at: new Date().toISOString(),
      quota: {
        request_count: quota.request_count,
        remaining: quota.remaining,
        daily_limit: 80,
        min_interval_seconds: 600,
      },
    };
    const fetchedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 600000).toISOString();
    const { error: cacheWriteError } = await db.from("football_api_cache").upsert({
      cache_key: cacheKey,
      payload,
      fetched_at: fetchedAt,
      expires_at: expiresAt,
      provider_status: providerResponse.status,
    }, { onConflict: "cache_key" });
    if (cacheWriteError) throw cacheWriteError;

    return respond({ data: payload, cache: { hit: false, stale: false, fetched_at: fetchedAt } });
  } catch (error) {
    console.error("football-data error", error);
    return respond({ error: "Errore temporaneo nel servizio risultati." }, 500);
  }
});
