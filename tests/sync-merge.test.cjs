'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const DerbySync = require('../sync.js');

function state() {
  const cupRow = () => ({ v: '', c: '', r: '' });
  return {
    md: 17,
    md16: [
      { id: 'm1', home: 'Roma', away: 'Lazio', time: '10/01 18:00', vh: '1', va: '0', vScorers: '', ch: '0', ca: '1', cScorers: '', rh: '', ra: '', rScorers: '', rOwnGoals: '' },
      { id: 'm2', home: 'Inter', away: 'Milan', time: '11/01 20:45', vh: '2', va: '1', vScorers: '', ch: '1', ca: '1', cScorers: '', rh: '', ra: '', rScorers: '', rOwnGoals: '' }
    ],
    md16Prize: { v: '', c: '', r: '' },
    albo: [],
    baseStandings: {},
    undo: null,
    supercoppaPrize: { v: '', c: '', r: '' },
    supercoppa: {
      esito90: cupRow(),
      scarto90: cupRow(),
      extra: cupRow(),
      winner: cupRow()
    }
  };
}

test('sync merge combines independent predictions made on separate devices', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].vh = '2';
  remote.md16[1].ch = '3';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.md16[0].vh, '2');
  assert.equal(merged.md16[1].ch, '3');
  assert.equal(merged.md16[0].ch, '0');
});

test('sync merge blocks edits to the same prediction field instead of overwriting', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].vh = '2';
  remote.md16[0].vh = '3';
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

test('sync merge blocks a structural day change while local predictions are pending', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].vh = '2';
  remote.md16[0].home = 'Fiorentina';
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

test('sync merge preserves an independent Supercoppa prediction', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.supercoppa.esito90.v = '2';
  remote.supercoppa.winner.c = 'Lazio';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.supercoppa.esito90.v, '2');
  assert.equal(merged.supercoppa.winner.c, 'Lazio');
});

test('sync merge blocks conflicting Supercoppa edits to the same participant field', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.supercoppa.esito90.v = '2';
  remote.supercoppa.esito90.v = '1';
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

test('sync merge does not mutate base, local, or remote snapshots', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].vh = '2';
  remote.md16[1].ch = '3';
  const before = [base, local, remote].map(JSON.stringify);
  DerbySync.merge(base, local, remote);
  assert.deepEqual([base, local, remote].map(JSON.stringify), before);
});

test('sync merge keeps remote-only data when local state has no change', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  remote.md16[0].rh = '2';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.md16[0].rh, '2');
});

test('sync merge combines simultaneous edits to distinct fields of the same match', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].vh = '2';
  remote.md16[0].ch = '3';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.md16[0].vh, '2');
  assert.equal(merged.md16[0].ch, '3');
});

test('sync merge blocks competing edits to the same real score field', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].rh = '1';
  remote.md16[0].rh = '2';
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

test('sync merge preserves a local day-prize edit alongside a remote prediction', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16Prize.v = '10';
  remote.md16[1].ch = '3';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.md16Prize.v, '10');
  assert.equal(merged.md16[1].ch, '3');
});

test('sync merge blocks concurrent structural matchday changes', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md = 18;
  remote.md = 19;
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

test('sync merge preserves local admin-independent corrections alongside remote predictions', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16[0].rScorers = 'Rossi';
  remote.md16[0].vh = '2';
  const merged = DerbySync.merge(base, local, remote);
  assert.equal(merged.md16[0].rScorers, 'Rossi');
  assert.equal(merged.md16[0].vh, '2');
});

test('sync merge rejects deletion of a match while the other device edits predictions', () => {
  const base = state();
  const local = structuredClone(base);
  const remote = structuredClone(base);
  local.md16 = local.md16.filter(m => m.id !== 'm1');
  remote.md16[0].vh = '2';
  assert.throws(() => DerbySync.merge(base, local, remote), error => error.status === 409);
});

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function mockClient() {
  const events = { statuses: [], changes: [], expired: 0,
    status(mode, message) { this.statuses.push({ mode, message }); },
    change(value, remote) { this.changes.push({ value, remote }); },
    expire() { this.expired++; }
  };
  const client = Object.create(DerbySync.Client.prototype);
  Object.assign(client, {
    events, active: true, dirty: false, blocked: false, version: 0, epoch: 0,
    busy: false, timer: null, request: null, durable: true, queued: false,
    cfg: { autosave: true }, token: 'test-token', base: state(), state: state()
  });
  const calls = [];
  client.call = async (action, payload) => {
    calls.push({ action, payload });
    if (action === 'get') return structuredClone(client.remote || client.base);
    if (action === 'save') return { success: true };
    throw new Error('Unexpected action: ' + action);
  };
  client.persist = () => { client.persisted = (client.persisted || 0) + 1; };
  client.clean = () => { client.dirty = client.blocked = false; };
  client.status = () => {};
  client.syncCalls = calls;
  return client;
}

