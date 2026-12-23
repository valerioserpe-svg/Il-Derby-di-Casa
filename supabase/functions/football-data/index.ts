import { createClient } from "npm:@supabase/supabase-js@2";
import { isValidDateRange, normalizeFixture, type ApiFootballFixture } from "./logic.ts";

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
async function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
}
async function validSession(token: string, secret: string): Promise<boolean> {
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return false;
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64(signature), new TextEncoder().encode(payload));
    if (!valid) return false;
    const claims = JSON.parse(new TextDecoder().decode(unb64(payload)));
    return claims.room === ROOM && Number.isFinite(claims.exp) && claims.exp > Date.now() / 1000
      && (claims.role === "player" || claims.role === "admin")
      && (claims.participant === null || claims.participant === "v" || claims.participant === "c");
  } catch {
    return false;
  }
}
export const __test = { validSession, isValidDateRange };
export const __test = { validSession, isValidDateRange };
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

    const body = await req.json();
    const from = body.from ?? body.date;
    const to = body.to ?? body.date;
    if (body.action !== "fixtures" || !isValidDateRange(from, to)) {
      return respond({ error: "Richiesta non valida: usa una data o un intervallo YYYY-MM-DD di massimo sette giorni." }, 400);
    }

    const league = Number(Deno.env.get("API_FOOTBALL_LEAGUE_ID") || "135");
    const season = Number(Deno.env.get("API_FOOTBALL_SEASON") || "2026");
    if (!Number.isInteger(league) || league <= 0 || !Number.isInteger(season) || season < 2000 || season > 2100) {
      return respond({ error: "Configurazione campionato non valida." }, 500);
    }

    const db = createClient(url, service, { auth: { persistSession: false } });
    const cacheKey = `fixtures:serie-a:${league}:${season}:${from}:${to}:Europe-Rome`;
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
    if (quotaError) throw quotaError;
    if (!quota?.allowed) {
      if (cached?.payload) {
        return respond({
          data: cached.payload,
          cache: { hit: true, stale: true, fetched_at: cached.fetched_at },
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
    providerUrl.searchParams.set("from", from);
    providerUrl.searchParams.set("to", to);
    providerUrl.searchParams.set("league", String(league));
    providerUrl.searchParams.set("season", String(season));
    providerUrl.searchParams.set("timezone", "Europe/Rome");
    const providerResponse = await fetch(providerUrl, {
      method: "GET",
      headers: { "x-apisports-key": apiKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!providerResponse.ok) {
      if (cached?.payload) return respond({ data: cached.payload, cache: { hit: true, stale: true, fetched_at: cached.fetched_at }, provider_error: providerResponse.status });
      return respond({ error: "API-Football non disponibile.", provider_status: providerResponse.status }, 502);
    }
    const providerBody = providerResponse.status === 204 ? { response: [], errors: {} } : await providerResponse.json();
    const providerMessage = apiErrorMessage(providerBody.errors);
    if (providerMessage) {
      if (cached?.payload) return respond({ data: cached.payload, cache: { hit: true, stale: true, fetched_at: cached.fetched_at }, provider_error: true });
      return respond({ error: providerMessage }, 502);
    }

    const fixtures = Array.isArray(providerBody.response)
      ? providerBody.response.map((item: ApiFootballFixture) => normalizeFixture(item)).filter(Boolean)
      : [];
    const payload = {
      from,
      to,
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
