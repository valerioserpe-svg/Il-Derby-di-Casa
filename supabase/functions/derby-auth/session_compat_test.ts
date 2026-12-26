import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { canUseVolanteSession } from "./volante.ts";

Deno.test("shared player session can submit for either selected participant", () => {
  assertEquals(canUseVolanteSession("player", null, "v", "1"), true);
  assertEquals(canUseVolanteSession("player", null, "c", "X"), true);
});

Deno.test("legacy participant sessions remain bound to their original participant", () => {
  assertEquals(canUseVolanteSession("player", "v", "v", "1"), true);
  assertEquals(canUseVolanteSession("player", "v", "c", "1"), false);
  assertEquals(canUseVolanteSession("player", "c", "c", "2"), true);
  assertEquals(canUseVolanteSession("player", "c", "v", "2"), false);
});

Deno.test("admin and malformed participant or pick are rejected", () => {
  assertEquals(canUseVolanteSession("admin", null, "v", "1"), false);
  assertEquals(canUseVolanteSession("player", null, "x", "1"), false);
  assertEquals(canUseVolanteSession("player", null, "v", "draw"), false);
  assertEquals(canUseVolanteSession("player", "intruder", "v", "1"), false);
});
