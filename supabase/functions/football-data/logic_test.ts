import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isCacheFresh, isIsoDate, isValidDateRange, isValidRound, staleFallback } from "./logic.ts";

Deno.test("accepts only real ISO calendar dates", () => {
  assertEquals(isIsoDate("2026-12-23"), true);
  assertEquals(isIsoDate("2027-02-29"), false);
  assertEquals(isIsoDate("2026-13-01"), false);
  assertEquals(isIsoDate("23/12/2026"), false);
  assertEquals(isIsoDate(null), false);
});

Deno.test("cache is fresh only strictly before its expiry", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  assertEquals(isCacheFresh({ expires_at: "2026-12-31T12:00:01Z" }, now), true);
  assertEquals(isCacheFresh({ expires_at: "2026-12-31T12:00:00Z" }, now), false);
  assertEquals(isCacheFresh({ expires_at: "invalid" }, now), false);
  assertEquals(isCacheFresh({}, now), false);
  assertEquals(isCacheFresh(null, now), false);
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

Deno.test("stale data preserves supplied payload but never claims freshness", () => {
  assertEquals(staleFallback({ payload: { results: [] } }, "provider_unavailable"), {
    data: { results: [] }, cache: { hit: true, stale: true, fetched_at: null },
    provider_error: "provider_unavailable",
  });
  assertEquals(staleFallback({}, "missing"), null);
});

// Big Balls envelope and fixture normalization are covered by bigballs_test.ts.
// Obsolete API-Football cases remain recoverable in the Git history.
Deno.test("accepts Serie A regular-season round filters", () => {
  assertEquals(isValidRound("Regular Season - 17"), true);
  assertEquals(isValidRound("Regular Season - 38"), true);
  assertEquals(isValidRound("Regular Season - 0"), false);
  assertEquals(isValidRound("Regular Season - 39"), false);
  assertEquals(isValidRound("Cup - 17"), false);
});
