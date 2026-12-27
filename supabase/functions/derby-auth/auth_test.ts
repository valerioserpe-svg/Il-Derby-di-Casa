import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { safeCodeEqual } from "./auth.ts";

Deno.test("code comparator accepts exact matches only", async () => {
  assertEquals(await safeCodeEqual("correct-code", "correct-code"), true);
  assertEquals(await safeCodeEqual("wrong-code", "correct-code"), false);
  assertEquals(await safeCodeEqual("correct-code-extra", "correct-code"), false);
  assertEquals(await safeCodeEqual(null, "correct-code"), false);
  assertEquals(await safeCodeEqual(123, "123"), false);
  assertEquals(await safeCodeEqual("", "correct-code"), false);
});
