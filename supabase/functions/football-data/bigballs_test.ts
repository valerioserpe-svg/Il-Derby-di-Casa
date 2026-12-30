import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  fetchBigBallsSeason, fetchBigBallsMatchRounds, isBigBallsMatchesPayload, normalizeBigBallsMatch,
  normalizeBigBallsMatches, selectBigBallsDateRange, selectBigBallsRound, isCompleteSerieARound,
  runBigBallsRoundIndexWorker,
} from "./bigballs.ts";
import { isCacheFresh, staleFallback } from "./logic.ts";

const sample = {
  id: "650e5ad2-24ce-4b56-a14d-0f3e79b7fcc6",
  sport: "football",
  league: "Serie A",
  home: { name: "Atalanta", logo_url: "https://example.test/ata.png" },
  away: { name: "Napoli", logo_url: "https://example.test/nap.png" },
  kickoff_utc: "2026-12-20T19:45:00.000Z",
  status: "finished",
  score: { home: 2, away: 2 },
  round: "Regular Season - 16",
};

Deno.test("accepts only a valid Big Balls list envelope", () => {
  assertEquals(isBigBallsMatchesPayload({ data: [], error: null }), true);
  assertEquals(isBigBallsMatchesPayload({ data: "not-an-array" }), false);
  assertEquals(isBigBallsMatchesPayload({ data: [], error: { code: "failed" } }), false);
  assertEquals(isBigBallsMatchesPayload(null), false);
});

Deno.test("normalizes the documented Serie A match contract and retains canonical source id", () => {
  const result = normalizeBigBallsMatch(sample);
  assertEquals(result?.home.name, "Atalanta");
  assertEquals(result?.away.name, "Napoli");
  assertEquals(result?.goals, { home: 2, away: 2 });
  assertEquals(result?.status.short, "FT");
  assertEquals(result?.league.round, "Regular Season - 16");
  assertEquals(result?.source_id, sample.id);
  assertEquals(result?.date, "2026-12-20T19:45:00.000Z");
  assertEquals(Number.isSafeInteger(result?.id), true);
  assertEquals((result?.id ?? 0) > 0, true);
});

Deno.test("selects provider rounds by exact canonical label, as production does", () => {
  const fixtures = normalizeBigBallsMatches({ data: [
    { ...sample, id: "round-16", round: "Regular Season - 16" },
    { ...sample, id: "round-17", round: "Regular Season - 17" },
    { ...sample, id: "round-alias", round: "Giornata 16" },
  ] })!;
  assertEquals(selectBigBallsRound(fixtures, "Regular Season - 16").map(f => f.source_id), ["round-16"]);
  assertEquals(selectBigBallsRound(fixtures, "Giornata 16").map(f => f.source_id), ["round-alias"]);
  assertEquals(selectBigBallsRound(fixtures, "Regular Season - 1").length, 0);
});

Deno.test("resolves round labels and sends the same API version header on match details", async () => {
  const requested: string[] = [];
  const headersSeen: Headers[] = [];
  const result = await fetchBigBallsMatchRounds("test-key", ["match-1", "match-2"], async (input, init) => {
    const url = new URL(String(input));
    requested.push(url.pathname);
    assertEquals(url.searchParams.get("sport"), "football");
    headersSeen.push(new Headers(init?.headers));
    return new Response(JSON.stringify({
      data: { id: url.pathname.split("/").pop(), round: url.pathname.endsWith("match-1") ? "Regular Season - 1" : "Regular Season - 2" },
      error: null,
    }), { status: 200 });
  });
  assertEquals(result.rounds, { "match-1": "Regular Season - 1", "match-2": "Regular Season - 2" });
  assertEquals(result.attempted.sort(), ["match-1", "match-2"]);
  assertEquals(result.failed, []);
  assertEquals(requested.sort(), ["/v1/matches/match-1", "/v1/matches/match-2"]);
  assertEquals(headersSeen.every(headers => headers.get("Bbs-Version") === "2026-11-09"), true);
  assertEquals(headersSeen.every(headers => headers.get("Authorization") === "Bearer test-key"), true);
});

