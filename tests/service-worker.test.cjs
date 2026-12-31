'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8');
const testSource = fs.readFileSync(path.join(__dirname, '..', 'test', 'service-worker.js'), 'utf8');

function createWorker(options = {}) {
  const handlers = new Map();
  const store = new Map();
  const calls = { fetch: [], skipWaiting: 0, claim: 0 };
  const makeCache = name => {
    if (!store.has(name)) store.set(name, new Map());
    const entries = store.get(name);
    return {
      async addAll(requests) {
        for (const request of requests) entries.set(typeof request === 'string' ? request : request.url, { cached: true });
      },
      async match(request) {
        const key = typeof request === 'string' ? request : request.url;
        return entries.get(key);
      },
      async put(request, response) {
        const key = typeof request === 'string' ? request : request.url;
        entries.set(key, response);
      },
      async keys() {
        return [...entries.keys()].map(url => ({ url }));
      },
      async delete(request) {
        const key = typeof request === 'string' ? request : request.url;
        return entries.delete(key);
      }
    };
  };
  const caches = {
    async open(name) { return makeCache(name); },
    async keys() { return [...store.keys()]; },
    async has(name) { return store.has(name); },
    async delete(name) { return store.delete(name); }
  };
  const self = {
    registration: { scope: 'https://example.test/derby/' },
    location: { origin: 'https://example.test' },
    addEventListener(name, handler) { handlers.set(name, handler); },
    async skipWaiting() { calls.skipWaiting++; },
    clients: { async claim() { calls.claim++; } }
  };
  const context = {
    self, caches, URL, Request, Headers,
    fetch: async request => {
      calls.fetch.push(request);
      if (options.fetch) return options.fetch(request);
      return { ok: true, clone() { return this; }, source: 'network' };
    }
  };
  vm.runInNewContext(source, context, { filename: 'service-worker.js' });
  return { handlers, store, calls, caches };
}

async function runLifecycle(worker, name) {
  let pending;
  worker.handlers.get(name)({ waitUntil(value) { pending = value; } });
  await pending;
}

test('install precaches the declared local PWA assets and activates the worker', async () => {
  const worker = createWorker();
  await runLifecycle(worker, 'install');
  const cacheNames = [...worker.store.keys()];
  assert.equal(cacheNames.length, 1);
  assert.match(cacheNames[0], /^derby-casa:https:\/\/example\.test\/derby\/:v80$/);
  const cached = [...worker.store.get(cacheNames[0]).keys()];
  assert.ok(cached.includes('https://example.test/derby/index.html'));
  assert.ok(cached.includes('https://example.test/derby/app.js'));
  for (const archived of ['albo-trophy.svg','champion-stadium.svg']) {
    assert.equal(cached.includes('https://example.test/derby/'+archived),false,'Legacy artwork should not be downloaded on every new install');
  }
  assert.ok(cached.includes('https://example.test/derby/tailwind.generated.css'));
  assert.ok(cached.includes('https://example.test/derby/ui-release.css'));
  assert.ok(cached.includes('https://example.test/derby/ui-release.css'));
  assert.ok(cached.includes('https://example.test/derby/historical/albo-storico-serie-a-2026-27.json'));
  assert.equal(worker.calls.skipWaiting, 1);
});

test('activation removes only obsolete caches belonging to this app scope', async () => {
  const worker = createWorker();
  const current = 'derby-casa:https://example.test/derby/:v80';
  const old = 'derby-casa:https://example.test/derby/:v51';
  const otherApp = 'derby-casa:https://example.test/other/:v51';
  worker.store.set(current, new Map());
  worker.store.set(old, new Map());
  worker.store.set(otherApp, new Map());
  worker.store.set('unrelated-cache', new Map());
  worker.store.set('derby-casa-shell-v1', new Map([
    ['https://example.test/derby/', {}],
    ['https://example.test/derby/app.js', {}],
    ['https://example.test/other/app.js', {}]
  ]));
  await runLifecycle(worker, 'activate');
  assert.equal(worker.store.has(current), true);
  assert.equal(worker.store.has(old), false);
  assert.equal(worker.store.has(otherApp), true);
  assert.equal(worker.store.has('unrelated-cache'), true);
  assert.equal(worker.store.get('derby-casa-shell-v1').has('https://example.test/derby/app.js'), false);
  assert.equal(worker.store.get('derby-casa-shell-v1').has('https://example.test/other/app.js'), true);
  assert.equal(worker.calls.claim, 1);
});

test('authenticated, cross-origin and non-GET requests bypass the service worker cache', () => {
  const worker = createWorker();
  const cases = [
    { method: 'GET', url: 'https://example.test/derby/app.js', mode: 'cors', headers: new Headers({ authorization: 'Bearer private' }) },
    { method: 'GET', url: 'https://cdn.example.test/app.js', mode: 'cors', headers: new Headers() },
    { method: 'POST', url: 'https://example.test/derby/app.js', mode: 'cors', headers: new Headers() }
  ];
  for (const request of cases) {
    let intercepted = false;
    worker.handlers.get('fetch')({ request, respondWith() { intercepted = true; } });
    assert.equal(intercepted, false);
  }
  assert.equal(worker.calls.fetch.length, 0);
});

test('static same-origin assets use cache-first and return the cached response', async () => {
  const worker = createWorker();
  const cacheName = 'derby-casa:https://example.test/derby/:v80';
  const cached = { source: 'cache' };
  worker.store.set(cacheName, new Map([['https://example.test/derby/app.js', cached]]));
  const request = { method: 'GET', url: 'https://example.test/derby/app.js', mode: 'cors', headers: new Headers() };
  let response;
  worker.handlers.get('fetch')({ request, respondWith(value) { response = value; } });
  assert.equal(await response, cached);
  assert.equal(worker.calls.fetch.length, 0);
});

test('navigation is network-first and refreshes the cached HTML on success', async () => {
  const worker = createWorker();
  const cacheName = 'derby-casa:https://example.test/derby/:v80';
  worker.store.set(cacheName, new Map());
  const request = { method: 'GET', url: 'https://example.test/derby/?source=home', mode: 'navigate', headers: new Headers() };
  let response;
  worker.handlers.get('fetch')({ request, respondWith(value) { response = value; } });
  const result = await response;
  assert.equal(result.source, 'network');
  assert.equal(worker.calls.fetch.length, 1);
  assert.equal(worker.store.get(cacheName).get('https://example.test/derby/index.html'), result);
});

test('navigation falls back to cached HTML when the network is unavailable', async () => {
  const worker = createWorker({ fetch: async () => { throw new Error('offline'); } });
  const cacheName = 'derby-casa:https://example.test/derby/:v80';
  const cachedPage = { source: 'offline-cache' };
  worker.store.set(cacheName, new Map([['https://example.test/derby/index.html', cachedPage]]));
  const request = { method: 'GET', url: 'https://example.test/derby/?source=home', mode: 'navigate', headers: new Headers() };
  let response;
  worker.handlers.get('fetch')({ request, respondWith(value) { response = value; } });
  assert.equal(await response, cachedPage);
});


test('TEST service worker advances its own cache revision independently', () => {
  assert.match(testSource, /const prefix = 'derby-casa-test:' \+ scope \+ ':';/);
  assert.match(testSource, /const cacheName = prefix \+ 'v20';/);
  assert.doesNotMatch(testSource, /const cacheName = prefix \+ 'v10';/);
});
