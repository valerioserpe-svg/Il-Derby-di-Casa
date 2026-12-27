'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const migrationPath = path.join(
  root,
  'supabase/migrations/20261224130511_restrict_rls_auto_enable_rpc_execution.sql',
);
const migration = fs.readFileSync(migrationPath, 'utf8');

test('restored migration removes client EXECUTE on the RLS DDL trigger function', () => {
  assert.match(
    migration,
    /revoke\s+execute\s+on\s+function\s+public\.rls_auto_enable\(\)\s+from\s+public\s*,\s*anon\s*,\s*authenticated\s*;/i,
  );
  assert.doesNotMatch(migration, /grant\s+execute/i);
});

test('restored migration preserves the event trigger that automatically enables RLS', () => {
  assert.doesNotMatch(migration, /drop\s+event\s+trigger|drop\s+trigger|disable\s+trigger/i);
});
