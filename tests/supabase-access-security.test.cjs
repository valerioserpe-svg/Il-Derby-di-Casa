'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('quota RPC stays in the schema used by the Edge Function and is service-role only', () => {
  const migration = read('supabase/migrations/20261224092512_restore_quota_rpc_public_service_role.sql');
  const edge = read('supabase/functions/football-data/index.ts');
  assert.match(migration, /set schema public/i);
  assert.match(migration, /revoke all on function public\.claim_football_api_request\(integer, integer\) from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.claim_football_api_request\(integer, integer\) to service_role/i);
  assert.match(edge, /\.rpc\(["']claim_football_api_request["']/);
});

test('shared Derby state is accessible only through the trusted Edge Function service role', () => {
  const migration = read('supabase/migrations/20261224092658_lock_derby_state_to_service_role.sql');
  const sync = read('sync.js');
  assert.match(migration, /drop policy if exists derby_state_all/i);
  assert.match(migration, /revoke all on table public\.derby_state from public, anon, authenticated, service_role/i);
  assert.match(migration, /grant select, insert, update on table public\.derby_state to service_role/i);
  assert.match(sync, /\/functions\/v1\/derby-auth/);
  assert.doesNotMatch(sync, /\/rest\/v1\/derby_state/);
});

test('football provider secrets and service-role key are never embedded in the browser app', () => {
  const browserFiles = ['index.html', 'app.js', 'sync.js', 'config.js'];
  for (const file of browserFiles) {
    const source = read(file);
    // Reject actual key material or assignments, not the safe prefix guard
    // in sync.js that deliberately refuses sb_secret_ keys in the browser.
    assert.doesNotMatch(source, /sb_secret_[A-Za-z0-9_-]{20,}/);
    assert.doesNotMatch(source, /(?:API_FOOTBALL_KEY|SUPABASE_SERVICE_ROLE_KEY)\\s*[:=]\\s*['"][^'"]{12,}['"]/);
  }
  assert.match(read('sync.js'), /key\\.startsWith\\('sb_secret_'\\)/);
});