Deno.test("keeps detail responses without a canonical round retryable", async () => {
  const result = await fetchBigBallsMatchRounds("test-key", ["has-no-round", "temporary-failure"], async input => {
    if (String(input).endsWith("temporary-failure")) return new Response("unavailable", { status: 503 });
    return new Response(JSON.stringify({ data: { id: "has-no-round" }, error: null }), { status: 200 });
  });
  assertEquals(result.rounds, {});
  assertEquals(result.attempted, []);
  assertEquals(result.failed.sort(), ["has-no-round", "temporary-failure"]);
});

Deno.test("caps match-detail enrichment to the requested safe batch size", async () => {
  let calls = 0;
  const ids = Array.from({ length: 100 }, (_, i) => "match-" + i);
  const result = await fetchBigBallsMatchRounds("test-key", ids, async input => {
    calls++;
    const id = new URL(String(input)).pathname.split("/").pop();
    return new Response(JSON.stringify({ data: { id, round: "Regular Season - 1" }, error: null }), { status: 200 });
  }, 7);
  assertEquals(calls, 7);
  assertEquals(result.attempted.length, 7);
});

Deno.test("selects only the requested round and Rome-local date range", () => {
  const fixtures = normalizeBigBallsMatches({ data: [
    sample,
    { ...sample, id: "second-uuid", round: "Regular Season - 17", kickoff_utc: "2027-01-02T00:30:00.000Z" },
  ] })!;
  assertEquals(selectBigBallsRound(fixtures, "Regular Season - 17").length, 1);
  assertEquals(selectBigBallsDateRange(fixtures, "2027-01-02", "2027-01-02").length, 1);
});

Deno.test("rejects malformed rows and duplicate normalized ids", () => {
  assertEquals(normalizeBigBallsMatch({ ...sample, kickoff_utc: "not-a-date" }), null);
  assertEquals(normalizeBigBallsMatch({ ...sample, home: { name: "" } }), null);
  assertEquals(normalizeBigBallsMatches({ data: [{ id: "bad" }] }), null);
  assertEquals(normalizeBigBallsMatches({ data: [sample, { ...sample, id: sample.id }] }), null);
});

Deno.test("keeps a valid empty match list distinct from malformed data", () => {
  assertEquals(normalizeBigBallsMatches({ data: [], error: null }), []);
});

Deno.test("fetches both pages for a full season and stops at the short final page", async () => {
  const calls: string[] = [];
  const pageOne = Array.from({ length: 200 }, (_, i) => ({ ...sample, id: `id-${i}` }));
  const pageTwo = [{ ...sample, id: "last-match" }];
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(String(input));
    calls.push(`${url.searchParams.get("page")}:${url.searchParams.get("season")}:${url.searchParams.get("league")}:${url.searchParams.get("sport")}:${url.searchParams.get("limit")}`);
    assertEquals(url.searchParams.get("offset"), null);
    assertEquals(url.searchParams.get("page"), String(calls.length));
    assertEquals(url.searchParams.get("sport"), "football");
    assertEquals(url.searchParams.get("limit"), "200");
    return new Response(JSON.stringify({ data: url.searchParams.get("page") === "1" ? pageOne : pageTwo, error: null }), { status: 200 });
  };
  const result = await fetchBigBallsSeason("test-key", fetcher, 5, 2026);
  assertEquals(result.length, 201);
  assertEquals(calls, ["1:2026:seriea:football:200", "2:2026:seriea:football:200"]);
});

Deno.test("rejects provider authentication and pagination failures without returning partial fixtures", async () => {
  await assertRejects(() => fetchBigBallsSeason("test-key", async () => new Response("{}", { status: 401 })));
  await assertRejects(() => fetchBigBallsSeason("test-key", async () => new Response(JSON.stringify({ data: Array(200).fill(sample) }), { status: 200 }), 1));
});


Deno.test("sends the production-compatible Big Balls request contract", async () => {
  const captured: Array<{ url: URL; method: string | undefined; authorization: string | null }> = [];
  const fetcher: typeof fetch = async (input, init) => {
    captured.push({
      url: new URL(String(input)),
      method: init?.method,
      authorization: new Headers(init?.headers).get("Authorization"),
    });
    return new Response(JSON.stringify({ data: [], error: null }), { status: 200 });
  };
  await fetchBigBallsSeason("test-key", fetcher, 1, 2026);
  assertEquals(captured.length, 1);
  const request = captured[0];
  assertEquals(request.url.searchParams.get("sport"), "football");
  assertEquals(request.url.searchParams.get("league"), "seriea");
  assertEquals(request.url.searchParams.get("season"), "2026");
  assertEquals(request.url.searchParams.get("limit"), "200");
  assertEquals(request.url.searchParams.get("page"), "1");
  assertEquals(request.url.searchParams.get("offset"), null);
  assertEquals(request.method, "GET");
  assertEquals(request.authorization, "Bearer test-key");
});

