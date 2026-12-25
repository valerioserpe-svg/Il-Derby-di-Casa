import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { hasApiFootballErrors, isApiFootballPayload, isIsoDate, isValidDateRange, isValidRound, normalizeFixture, staleFallback } from "./logic.ts";

Deno.test("accepts only real ISO calendar dates", () => {
  assertEquals(isIsoDate("2026-12-23"), true);
  assertEquals(isIsoDate("2027-02-29"), false);
  assertEquals(isIsoDate("2026-13-01"), false);
  assertEquals(isIsoDate("23/12/2026"), false);
  assertEquals(isIsoDate(null), false);
});

Deno.test("normalizes fixture identity, teams, scores and status", () => {
  const value = normalizeFixture({
    fixture: { id: 123, date: "2026-12-23T19:45:00+01:00", status: { short: "FT", long: "Match Finished" } },
    league: { id: 135, name: "Serie A", season: 2026, round: "Regular Season - 17" },
    teams: { home: { id: 487, name: "Lazio" }, away: { id:  489, name: "Roma" } },
    goals: { home: 2, away: 1 },
    score: { halftime: { home: 1, away: 0 }, fulltime: { home: 2, away: 1 } },
  });
  assertEquals(value?.id, 123);
  assertEquals(value?.home.name, "Lazio");
  assertEquals(value?.away.name, "Roma");
  assertEquals(value?.goals, { home: 2, away: 1 });
  assertEquals(value?.status.short, "FT");
});

Deno.test("rejects malformed provider rows", () => {
  assertEquals(normalizeFixture({ fixture: { id: 12 }, teams: { home: { name: "Lazio" } } }), null);
});


Deno.test("accepts a fixture date range of at most seven calendar days", () => {
  assertEquals(isValidDateRange("2026-12-23", "2026-12-29"), true);
  assertEquals(isValidDateRange("2026-12-23", "2026-12-30"), false);
  assertEquals(isValidDateRange("2026-12-24", "2026-12-23"), false);
});


Deno.test("returns the last cached fixture payload as stale when the provider is unavailable", () => {
  const cached = { payload: { results: [{ id: 1 }] }, fetched_at: "2026-12-24T10:00:00.000Z" };
  assertEquals(staleFallback(cached, "network_error"), {
    data: cached.payload,
    cache: { hit: true, stale: true, fetched_at: cached.fetched_at },
    provider_error: "network_error",
  });
});

Deno.test("does not fabricate stale data when no cached payload exists", () => {
  assertEquals(staleFallback(null, "network_error"), null);
  assertEquals(staleFallback({ payload: null }, "invalid_response"), null);
});

Deno.test("accepts valid API-Football envelopes including an empty fixture day", () => {
  assertEquals(isApiFootballPayload({ get: "fixtures", errors: {}, results: 0, response: [] }), true);
  assertEquals(isApiFootballPayload({ errors: null, response: [{ fixture: { id: 1 } }] }), true);
});

Deno.test("rejects malformed or provider-error API-Football envelopes", () => {
  assertEquals(isApiFootballPayload(null), false);
  assertEquals(isApiFootballPayload([]), false);
  assertEquals(isApiFootballPayload({ errors: {}, response: null }), false);
  assertEquals(isApiFootballPayload({ errors: { token: "invalid" }, response: [] }), false);
  assertEquals(isApiFootballPayload({ errors: "Unauthorized", response: [] }), false);
  assertEquals(hasApiFootballErrors({}), false);
  assertEquals(hasApiFootballErrors({ token: "invalid" }), true);
  assertEquals(hasApiFootballErrors("Unauthorized"), true);
});

Deno.test("accepts Serie A regular-season round filters", () => {
  assertEquals(isValidRound("Regular Season - 17"), true);
  assertEquals(isValidRound("Regular Season - 38"), true);
  assertEquals(isValidRound("Regular Season - 0"), false);
  assertEquals(isValidRound("Regular Season - 39"), false);
  assertEquals(isValidRound("Cup - 17"), false);
});
