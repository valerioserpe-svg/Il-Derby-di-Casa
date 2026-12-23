const ROOM = "derby-casa-2627";
async function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
}
const unb64 = (value: string) => Uint8Array.from(
  atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)),
  c => c.charCodeAt(0),
);
export async function validSession(token: string, secret: string): Promise<boolean> {
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return false;
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64(signature), new TextEncoder().encode(payload));
    if (!valid) return false;
    const claims = JSON.parse(new TextDecoder().decode(unb64(payload)));
    return claims.room === ROOM && Number.isFinite(claims.exp) && claims.exp > Date.now() / 1000
      && (claims.role === "player" || claims.role === "admin")
      && (claims.participant === null || claims.participant === "v" || claims.participant === "c");
  } catch { return false; }
}
export function isValidDateRange(from: unknown, to: unknown): boolean {
  const validDate = (value: unknown) => {
    if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
    const parsed = new Date(value + "T00:00:00.000Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
  };
  if (!validDate(from) || !validDate(to)) return false;
  const days = (Date.parse(String(to) + "T00:00:00.000Z") - Date.parse(String(from) + "T00:00:00.000Z")) / 86400000;
  return days >= 0 && days <= 6;
}