Deno.test("classifies provider HTTP, malformed JSON and invalid payload failures", async () => {
  for (const status of [401, 403, 429, 500, 503]) {
    await assertRejects(
      () => fetchBigBallsSeason("test-key", async () => new Response("provider error", { status })),
      Error,
      `Big Balls HTTP ${status}`,
    );
  }
  await assertRejects(
    () => fetchBigBallsSeason("test-key", async () => new Response("{invalid-json", { status: 200 })),
  );
  await assertRejects(
    () => fetchBigBallsSeason("test-key", async () => new Response(JSON.stringify({ data: "invalid" }), { status: 200 })),
    Error,
    "Big Balls payload non valido",
  );
});

Deno.test("propagates a provider timeout without retrying or returning partial fixtures", async () => {
  let calls = 0;
  await assertRejects(() => fetchBigBallsSeason("test-key", async () => {
    calls++;
    throw new DOMException("The operation timed out", "TimeoutError");
  }));
  assertEquals(calls, 1);
});

Deno.test("accepts a round only when it contains ten unique Serie A fixtures", () => {
  const ten = Array.from({ length: 10 }, (_, i) => normalizeBigBallsMatch({
    ...sample, id: `round-17-${i}`, round: "Regular Season - 17",
  })!);
  assertEquals(isCompleteSerieARound(ten), true);
  assertEquals(isCompleteSerieARound(ten.slice(0, 9)), false);
  assertEquals(isCompleteSerieARound([...ten.slice(0, 9), ten[0]]), false);
});

Deno.test("uses the cache only while its expiry is strictly in the future", () => {
  const now = Date.parse("2026-12-26T12:00:00.000Z");
  assertEquals(isCacheFresh({ expires_at: "2026-12-26T12:00:01.000Z" }, now), true);
  assertEquals(isCacheFresh({ expires_at: "2026-12-26T12:00:00.000Z" }, now), false);
  assertEquals(isCacheFresh({ expires_at: "2026-12-26T11:59:59.000Z" }, now), false);
  assertEquals(isCacheFresh({ expires_at: "invalid" }, now), false);
  assertEquals(isCacheFresh(null, now), false);
});

Deno.test("stale cache fallback preserves the last payload and identifies the failure reason", () => {
  const cached = { payload: { results: [{ id: 1 }] }, fetched_at: "2026-12-26T11:00:00.000Z" };
  assertEquals(staleFallback(cached, "provider_unavailable"), {
    data: cached.payload,
    cache: { hit: true, stale: true, fetched_at: cached.fetched_at },
    provider_error: "provider_unavailable",
  });
  assertEquals(staleFallback(null, "provider_unavailable"), null);
});

Deno.test("pagination fails closed after exactly five full pages instead of requesting a sixth", async () => {
  const calls: number[] = [];
  const fullPage = Array.from({ length: 200 }, (_, i) => ({ ...sample, id: "page-" + calls.length + "-" + i }));
  const fetcher: typeof fetch = async input => {
    const page = Number(new URL(String(input)).searchParams.get("page"));
    calls.push(page);
    return new Response(JSON.stringify({ data: fullPage, error: null }), { status: 200 });
  };
  await assertRejects(() => fetchBigBallsSeason("test-key", fetcher, 5, 2026));
  assertEquals(calls, [1, 2, 3, 4, 5]);
});

Deno.test("rejects mismatched match detail IDs and error envelopes", async () => {
  const mismatched = await fetchBigBallsMatchRounds("test-key", ["requested-id"], async () =>
    new Response(JSON.stringify({ data: { id: "different-id", round: "Regular Season - 1" }, error: null }), { status: 200 }),
  );
  assertEquals(mismatched.rounds, {});
  assertEquals(mismatched.failed, ["requested-id"]);

  const failedEnvelope = await fetchBigBallsMatchRounds("test-key", ["error-id"], async () =>
    new Response(JSON.stringify({ data: { id: "error-id", round: "Regular Season - 1" }, error: { code: "failed" } }), { status: 200 }),
  );
  assertEquals(failedEnvelope.rounds, {});
  assertEquals(failedEnvelope.failed, ["error-id"]);
});

