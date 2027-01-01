import { days } from "./lega_2026.ts";
import { assertEquals as eq } from "https://deno.land/std@0.224.0/assert/mod.ts";

// Intercept only listener registration. Use the same factory with isolated transports.
async function loadEdge() {
  const serve = Deno.serve;
  let registered = false;
  try {
    Object.defineProperty(Deno, "serve", {
      value: (fn: unknown) => {
        registered = typeof fn === "function";
      },
    });
    const edge = await import("./index.ts");
    eq(registered, true);
    return edge;
  } finally {
    Object.defineProperty(Deno, "serve", { value: serve });
  }
}
const { handler } = await loadEdge();

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("=", "").replaceAll("+", "-")
    .replaceAll("/", "_");

async function makeToken(secret: string, claims: Record<string, unknown>) {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  return payload + "." + toBase64Url(signature);
}

const secret = "local-test-secret-only-not-a-real-credential";
const base = {
  room: "derby-casa-2627",
  role: "player",
  participant: null,
  exp: Math.floor(Date.now() / 1000) + 3600,
};
const url = "https://mock-test.supabase.co";
const rows = days.join(" ").split(" ").map((key, i) => {
  const [home, away] = key.split("-");
  return {
    home: { name: home },
    away: { name: away },
    id: "11111111-1111-4111-8111-" + String(i).padStart(12, "0"),
    kickoff_utc: "2027-01-03T11:00Z",
    status: i % 2 ? "live" : "finished",
    score: { home: 1, away: 0 },
  };
});
function setup() {
  const pins = new Map(
    rows.slice(160, 170).map((r) => [r.home.name + "-" + r.away.name, r.id]),
  );
  const state = {
    pins,
    allowed: true as unknown,
    source: ["stored", "stored"],
    cached: false,
    race: false,
    changeDuringClaim: false,
    coldRace: false,
    limitOne: false,
    status: 200,
    claims: 0,
    pages: 0,
    unexpected: 0,
    writes: 0,
    reads: 0,
    flag: "1",
    project: url,
    rows: structuredClone(rows),
    cache: null as
      | { payload: unknown; expires_at: string; fetched_at?: string }
      | null,
  };
  const transport: typeof fetch = async (input, init) => {
    const req = new Request(input, init), u = new URL(req.url);
    if (
      u.hostname === "mock-test.supabase.co" &&
      u.pathname === "/rest/v1/football_api_cache"
    ) {
      if (req.method === "GET") {
        state.reads++;
        const key = u.searchParams.get("cache_key")!;
        if (state.flag === "1" && key !== "eq.preview:lega:v2:2026:17:test") {
          state.unexpected++;
        }
        return Response.json(state.cache ? [state.cache] : []);
      }
      if (
        req.method === "PATCH" &&
        u.searchParams.get("fetched_at") !== "eq." + state.cache?.fetched_at
      ) return Response.json([]);
      if (
        req.method === "POST" && state.cache &&
        !req.headers.get("Prefer")?.includes("merge-duplicates")
      ) return Response.json({ code: "23505" }, { status: 409 });
      state.writes++;
      state.cache = await req.json();
      return Response.json([{ cache_key: "preview" }]);
    }
    if (u.pathname === "/rest/v1/rpc/claim_football_api_request") {
      if (state.changeDuringClaim && state.cache) {
        state.cache.fetched_at = "2027-01-02T11:50:00Z";
      }
      state.claims++;
      const claim = state.claims;
      eq(await req.json(), { p_min_interval_seconds: 60, p_daily_limit: 80 });
      return Response.json({
        allowed: state.limitOne ? claim === 1 : state.allowed,
        request_count: claim,
        remaining: 80 - claim,
        reason: "daily_limit",
        retry_after_seconds: 90,
      });
    }
    if (u.hostname === "api.bigballsdata.com" && u.pathname === "/v1/matches") {
      if (state.coldRace) {
        state.cache = {
          payload: [],
          expires_at: "2027-01-02T11:51:00Z",
          fetched_at: "2027-01-02T11:50:00Z",
        };
      }
      state.pages++;
      const offset = (Number(u.searchParams.get("page")) - 1) * 200;
      if (state.race && state.cache) {
        state.cache.fetched_at = "2027-01-02T11:45:00Z";
      }
      return Response.json({
        meta: { source: state.source[offset / 200], cached: state.cached },
        data: state.rows.slice(offset, offset + 200),
      }, {
        status: state.status,
      });
    }
    state.unexpected++;
    throw Error("unexpected transport");
  };
  async function send(
    token?: string,
    authorized = true,
    round = "Regular Season - 17",
  ) {
    const config = new Map(
      Object.entries({
        SUPABASE_URL: state.project,
        SUPABASE_SERVICE_ROLE_KEY: "mock",
        BBS_API_KEY: "mock",
        DERBY_SESSION_SECRET: secret,
        DERBY_CALENDAR_TEST: state.flag,
      }),
    );
    const serve = handler(
      { get: (k) => config.get(k) },
      transport,
      authorized ? { url, pins, revision: "test" } : undefined,
    );
    const response = await serve(
      new Request("https://edge.invalid/football-data", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + (token ?? await makeToken(secret, base)),
        },
        body: JSON.stringify({ action: "fixtures", round }),
      }),
    );
    eq(state.unexpected, 0);
    return {
      status: response.status,
      body: await response.json(),
      retry: response.headers.get("Retry-After"),
    };
  }
  return { state, send };
}
Deno.test("auth, allowlist vuota, turno e progetto", async () => {
  const { state, send } = setup();
  eq((await send("invalid")).status, 401);
  eq((await send(undefined, false)).status, 403);
  eq((await send(undefined, true, "Regular Season - 18")).status, 403);
  state.project = "https://other.invalid";
  eq((await send()).status, 403);
  eq([state.reads, state.pages, state.claims], [0, 0, 0]);
});
Deno.test("G17 due sessioni, live e FT fuori dai risultati", async () => {
  const { state, send } = setup();
  const first = await send();
  eq(first.status, 200);
  const data = first.body.data;
  eq(Object.keys(data).sort(), [
    "informational_only",
    "live_verified",
    "preview",
    "provider_cached",
    "provider_source",
  ]);
  eq(data.informational_only, true);
  eq(data.preview.length, 10);
  eq(data.preview[0].status, "FT");
  eq(data.preview[1].status, "1H");
  eq(data.preview[1].display_score, { home: 1, away: 0 });
  const second = await send(
    await makeToken(secret, { ...base, exp: base.exp + 1 }),
  );
  eq(second.body.cache.hit, true);
  eq(second.body.data, data);
  eq([state.pages, state.claims, state.writes], [2, 1, 1]);
});
for (const cause of ["missing", "duplicate", "uuid", "round", "429", "quota"]) {
  Deno.test("fail closed e stale " + cause, async () => {
    const { state, send } = setup();
    eq((await send()).status, 200);
    state.cache!.expires_at = "2000-01-01T00:00Z";
    if (cause === "missing") state.rows.splice(160, 1);
    if (cause === "duplicate") state.rows.push(rows[160]);
    if (cause === "uuid") {
      state.rows[160].id = "22222222-2222-4222-8222-222222222222";
    }
    if (cause === "round") {
      Object.assign(state.rows[160], { round: "Regular Season - 18" });
    }
    if (cause === "429") state.status = 429;
    if (cause === "quota") state.allowed = false;
    const stale = await send();
    eq(stale.body.cache.stale, true);
    eq(stale.body.data.preview.length, 10);
    eq(stale.body.data.results, undefined);
    state.cache = null;
    const cold = await send();
    eq(cold.status, ["quota", "429"].includes(cause) ? 429 : 502);
    if (cold.status === 429) eq(cold.retry, cause === "quota" ? "90" : "60");
    eq(cold.body.data, undefined);
    eq(state.writes, 1);
    eq(state.pages, cause === "quota" ? 2 : cause === "429" ? 4 : 6);
  });
}
Deno.test("off conserva la cache legacy", async () => {
  const { state, send } = setup();
  state.flag = "";
  state.cache = {
    payload: { results: ["legacy"] },
    expires_at: "2099-01-01T00:00Z",
  };
  eq((await send(undefined, false)).body.data.results, ["legacy"]);
  eq(state.pages, 0);
});

