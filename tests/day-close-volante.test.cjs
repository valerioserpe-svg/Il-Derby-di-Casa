'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules.js');

function state() {
  return {
    md: 4,
    md16: [{
      id: 8, time: 'Dom 20/12 15:00', home: 'Roma', away: 'Lazio',
      vh: '2', va: '1', vScorers: '', ch: '0', ca: '1', cScorers: '',
      rh: '2', ra: '1', rScorers: ''
    }],
    md16Prize: 'Film a sorpresa',
    albo: [],
    baseStandings: {
      valerioPts: 10, clarissaPts: 8, valerioWins: 1, clarissaWins: 0, playedDays: 3
    }
  };
}

test('la chiusura include il bonus volante nel punteggio e conserva il registro nell’albo', () => {
  const s = state();
  s.volante = { day: 4, uses: {
    v: [{ id: 'v1', matchId: 8, pick: '1', usedAt: '2026-12-20T14:10:00.000Z' }],
    c: [{ id: 'c1', matchId: 8, pick: '2', usedAt: '2026-12-20T14:11:00.000Z' }]
  }};
  R.closeDay(s);
  assert.equal(s.baseStandings.valerioPts, 16);
  assert.equal(s.baseStandings.clarissaPts, 8);
  assert.equal(s.albo[0].score, '6-0');
  assert.equal(s.albo[0].prize, 'Film a sorpresa');
  assert.equal(s.albo[0].volante.uses.v.length, 1);
  assert.equal(s.md, 5);
  assert.equal(s.md16.length, 0);
});

test('annullare una chiusura ripristina la giornata e non altera il registro volante', () => {
  const s = state();
  s.volante = { day: 4, uses: { v: [{ id: 'v1', matchId: 8, pick: '1' }], c: [] } };
  R.closeDay(s);
  R.undoClose(s);
  assert.equal(s.md, 4);
  assert.equal(s.md16.length, 1);
  assert.equal(s.baseStandings.valerioPts, 10);
  assert.equal(s.volante.uses.v.length, 1);
});

test('un bonus volante di una giornata precedente non entra nel totale corrente', () => {
  const s = state();
  s.volante = { day: 3, uses: { v: [{ matchId: 8, pick: '1' }], c: [] } };
  assert.equal(R.totals(s.md16, s.volante, s.md).v, 5);
});

test('la validazione conserva i campi extra server-managed senza alterare lo storico', () => {
  const s = state();
  s.volante = { day: 4, uses: { v: [], c: [] } };
  s.adminCorrections = [{ id: 'audit-1', reason: 'test' }];
  const checked = R.validateState(s);
  assert.deepEqual(checked.volante, s.volante);
  assert.deepEqual(checked.adminCorrections, s.adminCorrections);
  assert.equal(checked.albo.length, 0);
});

test('il segno del Pronostico Volante è 1, X o 2 in base al risultato finale', () => {
  const matches = [
    { id: 1, rh: '3', ra: '0' },
    { id: 2, rh: '1', ra: '1' },
    { id: 3, rh: '0', ra: '2' }
  ];
  const volante = { day: 9, uses: {
    v: [{ matchId: 1, pick: '1' }, { matchId: 2, pick: 'X' }, { matchId: 3, pick: '2' }],
    c: []
  }};
  assert.equal(R.volantePoints(matches, volante, 9, 'v'), 3);
});
