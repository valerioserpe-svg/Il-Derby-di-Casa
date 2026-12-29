import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { fetchBigBallsSeason } from "./bigballs.ts";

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

for (const failure of [
  { name: "HTTP 429", response: () => new Response("rate limited", { status: 429 }) },
  { name: "timeout", response: null },
] as const) {
  Deno.test(`season pagination fails closed when page three returns ${failure.name}`, async () => {
    const requestedPages: number[] = [];
    const fetcher: typeof fetch = async input => {
      const page = Number(new URL(String(input)).searchParams.get("page"));
      requestedPages.push(page);
      if (page < 3) {
        return new Response(JSON.stringify({ data: fullPage, error: null }), { status: 200 });
      }
      if (failure.response) return failure.response();
      throw new DOMException("The operation timed out", "TimeoutError");
    };

    await assertRejects(() => fetchBigBallsSeason("test-key", fetcher, 5, 2026));
    assertEquals(requestedPages, [1, 2, 3]);
  });
}
