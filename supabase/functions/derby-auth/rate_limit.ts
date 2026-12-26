export type LoginAction = "login" | "participant_login" | "admin_login";

type RpcClient = {
  rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: any; error: unknown }>;
};

export function clientIp(request: Request): string | null {
  const cloudflare = request.headers.get("cf-connecting-ip")?.trim();
  if (cloudflare) return cloudflare;
  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) return null;
  const candidates = forwarded.split(",").map(value => value.trim()).filter(Boolean);
  return candidates.at(-1) ?? null;
}

export async function loginRateLimitFingerprint(secret: string, scope: string, ip: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode("derby-login-rate-limit:v1:" + scope + ":" + ip),
  ));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function enforceLoginRateLimit(
  request: Request,
  action: LoginAction,
  secret: string,
  db: RpcClient,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const ip = clientIp(request);
  if (!ip) throw new Error("Client address unavailable");

  const scopes = [
    { scope: "all", limit: 30 },
    { scope: action, limit: action === "admin_login" ? 5 : 10 },
  ];
  for (const item of scopes) {
    const fingerprint = await loginRateLimitFingerprint(secret, item.scope, ip);
    const { data, error } = await db.rpc("claim_login_attempt", {
      p_fingerprint: fingerprint,
      p_limit: item.limit,
      p_window_seconds: 900,
      p_block_seconds: 900,
    });
    if (error || !data || typeof data.allowed !== "boolean") {
      throw new Error("Login rate limiter RPC failed");
    }
    if (!data.allowed) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Number(data.retry_after_seconds) || 900) };
    }
  }
  return { allowed: true, retryAfterSeconds: 0 };
}
