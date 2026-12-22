'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules.js');

test('Supercoppa assegna 2 punti per ciascuno dei quattro pronostici corretti', () => {
  const cup = {
    esito90: { v: '1', c: 'X', r: '1' },
    scarto90: { v: '2', c: '0', r: '2' },
    extra: { v: 'no', c: 'si', r: 'no' },
    winner: { v: 'Inter', c: 'SS Lazio', r: 'Inter' }
  };
  assert.deepEqual(R.cupScore(cup), { v: 6, c: 2, done: 4 });
});

test('Supercoppa non assegna punti alle risposte errate o ai risultati reali mancanti', () => {
  const cup = {
    esito90: { v: '2', c: 'X', r: '' },
    scarto90: { v: '+1', c: '0', r: '1' },
    extra: { v: 'si', c: 'no', r: 'no' },
    winner: { v: 'Inter', c: 'Inter', r: '' }
  };
  assert.deepEqual(R.cupScore(cup), { v: 0, c: 2, done: 2 });
});

test('valori Supercoppa equivalenti vengono normalizzati senza distinguere maiuscole e segno +', () => {
  assert.equal(R.cupValue('esito90', 'X'), 'x');
  assert.equal(R.cupValue('scarto90', '+2'), '2');
  assert.equal(R.cupValue('winner', '  INTER  '), 'inter');
});
