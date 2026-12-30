'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

const previous = {
  window: global.window,
  location: global.location,
  fetch: global.fetch,
  defaultConfig: global.DEFAULT_CFG
};
global.window = { localStorage: memoryStorage(), sessionStorage: memoryStorage() };
global.location = { hostname: '127.0.0.1' };
global.DEFAULT_CFG = {
  url: 'https://zpzoneiujrmffibwefwv.supabase.co',
  key: 'test-publishable-key',
  room: 'derby-casa-2627',
  autosave: true
};
const { Client } = require('../test/sync.js');

function response(results) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ data: { results } })
  };
}

test('TEST logout aborts the in-flight football request', async () => {
  let signal;
  let markStarted;
  const started = new Promise(resolve => { markStarted = resolve; });
  global.fetch = (_url, options) => {
    signal = options.signal;
    markStarted();
    return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    });
  };

  const client = new Client({ status() {}, change() {}, expire() {} });
  client.active = true;
  client.token = 'old-session-token';
  const pending = client.footballFixtures(null, null, 'Regular Season - 16');
  await started;
  client.stop();

  assert.equal(signal.aborted, true, 'Client.stop() must abort the active request');
  await assert.rejects(pending, /Sessione terminata: richiesta risultati annullata/);
  assert.equal(client.active, false);
  assert.equal(client.token, null);
});

test('TEST ignores a late football response after a new session starts', async () => {
  let resolveOld;
  let oldSignal;
  let calls = 0;
  global.fetch = (_url, options) => {
    calls += 1;
    if (calls === 1) {
      oldSignal = options.signal;
      return new Promise(resolve => { resolveOld = resolve; });
    }
    return Promise.resolve(response([{ id: 'new-session-result' }]));
  };

  const client = new Client({ status() {}, change() {}, expire() {} });
  client.active = true;
  client.token = 'old-session-token';
  const oldPending = client.footballFixtures(null, null, 'Regular Season - 16');

  await new Promise(resolve => setImmediate(resolve));
  client.stop();
  assert.equal(oldSignal.aborted, true);

  client.active = true;
  client.token = 'new-session-token';
  const newResult = await client.footballFixtures(null, null, 'Regular Season - 16');
  assert.equal(newResult.data.results[0].id, 'new-session-result');

  resolveOld(response([{ id: 'stale-session-result' }]));
  await assert.rejects(oldPending, /Sessione terminata: richiesta risultati annullata/);
  assert.equal(calls, 2);
});

test.after(() => {
  if (previous.window === undefined) delete global.window; else global.window = previous.window;
  if (previous.location === undefined) delete global.location; else global.location = previous.location;
  if (previous.fetch === undefined) delete global.fetch; else global.fetch = previous.fetch;
  if (previous.defaultConfig === undefined) delete global.DEFAULT_CFG; else global.DEFAULT_CFG = previous.defaultConfig;
});