Deno.test("due sessioni concorrenti, claim atomico simulato", async () => {
  const { state, send } = setup();
  state.limitOne = true;
  const both = await Promise.all([
    send(),
    send(await makeToken(secret, { ...base, exp: base.exp + 2 })),
  ]);
  eq(both.some((r) => r.status === 200), true);
  eq(both.every((r) => r.status === 200 || r.status === 429), true);
  eq((await send()).body.cache.hit, true);
  eq([state.pages, state.writes], [2, 1]);
});
Deno.test("mappa incompleta e cache non verificata", async () => {
  const { state, send } = setup();
  state.cache = {
    payload: { results: ["legacy"] },
    expires_at: "2099-01-01T00:00Z",
  };
  state.allowed = false;
  eq((await send()).status, 429);
  state.pins.clear();
  eq((await send()).status, 403);
  eq(state.pages, 0);
});

Deno.test("stored non diventa live su cache fresca o stale", async () => {
  const { state, send } = setup();
  for (const mode of ["cold", "fresh", "stale"]) {
    if (mode === "stale") {
      state.cache!.expires_at = "2000-01-01T00:00Z";
      state.allowed = false;
    }
    const { body } = await send();
    eq(body.data.provider_source, "stored");
    eq(body.data.provider_cached, false);
    eq(body.data.live_verified, false);
    eq(body.cache.stale, mode === "stale");
  }
});
Deno.test("pagine miste o cached non certificano il live", async () => {
  const { state, send } = setup();
  state.source = ["live", "stored"];
  eq((await send()).body.data.provider_source, "unknown");
  state.source = ["live", "live"];
  state.cached = true;
  state.cache!.expires_at = "2000-01-01T00:00Z";
  const { body } = await send();
  eq(body.data.provider_source, "live");
  eq(body.data.provider_cached, true);
  eq(body.data.live_verified, false);
});
Deno.test("claim malformato non autorizza GET", async () => {
  const { state, send } = setup();
  state.allowed = "false";
  eq((await send()).status, 503);
  eq(state.pages, 0);
});
Deno.test("risposta tardiva non sostituisce una versione concorrente", async () => {
  const { state, send } = setup();
  await send();
  state.cache!.expires_at = "2000-01-01T00:00Z";
  state.race = true;
  eq((await send()).status, 503);
  eq(state.writes, 1);
});

Deno.test("cache cambiata durante il claim, nessuna GET in più", async () => {
  const { state, send } = setup();
  await send();
  state.cache!.expires_at = "2000-01-01T00:00Z";
  state.changeDuringClaim = true;
  eq((await send()).status, 503);
  eq([state.pages, state.writes], [2, 1]);
});
Deno.test("primo inserimento concorrente non sovrascritto", async () => {
  const { state, send } = setup();
  state.coldRace = true;
  eq((await send()).status, 503);
  eq(state.writes, 0);
});
