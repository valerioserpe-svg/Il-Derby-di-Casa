import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

async function safeCodeEqual(input: unknown, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const actualBytes = encoder.encode(typeof input === "string" ? input : "");
  const expectedBytes = encoder.encode(expected);
  const [actualDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest("SHA-256", actualBytes),
    crypto.subtle.digest("SHA-256", expectedBytes),
  ]);
  const actual = new Uint8Array(actualDigest), wanted = new Uint8Array(expectedDigest);
  let diff = typeof input === "string" && actualBytes.length === expectedBytes.length ? 0 : 1;
  for (let i = 0; i < wanted.length; i++) diff |= actual[i] ^ wanted[i];
  return diff === 0;
}

Deno.test("code comparator accepts exact matches only", async () => {
  assertEquals(await safeCodeEqual("correct-code", "correct-code"), true);
  assertEquals(await safeCodeEqual("wrong-code", "correct-code"), false);
  assertEquals(await safeCodeEqual("correct-code-extra", "correct-code"), false);
  assertEquals(await safeCodeEqual(null, "correct-code"), false);
  assertEquals(await safeCodeEqual(123, "123"), false);
  assertEquals(await safeCodeEqual("", "correct-code"), false);
});
