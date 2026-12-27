import { assertEquals, assertNotEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { clientIp, loginRateLimitFingerprint } from "./rate_limit.ts";

Deno.test("prefers the trusted Cloudflare client address header", () => {
  const request = new Request("https://example.test", {
    headers: { "cf-connecting-ip": "203.0.113.8", "x-forwarded-for": "198.51.100.1, 203.0.113.9" },
  });
  assertEquals(clientIp(request), "203.0.113.8");
});

Deno.test("uses the last forwarded address when the Cloudflare header is absent", () => {
  const request = new Request("https://example.test", {
    headers: { "x-forwarded-for": "198.51.100.1, 203.0.113.9" },
  });
  assertEquals(clientIp(request), "203.0.113.9");
});

Deno.test("returns no address rather than trusting an absent client identity", () => {
  assertEquals(clientIp(new Request("https://example.test")), null);
});

Deno.test("rate-limit fingerprints are stable, opaque, and scoped by action and secret", async () => {
  const first = await loginRateLimitFingerprint("test-secret", "login", "203.0.113.8");
  assertEquals(first, await loginRateLimitFingerprint("test-secret", "login", "203.0.113.8"));
  assertEquals(first.length, 64);
  assertNotEquals(first, await loginRateLimitFingerprint("test-secret", "admin_login", "203.0.113.8"));
  assertNotEquals(first, await loginRateLimitFingerprint("different-secret", "login", "203.0.113.8"));
  assertNotEquals(first, await loginRateLimitFingerprint("test-secret", "login", "203.0.113.9"));
  assertEquals(/^[0-9a-f]{64}$/.test(first), true);
});