Deno.test("only accepts canonical regular-season matchday labels", async () => {
  const result = await fetchBigBallsMatchRounds("test-key", ["valid", "unexpected"], async input => {
    const id = new URL(String(input)).pathname.split("/").pop();
    return new Response(JSON.stringify({
      data: { id, round: id === "valid" ? " Regular Season - 17 " : "Giornata 17" },
      error: null,
    }), { status: 200 });
  });
  assertEquals(result.rounds, { valid: "Regular Season - 17" });
  assertEquals(result.failed, ["unexpected"]);
});


Deno.test("background round index completes 100 pending matches in two quota-safe batches", async () => {
  const matchIds = Array.from({ length: 100 }, (_, index) => "background-" + index);
  let clock = 1_000;
  const sleeps: number[] = [];
  const checkpoints: Array<{ leaseOwner: string | null; pending: number; detailCallsToday: number }> = [];
  const result = await runBigBallsRoundIndexWorker({
    apiKey: "test-key",
    matchIds,
    rounds: {},
    retryAfterById: {},
    detailCallsDay: "2026-12-28",
    detailCallsToday: 60,
    dailyDetailBudget: 240,
    leaseOwner: "worker-test",
    now: () => clock,
    sleep: async milliseconds => { sleeps.push(milliseconds); clock += milliseconds; },
    fetcher: async input => {
      const id = new URL(String(input)).pathname.split("/").pop() || "";
      return new Response(JSON.stringify({
        data: { id, round: "Regular Season - 17" },
        error: null,
      }), { status: 200 });
    },
    persist: async checkpoint => {
      checkpoints.push({
        leaseOwner: checkpoint.leaseOwner,
        pending: matchIds.filter(id => !Object.prototype.hasOwnProperty.call(checkpoint.rounds, id)).length,
        detailCallsToday: checkpoint.detailCallsToday,
      });
    },
  });
  assertEquals(result.status, "complete");
  assertEquals(result.indexedCount, 100);
  assertEquals(result.pendingCount, 0);
  assertEquals(result.requestsMade, 100);
  assertEquals(result.detailCallsToday, 160);
  assertEquals(result.batches, 2);
  assertEquals(sleeps, [61_000]);
  assertEquals(checkpoints.length, 3);
  assertEquals(checkpoints[0].pending, 50);
  assertEquals(checkpoints[1].pending, 0);
  assertEquals(checkpoints[2].leaseOwner, null);
});

Deno.test("background round index checkpoints transient failures and retries them after backoff", async () => {
  const matchIds = ["temporary", "stable"];
  let clock = 10_000;
  const checkpoint: { rounds: Record<string, string | null>; retryAfterById: Record<string, string>; detailCallsToday: number } = {
    rounds: {},
    retryAfterById: {},
    detailCallsToday: 0,
  };
  const failed = await runBigBallsRoundIndexWorker({
    apiKey: "test-key",
    matchIds,
    rounds: checkpoint.rounds,
    retryAfterById: checkpoint.retryAfterById,
    detailCallsDay: "2026-12-28",
    detailCallsToday: 0,
    dailyDetailBudget: 240,
    leaseOwner: "worker-test",
    now: () => clock,
    fetcher: async input => {
      const id = new URL(String(input)).pathname.split("/").pop();
      if (id === "temporary") return new Response("unavailable", { status: 503 });
      return new Response(JSON.stringify({
        data: { id, round: "Regular Season - 17" },
        error: null,
      }), { status: 200 });
    },
    persist: async value => {
      checkpoint.rounds = value.rounds;
      checkpoint.retryAfterById = value.retryAfterById;
      checkpoint.detailCallsToday = value.detailCallsToday;
    },
  });
  assertEquals(failed.status, "retry_wait");
  assertEquals(failed.requestsMade, 2);
  assertEquals(failed.indexedCount, 1);
  assertEquals(failed.pendingCount, 1);
  assertEquals(failed.retryAfterSeconds, 300);

  clock += 300_000;
  const retried = await runBigBallsRoundIndexWorker({
    apiKey: "test-key",
    matchIds,
    rounds: checkpoint.rounds,
    retryAfterById: checkpoint.retryAfterById,
    detailCallsDay: "2026-12-28",
    detailCallsToday: checkpoint.detailCallsToday,
    dailyDetailBudget: 240,
    leaseOwner: "worker-test-2",
    now: () => clock,
    fetcher: async input => {
      const id = new URL(String(input)).pathname.split("/").pop();
      return new Response(JSON.stringify({
        data: { id, round: "Regular Season - 17" },
        error: null,
      }), { status: 200 });
    },
    persist: async value => {
      checkpoint.rounds = value.rounds;
      checkpoint.retryAfterById = value.retryAfterById;
      checkpoint.detailCallsToday = value.detailCallsToday;
    },
  });
  assertEquals(retried.status, "complete");
  assertEquals(retried.requestsMade, 1);
  assertEquals(retried.indexedCount, 2);
  assertEquals(checkpoint.retryAfterById.temporary, undefined);
});

