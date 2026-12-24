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
