import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

type Participant = "v" | "c";
type Claims = { role: "player" | "admin"; participant: Participant | null };

function canUseVolante(who: Claims, selected: unknown, pick: unknown): boolean {
  const validParticipant = selected === "v" || selected === "c";
  const validPick = pick === "1" || pick === "X" || pick === "2";
  return who.role === "player" && validParticipant &&
    (who.participant === null || selected === who.participant) && validPick;
}

Deno.test("shared legacy player session can submit for either selected participant", () => {
  const shared = { role: "player", participant: null } as const;
  assertEquals(canUseVolante(shared, "v", "1"), true);
  assertEquals(canUseVolante(shared, "c", "X"), true);
});

Deno.test("old participant session keeps its original participant restriction", () => {
  const valerio = { role: "player", participant: "v" } as const;
  const clarissa = { role: "player", participant: "c" } as const;
  assertEquals(canUseVolante(valerio, "v", "1"), true);
  assertEquals(canUseVolante(valerio, "c", "1"), false);
  assertEquals(canUseVolante(clarissa, "c", "2"), true);
  assertEquals(canUseVolante(clarissa, "v", "2"), false);
});

Deno.test("admin, invalid participant and invalid pick cannot submit a bonus", () => {
  assertEquals(canUseVolante({ role: "admin", participant: null }, "v", "1"), false);
  assertEquals(canUseVolante({ role: "player", participant: null }, "x", "1"), false);
  assertEquals(canUseVolante({ role: "player", participant: null }, "v", "draw"), false);
});
