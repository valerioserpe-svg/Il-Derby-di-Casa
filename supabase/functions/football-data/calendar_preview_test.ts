import { approvedTest, verifiedG17TestCandidate, calendarView } from "./calendar_gate.ts";
import { days } from "./lega_2026.ts";
import {
  liveInterval,
  matchCalendar,
  preview,
  propose,
  validate,
} from "./calendar_preview.ts";
function ok(x: unknown) {
  if (!x) throw Error("unexpected result");
}
function fixtures(line: string) {
  return line.split(" ").map((pair, i) => {
    const [home, away] = pair.split("-");
    return {
      id: "11111111-1111-4111-8111-" + String(i).padStart(12, "0"),
      home: { name: home },
      away: { name: away },
      kickoff_utc: "2027-01-03T12:00Z",
      status: "live",
      score: { home: 0, away: 1 },
    };
  });
}
const rows = fixtures(
  "Cagliari-Genoa Fiorentina-Lazio Torino-Venezia Roma-Frosinone Monza-Milan Inter-Sassuolo Como-Lecce Udinese-Atalanta Parma-Napoli Bologna-Juventus",
);
const [a, ...rest] = rows;
Deno.test("38 giornate, G17 indipendente, due pagine senza detail", async () => {
  ok(validate(days).size === 380);
  const all = fixtures(days.join(" "));
  let calls = 0;
  const result = await preview(17, (input) => {
    const url = new URL(String(input));
    ok(
      url.pathname === "/v1/matches" &&
        url.searchParams.get("season") === "2026" &&
        url.searchParams.get("page") === String(++calls),
    );
    return Promise.resolve(
      Response.json({ data: all.slice((calls - 1) * 200, calls * 200) }),
    );
  });
  ok(
    calls === 2 && result.length === 10 &&
      matchCalendar(rows, 2026, 17).length === 10,
  );
});
for (
  const [name, change] of Object.entries({
    duplicate: [...rows, a],
    missing: rest,
    unknown: [{ ...a, home: { name: "FC" } }, ...rest],
    reversed: [{ ...a, home: a.away, away: a.home }, ...rest],
    conflict: [{ ...a, round: "Regular Season - 18" }, ...rest],
    season: [{ ...a, season: 2025 }, ...rest],
    reused: [{ ...a, id: rest[0].id }, ...rest],
    invalid: [{ ...a, id: "legacy" }, ...rest],
    team: [{ ...a, home: rest[0].home }, ...rest],
  })
) {
  Deno.test(name, () => {
    try {
      matchCalendar(change, 2026, 17);
    } catch (e) {
      if (e instanceof Error && e.message === "calendar_unverified") return;
      throw e;
    }
    throw Error("unsafe import");
  });
}
Deno.test("rinvio", () => {
  const [f] = matchCalendar(
    [{ ...a, status: "postponed", kickoff_utc: "2027-04-04T14:00Z" }, ...rest],
    2026,
    17,
    new Map([["Cagliari-Genoa", a.id]]),
  );
  ok(
    f.status.short === "PST" && f.league.round === "Regular Season - 17" &&
      f.date.startsWith("2027-04"),
  );
});
Deno.test("solo finale ufficiale e campi entrambi vuoti", () => {
  const saved = { source_id: a.id, home: "", away: null };
  const [live] = matchCalendar(rows, 2026, 17);
  ok(
    live.goals.away === 1 && live.fulltime.away === null &&
      !propose(live, saved, true),
  );
  const [f] = matchCalendar([{ ...a, status: "finished" }, ...rest], 2026, 17);
  ok(!propose(f, saved, false) && propose(f, saved, true)?.home === 0);
  for (const value of [0, "0", "1", undefined]) {
    ok(!propose(f, { ...saved, home: value, away: value }, true));
    ok(
      !propose(f, { ...saved, home: value }, true) &&
        !propose(f, { ...saved, away: value }, true),
    );
  }
});
Deno.test("riserva finali", () =>
  ok(
    liveInterval(300, 8) === 5 && liveInterval(20, 68) === null &&
      liveInterval(1, 0) === 1,
  ));

// Minimal fixture rows: public teams, schedule, status and match identifiers.
const providerG17 = [
  { sport: "football", league: "Serie A", id: "31f92a57-8c38-4e48-a3ef-3ec6c7365b70", home: { name: "Monza" }, away: { name: "AC Milan" }, kickoff_utc: "2027-01-02T19:45:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "bb1f917d-9e57-4677-81c9-ca88198f36db", home: { name: "AS Roma" }, away: { name: "Frosinone" }, kickoff_utc: "2027-01-02T17:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "793f0679-6388-4b70-9026-04f64bb5d4b9", home: { name: "Fiorentina" }, away: { name: "Lazio" }, kickoff_utc: "2027-01-02T14:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "8c68da49-2853-4384-9cf2-6d3aeb7313eb", home: { name: "Torino" }, away: { name: "Venezia FC" }, kickoff_utc: "2027-01-02T14:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "7b50ef39-ad22-4402-9551-b8578b51a7a2", home: { name: "Cagliari" }, away: { name: "Genoa" }, kickoff_utc: "2027-01-02T11:30:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "05e843ae-2495-47bc-86b9-0409b3ef320b", home: { name: "Bologna" }, away: { name: "Juventus" }, kickoff_utc: "2027-01-03T19:45:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "990f752a-5ab6-45c3-bebd-96177e19ef3d", home: { name: "Parma" }, away: { name: "Napoli" }, kickoff_utc: "2027-01-03T17:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "87aa663c-1ac0-4ec7-9ba4-f59c098bd206", home: { name: "Como 1907" }, away: { name: "Lecce" }, kickoff_utc: "2027-01-03T14:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "b773639c-2d1a-4029-b613-4c2e3121e6fb", home: { name: "Udinese" }, away: { name: "Atalanta" }, kickoff_utc: "2027-01-03T14:00:00.000Z", status: "scheduled", score: null, round: null },
  { sport: "football", league: "Serie A", id: "d9decf75-2213-412f-b81a-4250ab9a3087", home: { name: "Inter Milan" }, away: { name: "Sassuolo" }, kickoff_utc: "2027-01-03T11:30:00.000Z", status: "scheduled", score: null, round: null },
];
Deno.test("verified G17 candidate: 10 exact directed pairs, round absent, UI preview only", () => {
  ok(approvedTest === undefined);
  ok(verifiedG17TestCandidate.pins.size === 10);
  const views = calendarView(providerG17, verifiedG17TestCandidate.pins);
  ok(views.length === 10 && views.every(f => f.status === "NS" && f.display_score.home === null && f.display_score.away === null));
  for (const f of views) ok(verifiedG17TestCandidate.pins.get(f.home + "-" + f.away) === f.source_id);
  ok(new Set(views.map(f => f.source_id)).size === 10);
  ok(views.find(f => f.home === "Cagliari")?.date === "2027-01-02T11:30:00.000Z");
});
Deno.test("candidate rejects alias or UUID mismatch and a missing record", () => {
  for (const modified of [
    [{ ...providerG17[0], id: "11111111-1111-4111-8111-111111111111" }, ...providerG17.slice(1)],
    [{ ...providerG17[0], away: { name: "Unrecognized FC" } }, ...providerG17.slice(1)],
    providerG17.slice(1),
  ]) {
    let rejected = false;
    try { calendarView(modified, verifiedG17TestCandidate.pins); } catch { rejected = true; }
    ok(rejected);
  }
});