test('sync client coalesces overlapping save requests without redundant follow-up when clean', async () => {
  const client = mockClient();
  client.dirty = true;
  client.state.md16[0].vh = '2';
  const gate = deferred();
  let reads = 0;
  client.call = async action => {
    if (action === 'get') {
      reads++;
      if (reads === 1) return gate.promise;
      return structuredClone(client.base);
    }
    if (action === 'save') {
      client.base = structuredClone(client.state);
      return { success: true };
    }
  };
  const first = client.sync('save');
  await Promise.resolve();
  const overlapping = await client.sync('save');
  assert.equal(overlapping, false);
  assert.equal(client.queued, true);
  gate.resolve(structuredClone(client.base));
  await first;
  assert.equal(reads, 1);
  assert.equal(client.busy, false);
  assert.equal(client.queued, false);
});

test('sync client preserves edits made while a save is in flight', async () => {
  const client = mockClient();
  client.dirty = true;
  client.state.md16[0].vh = '2';
  const gate = deferred();
  let savePayload;
  client.call = async (action, payload) => {
    if (action === 'get') return structuredClone(client.base);
    if (action === 'save') {
      savePayload = payload.data;
      await gate.promise;
      return { success: true };
    }
  };
  const pending = client.sync('save');
  await Promise.resolve();
  client.state.md16[1].ch = '3';
  client.version++;
  client.dirty = true;
  gate.resolve();
  await pending;
  assert.equal(savePayload.md16[0].vh, '2');
  assert.equal(client.dirty, true);
  assert.equal(client.state.md16[1].ch, '3');
});

test('sync client expires and clears its session after a 401 during polling', async () => {
  const client = mockClient();
  client.call = async () => { throw Object.assign(new Error('expired'), { status: 401 }); };
  const result = await client.sync('poll');
  assert.equal(result, false);
  assert.equal(client.active, false);
  assert.equal(client.token, null);
  assert.equal(client.events.expired, 1);
});


test('sync client aborts an in-flight football request when the session stops', async () => {
  const client = mockClient();
  client.footballRequest = null;
  let resolveFetch;
  let requestSignal;
  const previousFetch = global.fetch;
  global.fetch = async (_url, options) => {
    requestSignal = options.signal;
    return new Promise(resolve => { resolveFetch = resolve; });
  };
  try {
    const pending = client.footballFixtures('2026-12-01', '2026-12-31');
    await Promise.resolve();
    assert.ok(requestSignal, 'football request should receive an abort signal');
    assert.equal(requestSignal.aborted, false);
    client.stop();
    assert.equal(requestSignal.aborted, true, 'logout should abort the pending provider request');
    resolveFetch({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { results: [] } })
    });
    await assert.rejects(pending, /Sessione terminata: richiesta risultati annullata/);
    assert.equal(client.footballRequest, null);
    assert.equal(client.active, false);
  } finally {
    global.fetch = previousFetch;
  }
});

test('sync sends the exact fresh revision and retains draft on HTTP 409', async () => {
  const client = mockClient();
  client.dirty = true;
  client.state.md16[0].vh = '2';
  const revision = '2027-01-01T10:00:00.123456+00:00';
  client.call = async (action, payload) => {
    if (action === 'get') {
      client.remoteRevision = revision;
      return structuredClone(client.base);
    }
    assert.equal(action, 'save');
    assert.equal(payload.expected_updated_at, revision);
    assert.equal(payload.data.md16[0].vh, '2');
    throw Object.assign(new Error('conflict'), {status:409});
  };
  assert.equal(await client.sync('save'), false);
  assert.equal(client.blocked, true);
  assert.equal(client.dirty, true);
  assert.equal(client.state.md16[0].vh, '2');
  assert.ok(client.persisted);
});
test('sync preserves compatibility when a legacy get has no revision', async () => {
  const client = mockClient();
  client.dirty = true;
  client.state.md16[0].vh = '2';
  let saved = false;
  client.call = async (action, payload) => {
    if (action === 'get') return structuredClone(client.base);
    assert.equal(Object.hasOwn(payload,'expected_updated_at'), false);
    saved = true;
    return {success:true};
  };
  assert.equal(await client.sync('save'),true);
  assert.ok(saved);
});