Deno.test("background round index never exceeds its remaining daily detail budget", async () => {
  let calls = 0;
  const result = await runBigBallsRoundIndexWorker({
    apiKey: "test-key",
    matchIds: Array.from({ length: 10 }, (_, index) => "limited-" + index),
    rounds: {},
    retryAfterById: {},
    detailCallsDay: "2026-12-28",
    detailCallsToday: 239,
    dailyDetailBudget: 240,
    leaseOwner: "worker-test",
    fetcher: async input => {
      calls++;
      const id = new URL(String(input)).pathname.split("/").pop();
      return new Response(JSON.stringify({
        data: { id, round: "Regular Season - 17" },
        error: null,
      }), { status: 200 });
    },
    persist: async () => {},
  });
  assertEquals(calls, 1);
  assertEquals(result.requestsMade, 1);
  assertEquals(result.detailCallsToday, 240);
  assertEquals(result.pendingCount, 9);
  assertEquals(result.status, "daily_budget");
});


Deno.test("background worker reprocesses cached null rounds and preserves valid cached rounds", async () => {
  let calls = 0;
  const result = await runBigBallsRoundIndexWorker({
    apiKey: "test-key",
    matchIds: ["cached-null", "cached-valid"],
    rounds: { "cached-null": null, "cached-valid": "Regular Season - 17" },
    retryAfterById: {},
    detailCallsDay: "2026-12-28",
    detailCallsToday: 60,
    dailyDetailBudget: 240,
    leaseOwner: "worker-test",
    fetcher: async input => {
      calls++;
      const id = new URL(String(input)).pathname.split("/").pop();
      return new Response(JSON.stringify({
        data: { id, round: "Regular Season - 17" },
        error: null,
      }), { status: 200 });
    },
    persist: async () => {},
  });
  assertEquals(calls, 1);
  assertEquals(result.status, "complete");
  assertEquals(result.indexedCount, 2);
  assertEquals(result.detailCallsToday, 61);
});


Deno.test("pins the documented Big Balls response version and reports list round coverage without match data", async () => {
  const diagnostics: Array<{
    page: number;
    row_count: number;
    round_present_count: number;
    round_string_count: number;
    round_other_type_count: number;
    bbs_version: string | null;
    meta_source: string | null;
    meta_cached: boolean | null;
  }> = [];
  const result = await fetchBigBallsSeason("test-key", async (_input, init) => {
    const headers = new Headers(init?.headers);
    assertEquals(headers.get("Bbs-Version"), "2026-11-09");
    return new Response(JSON.stringify({
      data: [
        { ...sample, round: "Regular Season - 16" },
        { ...sample, id: "without-round", round: null },
        { ...sample, id: "other-round-type", round: 16 },
      ],
      meta: { source: "stored", cached: true },
      error: null,
    }), {
      status: 200,
      headers: { "Bbs-Version": "2026-11-09" },
    });
  }, 1, 2026, diagnostic => diagnostics.push(diagnostic));
  assertEquals(result.length, 3);
  assertEquals(diagnostics, [{
    page: 1,
    row_count: 3,
    round_present_count: 2,
    round_string_count: 1,
    round_other_type_count: 1,
    bbs_version: "2026-11-09",
    meta_source: "stored",
    meta_cached: true,
  }]);
});

