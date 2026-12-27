import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { checkVolanteUse, kickoffTimestamp } from "./volante.ts";

const kickoff = kickoffTimestamp("01/01 19:45")!;
const match = { id: 7, time: "01/01 19:45", rh: "", ra: "" };
const nowLive = kickoff + 60_000;

Deno.test("resolves the January kickoff in the Rome timezone", () => {
  assertEquals(kickoff, Date.parse("2027-01-01T18:45:00.000Z"));
});

Deno.test("rejects malformed or impossible kickoff dates", () => {
  assertEquals(kickoffTimestamp("31/02 19:45"), null);
  assertEquals(kickoffTimestamp("01/13 19:45"), null);
  assertEquals(kickoffTimestamp("01/01 24:00"), null);
  assertEquals(kickoffTimestamp(null), null);
});

Deno.test("does not allow a bonus before kickoff", () => {
  assertEquals(checkVolanteUse(match, "v", null, 16, kickoff - 1).allowed, false);
});

Deno.test("allows a live match and reports the two available uses", () => {
  assertEquals(checkVolanteUse(match, "v", null, 16, nowLive), { allowed: true, remaining: 2 });
});

Deno.test("allows the second use but rejects a third use", () => {
  const current = { day: 16, uses: { v: [{ matchId: 5 }, { matchId: 6 }], c: [] } };
  assertEquals(checkVolanteUse(match, "v", { day: 16, uses: { v: [{ matchId: 5 }], c: [] } }, 16, nowLive), {
    allowed: true, remaining: 1,
  });
  assertEquals(checkVolanteUse(match, "v", current, 16, nowLive), {
    allowed: false, status: 409, message: "Utilizzi esauriti o già usati su questa partita",
  });
});

Deno.test("rejects a second use on the same match", () => {
  assertEquals(checkVolanteUse(match, "v", { day: 16, uses: { v: [{ matchId: 7 }], c: [] } }, 16, nowLive).allowed, false);
});

Deno.test("resets use count when the active matchday changes", () => {
  assertEquals(checkVolanteUse(match, "v", { day: 15, uses: { v: [{ matchId: 1 }, { matchId: 2 }], c: [] } }, 16, nowLive), {
    allowed: true, remaining: 2,
  });
});

Deno.test("rejects a match with both real scores present", () => {
  assertEquals(checkVolanteUse({ ...match, rh: "0", ra: "0" }, "v", null, 16, nowLive).allowed, false);
});
