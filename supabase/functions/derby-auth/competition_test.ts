import { canCloseSupercoppa } from "./competition.ts";

const validCup = () => ({
  esito90: { v: "", c: "", r: "2" },
  scarto90: { v: "", c: "", r: "-1" },
  extra: { v: "", c: "", r: "No" },
  winner: { v: "", c: "", r: "Lazio" },
});

Deno.test("accepts the four stored outcomes for Inter 1–2 Lazio", () => {
  if (!canCloseSupercoppa(validCup())) throw new Error("Expected valid Inter 1–2 Lazio outcomes to pass");
});

Deno.test("accepts the stored decimal representation of a one-goal Lazio win", () => {
  const cup = validCup();
  cup.scarto90.r = "-1.0";
  if (!canCloseSupercoppa(cup)) throw new Error("Expected -1.0 to pass");
});

Deno.test("rejects a missing competition or malformed payload", () => {
  for (const value of [null, undefined, [], {}, "supercoppa"]) {
    if (canCloseSupercoppa(value)) throw new Error("Malformed payload unexpectedly accepted");
  }
});

Deno.test("rejects any missing real-result field", () => {
  for (const key of ["esito90", "scarto90", "extra", "winner"] as const) {
    const cup = validCup();
    cup[key].r = "";
    if (canCloseSupercoppa(cup)) throw new Error("Missing field unexpectedly accepted: " + key);
  }
});

Deno.test("rejects wrong full-time outcome", () => {
  for (const value of ["1", "X", ""]) {
    const cup = validCup();
    cup.esito90.r = value;
    if (canCloseSupercoppa(cup)) throw new Error("Wrong outcome unexpectedly accepted: " + value);
  }
});

Deno.test("rejects wrong goal difference", () => {
  for (const value of ["0", "1", "-2", "-1.00", ""]) {
    const cup = validCup();
    cup.scarto90.r = value;
    if (canCloseSupercoppa(cup)) throw new Error("Wrong goal difference unexpectedly accepted: " + value);
  }
});

Deno.test("rejects extra time or penalty shootout", () => {
  const cup = validCup();
  cup.extra.r = "Sì";
  if (canCloseSupercoppa(cup)) throw new Error("Extra time unexpectedly accepted");
});

Deno.test("rejects a different winner", () => {
  const cup = validCup();
  cup.winner.r = "Inter";
  if (canCloseSupercoppa(cup)) throw new Error("Wrong winner unexpectedly accepted");
});

Deno.test("does not mutate the supplied state", () => {
  const cup = validCup();
  const before = JSON.stringify(cup);
  canCloseSupercoppa(cup);
  if (JSON.stringify(cup) !== before) throw new Error("Validator mutated the source state");
});
