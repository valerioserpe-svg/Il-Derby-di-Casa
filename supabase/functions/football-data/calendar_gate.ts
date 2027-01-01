import { matchCalendar } from "./calendar_preview.ts";
import type { BigBallsMatch } from "./bigballs.ts";

// Populate only by reviewed change after project and match verification.
export type Approval = {
  url: string;
  revision: string;
  pins: ReadonlyMap<string, string>;
};
// Source: official Lega G17 manifest and authenticated Big Balls date-filtered
// responses on 2026-12-31 (5+5, all round null). These are provider fixture
// identifiers, not credentials. Candidate remains UNAPPROVED until the
// season-list and live TEST release gates are reviewed.
export const verifiedG17TestCandidate: Approval = {
  url: "https://zpzoneiujrmffibwefwv.supabase.co",
  revision: "g17-pins-20261231-r1",
  pins: new Map([
    ["Monza-Milan", "31f92a57-8c38-4e48-a3ef-3ec6c7365b70"],
    ["Roma-Frosinone", "bb1f917d-9e57-4677-81c9-ca88198f36db"],
    ["Fiorentina-Lazio", "793f0679-6388-4b70-9026-04f64bb5d4b9"],
    ["Torino-Venezia", "8c68da49-2853-4384-9cf2-6d3aeb7313eb"],
    ["Cagliari-Genoa", "7b50ef39-ad22-4402-9551-b8578b51a7a2"],
    ["Bologna-Juventus", "05e843ae-2495-47bc-86b9-0409b3ef320b"],
    ["Parma-Napoli", "990f752a-5ab6-45c3-bebd-96177e19ef3d"],
    ["Como-Lecce", "87aa663c-1ac0-4ec7-9ba4-f59c098bd206"],
    ["Udinese-Atalanta", "b773639c-2d1a-4029-b613-4c2e3121e6fb"],
    ["Inter-Sassuolo", "d9decf75-2213-412f-b81a-4250ab9a3087"],
  ]),
};
// Deliberate fail-closed gate: evidence does not authorize deployment.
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

// Provider metadata describes the list response, not the age of a score.
export function provenance(
  pages: { meta_source: string | null; meta_cached: boolean | null }[],
) {
  const source = pages[0]?.meta_source;
  return {
    provider_source: (source === "stored" || source === "live") &&
        pages.every((p) => p.meta_source === source)
      ? source
      : "unknown",
    provider_cached: pages.some((p) => p.meta_cached === true)
      ? true
      : pages.length && pages.every((p) => p.meta_cached === false)
      ? false
      : null,
    live_verified: false,
  };
}

export function previewData(
  payload: {
    rows: BigBallsMatch[];
    provider_source: string;
    provider_cached: boolean | null;
  },
  pins: Approval["pins"],
) {
  if (!Array.isArray(payload.rows) || payload.rows.length !== 10) {
    throw Error("invalid preview");
  }
  return {
    preview: calendarView(payload.rows, pins),
    informational_only: true,
    ...provenance([{
      meta_source: payload.provider_source,
      meta_cached: payload.provider_cached,
    }]),
  };
}
