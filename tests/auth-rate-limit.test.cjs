'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const auth = fs.readFileSync(path.join(root, 'supabase', 'functions', 'derby-auth', 'index.ts'), 'utf8');
const limiter = fs.readFileSync(path.join(root, 'supabase', 'functions', 'derby-auth', 'rate_limit.ts'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261226000100_login_rate_limits.sql'), 'utf8');

test('all three login flows pass through the limiter before comparing credentials', () => {
  assert.match(auth, /body\.action==="login" \|\| body\.action==="participant_login" \|\| body\.action==="admin_login"/);
  const limiterIndex = auth.indexOf('enforceLoginRateLimit(req, body.action, secret, db)');
  const compareIndex = auth.indexOf('safeCodeEqual(body.code,expected)');
  assert.ok(limiterIndex >= 0 && compareIndex > limiterIndex);
  assert.equal((auth.match(/safeCodeEqual\(body\.code,expected\)/g) || []).length, 3);
});

test('blocked attempts return HTTP 429 and Retry-After while limiter outages fail closed', () => {
  assert.match(auth, /respond\([\s\S]*?429[\s\S]*?"Retry-After"/);
  assert.match(auth, /Protezione accesso temporaneamente non disponibile/);
  assert.match(auth, /enforceLoginRateLimit/);
});

test('the limiter stores only HMAC fingerprints, never raw IP addresses or access codes', () => {
  assert.match(limiter, /crypto\.subtle\.sign\([\s\S]*?"HMAC"/);
  assert.match(limiter, /p_fingerprint: fingerprint/);
  assert.doesNotMatch(limiter, /body\.code|DERBY_ACCESS_CODE|DERBY_ADMIN_CODE/);
  assert.match(migration, /fingerprint text primary key/);
  assert.match(migration, /alter table public\.login_rate_limits enable row level security/);
  assert.match(migration, /revoke all on function public\.claim_login_attempt[\s\S]*?from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.claim_login_attempt[\s\S]*?to service_role/);
});

test('the global and per-flow windows are explicit and the administrator threshold is stricter', () => {
  assert.match(limiter, /\{ scope: "all", limit: 30 \}/);
  assert.match(limiter, /action === "admin_login" \? 5 : 10/);
  assert.match(limiter, /p_window_seconds: 900/);
  assert.match(limiter, /p_block_seconds: 900/);
});
