import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isBigBallsMatchesPayload, normalizeBigBallsMatch, normalizeBigBallsMatches } from "./bigballs.ts";

const sample = {
  id: "650e5ad2-24ce-4b56-a14d-0f3e79b7fcc6",
  sport: "football",
  league: "Serie A",
  home: { name: "Atalanta", short_name: "ATA", logo_url: "https://example.test/ata.png" },
  away: { name: "Napoli", short_name: "NAP", logo_url: "https://example.test/nap.png" },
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

Deno.test("maps a documented Serie A match to the Derby fixture contract", () => {
  const result = normalizeBigBallsMatch(sample);
  assertEquals(result?.home.name, "Atalanta");
  assertEquals(result?.away.name, "Napoli");
  assertEquals(result?.goals, { home: 2, away: 2 });
  assertEquals(result?.status.short, "FT");
  assertEquals(result?.league.round, "Regular Season - 16");
  assertEquals(result?.date, "2026-12-20T19:45:00.000Z");
  assertEquals(Number.isSafeInteger(result?.id), true);
  assertEquals((result?.id ?? 0) > 0, true);
});

Deno.test("generates stable integer IDs from provider UUIDs", () => {
  assertEquals(normalizeBigBallsMatch(sample)?.id, normalizeBigBallsMatch(sample)?.id);
  assertEquals(normalizeBigBallsMatch({ ...sample, id: "another-uuid" })?.id === normalizeBigBallsMatch(sample)?.id, false);
});

Deno.test("maps score, status, and logos from alternate documented live envelope", () => {
  const result = normalizeBigBallsMatch({
    ...sample,
    status: "live",
    score: null,
    scores: { value: { home: 1, away: 0 } },
  });
  assertEquals(result?.goals, { home: 1, away: 0 });
  assertEquals(result?.status.short, "1H");
  assertEquals(result?.home.logo, "https://example.test/ata.png");
});

Deno.test("rejects malformed rows and malformed non-empty payloads", () => {
  assertEquals(normalizeBigBallsMatch({ ...sample, kickoff_utc: "not-a-date" }), null);
  assertEquals(normalizeBigBallsMatch({ ...sample, home: { name: "" } }), null);
  assertEquals(normalizeBigBallsMatches({ data: [{ id: "bad" }] }), null);
});

Deno.test("keeps a valid empty match list distinct from malformed data", () => {
  assertEquals(normalizeBigBallsMatches({ data: [], error: null }), []);
  assertEquals(normalizeBigBallsMatches({ data: [{ ...sample }] })?.length, 1);
});
