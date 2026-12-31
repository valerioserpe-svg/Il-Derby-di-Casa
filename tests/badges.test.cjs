'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules.js');

function match(overrides = {}) {
  return {
    id: 1, time: 'Dom 20/12 15:00', home: 'Roma', away: 'Lazio',
    vh: '2', va: '1', vScorers: '',
    ch: '0', ca: '1', cScorers: '',
    rh: '2', ra: '1', rScorers: '',
    ...overrides
  };
}

test('En Plein si sblocca con un risultato esatto di almeno uno dei due giocatori', () => {
  const summary = R.badgeSummary([match()], null, 16);
  assert.equal(summary.exactV, true);
  assert.equal(summary.exactC, false);
  assert.equal(summary.exactV || summary.exactC, true);
});

test('En Plein resta bloccato se nessuno centra il risultato esatto', () => {
  const summary = R.badgeSummary([match({ vh: '3', va: '1', ch: '1', ca: '0' })], null, 16);
  assert.equal(summary.exactV, false);
  assert.equal(summary.exactC, false);
});

test('Re dei Marcatori usa il matching legacy e attribuisce il bonus al giocatore corretto', () => {
  const summary = R.badgeSummary([match({ vScorers: 'Rossi', rScorers: 'Rossi' })], null, 16);
  assert.equal(summary.bonusV, 2);
  assert.equal(summary.bonusC, 0);
  assert.equal(summary.bonusV + summary.bonusC > 0, true);
});

test('Re dei Marcatori non assegna bonus se il pronostico ha segno errato', () => {
  const summary = R.badgeSummary([match({
    vh: '0', va: '1', vScorers: 'Rossi', rScorers: 'Rossi'
  })], null, 16);
  assert.equal(summary.bonusV, 0);
  assert.equal(summary.bonusC, 0);
});

test('Volante d’Oro conta solo il segno corretto nella giornata attiva e per ciascun giocatore', () => {
  const volante = { day: 16, uses: {
    v: [{ matchId: 1, pick: '1' }],
    c: [{ matchId: 1, pick: '2' }]
  }};
  const summary = R.badgeSummary([match()], volante, 16);
  assert.equal(summary.volanteV, 1);
  assert.equal(summary.volanteC, 0);
});

test('Volante d’Oro non si sblocca con usi di un’altra giornata', () => {
  const volante = { day: 15, uses: {
    v: [{ matchId: 1, pick: '1' }],
    c: []
  }};
  const summary = R.badgeSummary([match()], volante, 16);
  assert.equal(summary.volanteV, 0);
  assert.equal(summary.volanteC, 0);
});

test('Rimontone si sblocca a 10 punti di distacco e resta bloccato sotto soglia', () => {
  const tenPointLead = R.badgeSummary([
    match({ id: 1 }),
    match({ id: 2, home: 'Milan', away: 'Inter' })
  ], null, 16);
  assert.equal(tenPointLead.lead, 10);
  assert.equal(Math.abs(tenPointLead.lead) >= 10 && tenPointLead.totals.v + tenPointLead.totals.c > 0, true);

  const belowThreshold = R.badgeSummary([match()], null, 16);
  assert.equal(Math.abs(belowThreshold.lead) >= 10 && belowThreshold.totals.v + belowThreshold.totals.c > 0, false);
});

test('Derby King richiede tutte le partite concluse e un vincitore non in parità', () => {
  const winner = R.badgeSummary([match()], null, 16);
  assert.equal(winner.allFinished, true);
  assert.equal(winner.winner, 'Valerio');

  const pending = R.badgeSummary([match({ rh: '', ra: '' })], null, 16);
  assert.equal(pending.allFinished, false);
  assert.equal(pending.winner, '');

  const tied = R.badgeSummary([match({ ch: '2', ca: '1' })], null, 16);
  assert.equal(tied.lead, 0);
  assert.equal(tied.winner, '');
});

test('la board badge resta vuota e senza vincitore quando non ci sono partite', () => {
  const summary = R.badgeSummary([], null, 16);
  assert.equal(summary.allFinished, false);
  assert.equal(summary.winner, '');
  assert.equal(summary.exactV, false);
  assert.equal(summary.exactC, false);
  assert.equal(summary.bonusV, 0);
  assert.equal(summary.bonusC, 0);
  assert.equal(summary.volanteV, 0);
  assert.equal(summary.volanteC, 0);
});
