'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'test/app.js'), 'utf8');
const sync = fs.readFileSync(path.join(root, 'test/sync.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'test/index.html'), 'utf8');

test('TEST round-index retry state uses an isolated storage key', () => {
  assert.match(app, /derby-test-football-round-index-pending/);
  assert.doesNotMatch(app, /['"]derby-football-round-index-pending['"]/);
  assert.match(app, /getFootballRoundIndexRetryAt/);
  assert.match(app, /setFootballRoundIndexPending/);
});

test('TEST frontend handles resumable round-index diagnostics', () => {
  for (const diagnostic of [
    'round_index_building',
    'round_index_worker_busy',
    'round_index_daily_budget',
    'round_index_background_unavailable',
    'round_list_metadata_missing',
    'round_metadata_missing'
  ]) {
    assert.ok(app.includes(diagnostic), 'missing handler: ' + diagnostic);
  }
  assert.match(app, /scheduleFootballRoundIndexResume/);
  assert.match(app, /document\.addEventListener\('visibilitychange'/);
});

test('TEST client preserves retry metadata and allows the server operation to finish', () => {
  assert.match(sync, /async footballFixtures[\s\S]*?setTimeout\(\(\) => controller\.abort\(\), 90000\)/);
  assert.match(sync, /const timer = setTimeout\(\(\) => controller\.abort\(\), 15000\)/);
  assert.match(sync, /roundIndexProgress:\s*result\?\.round_index_progress/);
  assert.match(sync, /retryAfter:\s*result\?\.retry_after_seconds/);
});

test('TEST toast exposes accessible status semantics', () => {
  const toast = html.match(/<div id="toast"[^>]*>/)?.[0] || '';
  assert.match(toast, /role="status"/);
  assert.match(toast, /aria-live="polite"/);
  assert.match(toast, /aria-atomic="true"/);
});


test('TEST retry policy bounds attempts and delay', () => {
  assert.match(app, /FOOTBALL_RETRY_MAX_ATTEMPTS\s*=\s*5/);
  assert.match(app, /FOOTBALL_RETRY_MIN_SECONDS\s*=\s*5/);
  assert.match(app, /FOOTBALL_RETRY_MAX_SECONDS\s*=\s*86400/);
  assert.match(app, /FOOTBALL_RATE_LIMIT_MAX_SECONDS\s*=\s*900/);
  assert.match(app, /footballRetryAttempts\s*>=\s*FOOTBALL_RETRY_MAX_ATTEMPTS/);
});

test('TEST pending state is cleared on logout, success and missing round metadata', () => {
  assert.match(app, /function lock\([\s\S]*?setFootballRoundIndexPending\(false\)/);
  assert.match(app, /const response = await client\.footballFixtures[\s\S]*?setFootballRoundIndexPending\(false\)/);
  assert.match(app, /diagnostic === 'round_metadata_missing'[\s\S]*?setFootballRoundIndexPending\(false\)/);
});

test('TEST football fetch is aborted when the client session stops', () => {
  assert.match(sync, /this\.footballRequest = controller/);
  assert.match(sync, /this\.footballRequest\?\.abort\(\)/);
  assert.match(sync, /requestEpoch !== this\.epoch \|\| !this\.active/);
  assert.match(sync, /catch \{[\s\S]*?requestEpoch !== this\.epoch \|\| !this\.active[\s\S]*?Sessione terminata/);
});
