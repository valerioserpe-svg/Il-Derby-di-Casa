import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validSession } from "./test_helpers.ts";

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("=", "").replaceAll("+", "-").replaceAll("/", "_");

async function makeToken(secret: string, claims: Record<string, unknown>) {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return payload + "." + toBase64Url(signature);
}

const secret = "local-test-secret-only-not-a-real-credential";
const base = { room: "derby-casa-2627", role: "player", participant: null, exp: Math.floor(Date.now() / 1000) + 3600 };

Deno.test("accepts a correctly signed Derby shared session", async () => {
  const token = await makeToken(secret, base);
  assertEquals(await validSession(token, secret), true);
});

Deno.test("rejects forged, altered, expired or malformed Derby sessions", async () => {
  const token = await makeToken(secret, base);
  const [payload, signature] = token.split(".");
  // Change the first Base64URL character so the decoded signature bytes definitely change.
  // Mutating only the final character may preserve the same bytes via unused padding bits.
  const altered = payload + "." + (signature[0] === "A" ? "B" : "A") + signature.slice(1);
  assertEquals(await validSession(altered, secret), false);
  assertEquals(await validSession(token, "wrong-secret"), false);
  assertEquals(await validSession(await makeToken(secret, { ...base, room: "other-room" }), secret), false);
  assertEquals(await validSession(await makeToken(secret, { ...base, exp: 1 }), secret), false);
  assertEquals(await validSession(await makeToken(secret, { ...base, participant: "intruder" }), secret), false);
  assertEquals(await validSession("not-a-token", secret), false);
});
