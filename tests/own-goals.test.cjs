'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules.js');

test('un autogol resta nel risultato ma non entra nel bonus marcatori', () => {
  // Il risultato reale è 2-0: un gol regolare e un autogol.
  // rScorers contiene soltanto i gol regolari; rOwnGoals è registrato separatamente.
  const match = {
    vh: '2', va: '0', vScorers: 'Woltemade, Woltemade',
    rh: '2', ra: '0', rScorers: 'Woltemade', rOwnGoals: 'Difensore'
  };
  const points = R.matchPoints(match, 'v');
  assert.deepEqual(points, { base: 5, bonus: 2, total: 7, ready: true });
});

test('una doppietta pronosticata con un gol regolare e un autogol vale un solo bonus', () => {
  const points = R.calcMatch('2', '0', 'Woltemade, Woltemade', '2', '0', 'Woltemade');
  assert.equal(points.bonus, 2);
});

test('gli stati storici senza campo autogol restano validi e invariati', () => {
  const state = {
    md: 1, md16: [{ id: 1, time: 'Dom 20/12 15:00', home: 'A', away: 'B',
      vh: '1', va: '0', vScorers: '', ch: '', ca: '', cScorers: '',
      rh: '1', ra: '0', rScorers: '' }],
    md16Prize: '', albo: [],
    baseStandings: { valerioPts: 0, clarissaPts: 0, valerioWins: 0, clarissaWins: 0, playedDays: 0 }
  };
  const checked = R.validateState(state);
  assert.equal(Object.hasOwn(checked.md16[0], 'rOwnGoals'), false);
});
