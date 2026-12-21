'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules.js');

test('Pronostico Volante assegna un punto solo se il segno finale è corretto', () => {
  const matches = [
    { id: 1, vh: '1', va: '0', vScorers: '', ch: '0', ca: '1', cScorers: '', rh: '2', ra: '0', rScorers: '' },
    { id: 2, vh: '0', va: '1', vScorers: '', ch: '1', ca: '0', cScorers: '', rh: '1', ra: '1', rScorers: '' }
  ];
  const volante = { day: 20, uses: {
    v: [{ matchId: 1, pick: '1' }, { matchId: 2, pick: '2' }],
    c: [{ matchId: 1, pick: 'X' }]
  }};
  assert.equal(R.volantePoints(matches, volante, 20, 'v'), 1);
  assert.equal(R.volantePoints(matches, volante, 20, 'c'), 0);
});

test('Pronostico Volante non assegna punti a partite non terminate o a giornate diverse', () => {
  const matches = [{ id: 1, rh: '', ra: '' }];
  const volante = { day: 20, uses: { v: [{ matchId: 1, pick: '1' }], c: [] } };
  assert.equal(R.volantePoints(matches, volante, 20, 'v'), 0);
  assert.equal(R.volantePoints(matches, volante, 21, 'v'), 0);
});

test('totale giornata include i bonus volanti senza cambiare il punteggio base del match', () => {
  const matches = [{ id: 1, vh: '1', va: '0', vScorers: '', ch: '0', ca: '1', cScorers: '', rh: '1', ra: '0', rScorers: '' }];
  const volante = { day: 3, uses: { v: [{ matchId: 1, pick: '1' }], c: [{ matchId: 1, pick: '2' }] } };
  const totals = R.totals(matches, volante, 3);
  assert.equal(totals.v, 6);
  assert.equal(totals.c, 0);
});