Deno.test("fetches official match-detail rounds in bounded batches and records safe status counts", async () => {
  let active = 0;
  let maxActive = 0;
  const ids = Array.from({ length: 10 }, (_, i) => `detail-${i}`);
  const result = await fetchBigBallsMatchRounds("test-key", ids, async input => {
    active++;
    maxActive = Math.max(maxActive, active);
    const url = new URL(String(input));
    assertEquals(url.searchParams.get("sport"), "football");
    const id = url.pathname.split("/").pop()!;
    await Promise.resolve();
    active--;
    return new Response(JSON.stringify({
      data: { id, round: "Regular Season - 17" },
      meta: { request_id: "safe-request-id" },
      error: null,
    }), { status: 200 });
  });
  assertEquals(result.requestsMade, 10);
  assertEquals(result.attempted.length, 10);
  assertEquals(result.failed.length, 0);
  assertEquals(result.rounds["detail-0"], "Regular Season - 17");
  assertEquals(result.httpStatusCounts, { "200": 10 });
  assertEquals(result.failureCounts, {});
  assertEquals(maxActive <= 2, true);
});

Deno.test("classifies detail HTTP failures without logging or retaining match identifiers", async () => {
  for (const status of [401, 403, 429, 500, 503]) {
    const result = await fetchBigBallsMatchRounds("test-key", ["opaque-id"], async () =>
      new Response("provider error", { status }), 1);
    assertEquals(result.requestsMade, 1);
    assertEquals(result.failed.length, 1);
    assertEquals(result.httpStatusCounts, { [String(status)]: 1 });
    assertEquals(result.failureCounts, { [`http_${status}`]: 1 });
    assertEquals(Object.keys(result.rounds), []);
  }
});

Deno.test("classifies malformed detail envelopes and non-canonical round metadata", async () => {
  const cases: Array<{ body: string; expected: string }> = [
    { body: "{invalid-json", expected: "invalid_json" },
    { body: JSON.stringify({ data: null, error: null }), expected: "missing_detail" },
    { body: JSON.stringify({ data: { id: "other-id", round: "Regular Season - 17" }, error: null }), expected: "detail_id_mismatch" },
    { body: JSON.stringify({ data: { id: "opaque-id", round: null }, error: null }), expected: "canonical_round_missing" },
  ];
  for (const item of cases) {
    const result = await fetchBigBallsMatchRounds("test-key", ["opaque-id"], async () =>
      new Response(item.body, { status: 200 }), 1);
    assertEquals(result.failureCounts, { [item.expected]: 1 });
  }
});


Deno.test("season pagination fails closed when page three returns HTTP 429", async () => {
  const fullPage = Array.from({ length: 200 }, (_, index) => ({
    id: "page-match-" + index,
    sport: "football",
    league: "Serie A",
    home: { name: "Home" },
    away: { name: "Away" },
    kickoff_utc: "2026-12-20T19:45:00.000Z",
    status: "finished",
    round: "Regular Season - 16",
  }));
  const requestedPages: number[] = [];
  const fetcher: typeof fetch = async input => {
    const page = Number(new URL(String(input)).searchParams.get("page"));
    requestedPages.push(page);
    if (page < 3) return new Response(JSON.stringify({ data: fullPage, error: null }), { status: 200 });
    return new Response("rate limited", { status: 429 });
  };
  await assertRejects(() => fetchBigBallsSeason("test-key", fetcher, 5, 2026));
  assertEquals(requestedPages, [1, 2, 3]);
});

Deno.test("season pagination fails closed when page three times out", async () => {
  const fullPage = Array.from({ length: 200 }, (_, index) => ({
    id: "timeout-page-match-" + index,
    sport: "football",
    league: "Serie A",
    home: { name: "Home" },
    away: { name: "Away" },
    kickoff_utc: "2026-12-20T19:45:00.000Z",
    status: "finished",
    round: "Regular Season - 16",
  }));
  const requestedPages: number[] = [];
  const fetcher: typeof fetch = async input => {
    const page = Number(new URL(String(input)).searchParams.get("page"));
    requestedPages.push(page);
    if (page < 3) return new Response(JSON.stringify({ data: fullPage, error: null }), { status: 200 });
    throw new DOMException("The operation timed out", "TimeoutError");
  };
  await assertRejects(() => fetchBigBallsSeason("test-key", fetcher, 5, 2026));
  assertEquals(requestedPages, [1, 2, 3]);
});
