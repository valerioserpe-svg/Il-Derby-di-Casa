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

test('Re dei Marcatori usa i punti classifica e attribuisce il bonus al giocatore corretto', () => {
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

function recoveryFixture() {
  const first = [1,2].map(id => match({id,time:'Sab 02/01 15:00',vh:'0',va:'1',ch:'2',ca:'1'}));
  const second = [3,4].map(id => match({id,time:'Sab 02/01 18:00'}));
  return [...first,...second];
}

test('Rimontone: un vantaggio iniziale di 10 punti non è una rimonta', () => {
  const summary = R.badgeSummary(recoveryFixture().slice(0,2), null, 17);
  assert.equal(summary.lead,-10);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[0,0]);
});

test('Rimontone: recupero reale di 10 punti attribuito al giocatore in svantaggio', () => {
  const summary = R.badgeSummary(recoveryFixture().reverse(), null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[10,0]);
  assert.equal(summary.lead,0);
});

test('Rimontone: risultati contemporanei non creano una rimonta artificiale', () => {
  const summary = R.badgeSummary(recoveryFixture().map(m=>({...m,time:'Sab 02/01 15:00'})), null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[0,0]);
});

test('Rimontone: una fascia incompleta non consente di ricostruire risultati successivi', () => {
  const matches = recoveryFixture();
  matches[1].ra='';
  const summary = R.badgeSummary(matches, null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[0,0]);
});

test('Rimontone: 5 punti di svantaggio e vantaggio successivo non equivalgono a recuperare 10 punti', () => {
  const summary = R.badgeSummary(recoveryFixture().slice(1), null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[5,0]);
});

test('Rimontone: attribuisce il recupero a Clarissa quando è lei in svantaggio', () => {
  const matches = recoveryFixture().map(m=>({...m,vh:m.ch,va:m.ca,ch:m.vh,ca:m.va}));
  const summary = R.badgeSummary(matches, null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[0,10]);
});

test('Rimontone: orario non valido impedisce una ricostruzione affidabile', () => {
  const matches = recoveryFixture();
  matches[0].time='da definire';
  const summary = R.badgeSummary(matches, null, 17);
  assert.deepEqual([summary.recoveryV,summary.recoveryC],[0,0]);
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

test('Re dei Marcatori coincide con i punti classifica per doppietta', () => {
  const m = match({vh:'2',va:'0',rh:'2',ra:'0',vScorers:'Rossi,Rossi',rScorers:'Rossi,Rossi'});
  assert.equal(R.matchPoints(m, 'v').bonus, 4);
  assert.equal(R.badgeSummary([m], null, 17).bonusV, 4);
});

test('Re dei Marcatori non conta un marcatore diverso con nome parziale', () => {
  const m = match({vScorers:'Rossi',rScorers:'Rossini'});
  assert.equal(R.matchPoints(m, 'v').bonus, 0);
  assert.equal(R.badgeSummary([m], null, 17).bonusV, 0);
});
