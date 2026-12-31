import {
  type BigBallsMatch,
  fetchBigBallsSeason,
  normalizeBigBallsMatch,
  type NormalizedFixture,
} from "./bigballs.ts";
import { days } from "./lega_2026.ts";

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("calendar_unverified");
}
export function validate(schedule: readonly string[]) {
  const index = new Map<string, number>();
  const clubs = new Set(schedule[0]?.split(/[- ]/));
  check(schedule.length === 38 && clubs.size === 20);
  for (const [i, line] of schedule.entries()) {
    const pairs = line.split(" ");
    check(pairs.length === 10 && new Set(line.split(/[- ]/)).size === 20);
    for (const key of pairs) {
      const parts = key.split("-");
      check(
        parts.length === 2 && parts.every((c) => c && clubs.has(c)) &&
          !index.has(key),
      );
      index.set(key, i + 1);
    }
  }
  return index;
}
const rounds = validate(days);
const aliases = new Map(days[0].split(/[- ]/).map((c) => [c, c]));
aliases.set("Internazionale", "Inter");
// Observed verbatim in Big Balls authenticated G17 date-filtered payloads.
aliases.set("Inter Milan", "Inter");
aliases.set("AC Milan", "Milan");
aliases.set("AS Roma", "Roma");
aliases.set("Como 1907", "Como");
aliases.set("Venezia FC", "Venezia");

export function matchCalendar(
  rows: (BigBallsMatch & { season?: number })[],
  season: number,
  day: number,
  pinned: ReadonlyMap<string, string> = new Map(),
) {
  check(season === 2026 && Number.isInteger(day) && day >= 1 && day <= 38);
  const seen = new Set<string>(),
    ids = new Set<number>(),
    result: NormalizedFixture[] = [];
  const reverse = new Map([...pinned].map(([key, id]) => [id, key]));
  check(reverse.size === pinned.size);
  for (const row of rows) {
    check(
      row && (row.season === undefined || row.season === season) &&
        (!("sport" in row) || row.sport === "football") &&
        (!("league" in row) || row.league === "seriea" ||
          row.league === "Serie A"),
    );
    const id = row.id;
    check(
      typeof id === "string" &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
          .test(id),
    );
    const home = aliases.get(row.home?.name ?? ""),
      away = aliases.get(row.away?.name ?? "");
    const key = home + "-" + away, assigned = rounds.get(key);
    check(home && away && assigned && !seen.has(key));
    check(
      (!pinned.has(key) || pinned.get(key) === id) &&
        (!reverse.has(id) || reverse.get(id) === key),
    );
    const round = "Regular Season - " + assigned;
    check(row.round == null || row.round === round);
    seen.add(key);
    const fixture = normalizeBigBallsMatch({ ...row, round }, season);
    check(fixture && !ids.has(fixture.id));
    ids.add(fixture.id);
    fixture.home.name = home;
    fixture.away.name = away;
    if (fixture.status.short !== "FT") {
      fixture.fulltime = { home: null, away: null };
    }
    if (assigned === day) result.push(fixture);
  }
  check(result.length === 10);
  return result;
}

// Inject the list transport. No credentials, storage or detail fallback.
export async function preview(day: number, transport: typeof fetch) {
  return matchCalendar(
    await fetchBigBallsSeason("", transport, 2, 2026),
    2026,
    day,
  );
}
export function propose(
  f: NormalizedFixture,
  saved: { source_id: string; home: unknown; away: unknown },
  official: boolean,
) {
  const empty = (v: unknown) => v === null || v === "";
  const { home, away } = f.fulltime;
  if (
    official !== true || saved.source_id !== f.source_id ||
    !empty(saved.home) || !empty(saved.away) || f.status.short !== "FT" ||
    home === null || away === null || !Number.isSafeInteger(home) ||
    !Number.isSafeInteger(away) || home < 0 || away < 0
  ) return null;
  return { home, away };
}
export function liveInterval(minutes: number, used: number) {
  if (
    !Number.isInteger(used) || used < 0 || used >= 68 ||
    !Number.isFinite(minutes) || minutes <= 0
  ) return null;
  return Math.max(1, Math.ceil(minutes / (68 - used)));
}
