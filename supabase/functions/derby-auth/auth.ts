export async function safeCodeEqual(input: unknown, expected: string): Promise<boolean> {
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