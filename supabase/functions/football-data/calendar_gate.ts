import { matchCalendar } from "./calendar_preview.ts";
import type { BigBallsMatch } from "./bigballs.ts";

// Populate only by reviewed change after project and match verification.
export type Approval = {
  url: string;
  revision: string;
  pins: ReadonlyMap<string, string>;
};
export const approvedTest: Approval | undefined = undefined;

export function calendarView(rows: BigBallsMatch[], pins: Approval["pins"]) {
  const matches = matchCalendar(rows, 2026, 17, pins);
  return matches.map((f) => {
    if (pins.get(f.home.name + "-" + f.away.name) !== f.source_id) {
      throw Error("unverified fixture");
    }
    return {
      id: f.id,
      source_id: f.source_id,
      home: f.home.name,
      away: f.away.name,
      date: f.date,
      status: f.status.short,
      display_score: f.goals,
    };
  });
}
export function cacheRows(rows: BigBallsMatch[], pins: Approval["pins"]) {
  const valid = calendarView(rows, pins);
  return valid.map((f) => ({
    id: f.source_id,
    home: { name: f.home },
    away: { name: f.away },
    kickoff_utc: f.date,
    status: rows.find((r) => r.id === f.source_id)?.status,
    score: f.display_score,
  }));
}
