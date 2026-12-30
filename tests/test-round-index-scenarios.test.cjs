'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'test/app.js'), 'utf8');
const sync = fs.readFileSync(path.join(root, 'test/sync.js'), 'utf8');

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'function ' + name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed function ' + name);
}

function retryHarness() {
  const timers = [];
  const statuses = [];
  const pending = [];
  const functionSource = extractFunction(app, 'scheduleFootballRoundIndexResume');
  const harness = vm.runInNewContext(`(() => {
    let footballRetryAttempts = 0;
    let footballRetryTimer = null;
    const FOOTBALL_RETRY_MAX_ATTEMPTS = 5;
    const FOOTBALL_RETRY_MIN_SECONDS = 5;
    const FOOTBALL_RETRY_MAX_SECONDS = 86400;
    const timers = [];
    const statuses = [];
    const pending = [];
    const client = { active: true };
    const document = { visibilityState: 'visible' };
    const setTimeout = (fn, delay) => { const timer = { fn, delay, cleared: false }; timers.push(timer); return timer; };
    const clearTimeout = timer => { if (timer) timer.cleared = true; };
    const setFootballRoundIndexPending = (value, seconds = 0) => pending.push({ value, seconds });
    const setFootballStatus = message => statuses.push(message);
    const refreshFootballResults = options => statuses.push('retry:' + String(options.silent));
    ${functionSource}
    return { scheduleFootballRoundIndexResume, timers, statuses, pending,
      get attempts() { return footballRetryAttempts; } };
  })()`, { Math, Number });
  return harness;
}

test('five mocked 429 responses schedule at most five automatic retries; the next one suspends', () => {
  const h = retryHarness();
  for (let i = 0; i < 5; i += 1) {
    h.scheduleFootballRoundIndexResume(1);
  }
  assert.equal(h.attempts, 5);
  assert.equal(h.timers.filter(timer => !timer.cleared).length, 1);
  assert.equal(h.timers.at(-1).delay, 5000, 'retry delay is clamped to five seconds');
  h.scheduleFootballRoundIndexResume(1);
  assert.equal(h.attempts, 5, 'attempt counter must not exceed the configured maximum');
  assert.equal(h.pending.at(-1).value, false, 'pending retry is cleared after the limit');
  assert.match(h.statuses.at(-1), /sospesa dopo troppi tentativi/);
});

test('retry delay is bounded and the scheduled retry respects active session and visibility', () => {
  const h = retryHarness();
  h.scheduleFootballRoundIndexResume(999999);
  assert.equal(h.timers[0].delay, 86400000, 'persisted retry delay is capped at one day');
  h.timers[0].fn();
  assert.equal(h.statuses.at(-1), 'retry:true');
});

test('manual refresh remains available after automatic retry suspension', () => {
  assert.match(app, /football-refresh-btn/);
  assert.match(app, /if \(options\?\.silent !== true\) footballProviderBlocked = false/);
  assert.match(app, /football-refresh-btn[^;]*|refreshFootballResults\(\)/);
  assert.match(app, /refreshFootballResults\(\);/);
});

test('positive response clears pending retry and resets the retry counter', () => {
  const refreshStart = app.indexOf('async function refreshFootballResults');
  const refreshEnd = app.indexOf('function startFootballAutoRefresh', refreshStart);
  const refresh = app.slice(refreshStart, refreshEnd);
  assert.match(refresh, /const response = await client\.footballFixtures[\s\S]*?setFootballRoundIndexPending\(false\);[\s\S]*?footballRetryAttempts = 0;/);
});

test('round_metadata_missing clears pending retry and resets retry count without inventing a round', () => {
  const refreshStart = app.indexOf('async function refreshFootballResults');
  const refreshEnd = app.indexOf('function startFootballAutoRefresh', refreshStart);
  const refresh = app.slice(refreshStart, refreshEnd);
  const diagnosticStart = refresh.indexOf("diagnostic === 'round_metadata_missing'");
  assert.notEqual(diagnosticStart, -1);
  const diagnostic = refresh.slice(diagnosticStart, diagnosticStart + 420);
  assert.match(diagnostic, /setFootballRoundIndexPending\(false\)/);
  assert.match(diagnostic, /footballRetryAttempts = 0/);
  assert.match(diagnostic, /Non verranno inventate associazioni/);
});

test('visibility restoration only resumes an active session with pending work', () => {
  const start = app.indexOf("document.addEventListener('visibilitychange'");
  const end = app.indexOf('\n  function applyLocks', start);
  const listener = app.slice(start, end);
  assert.match(listener, /document\.visibilityState !== 'visible'/);
  assert.match(listener, /!client\.active/);
  assert.match(listener, /!isFootballRoundIndexPending\(\)/);
  assert.match(listener, /refreshFootballResults\(\{ silent: true \}\)/);
});

test('logout aborts old request and a subsequent session cannot apply its stale response', async () => {
  assert.match(sync, /this\.footballRequest\?\.abort\(\)/);
  assert.match(sync, /requestEpoch !== this\.epoch \|\| !this\.active/);
  const runtimePath = path.join(root, 'tests/test-round-index-runtime.test.cjs');
  const runtime = fs.readFileSync(runtimePath, 'utf8');
  assert.match(runtime, /TEST ignores a late football response after a new session starts/);
  assert.match(runtime, /stale-session-result/);
});
