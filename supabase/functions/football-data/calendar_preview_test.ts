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
  for (const value of [0, "1", undefined]) {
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
