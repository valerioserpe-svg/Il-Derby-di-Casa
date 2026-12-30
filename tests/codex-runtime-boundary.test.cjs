'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const DerbyRules = require('../rules.js');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('il runtime modulare carica rules prima di app.js e ne usa l adapter', () => {
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(match => match[1]);
  const rulesIndex = scripts.indexOf('./rules.js');
  const appIndex = scripts.indexOf('./app.js');
  assert.ok(rulesIndex >= 0, 'rules.js deve essere caricato come asset locale');
  assert.ok(appIndex > rulesIndex, 'app.js deve partire dopo rules.js');
  assert.match(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), /const R = DerbyRules/);
  assert.match(worker, /'rules\.js'/);
  assert.match(worker, /const cacheName = prefix \+ 'v[0-9]+';/, 'la cache PWA deve avere una revisione versionata');
});

test('l’adapter Codex mantiene il punteggio storico esatto e per differenza reti', () => {
  assert.deepEqual(DerbyRules.legacyCalcMatch('2', '1', '', '2', '1', ''), {
    base: 5, bonus: 0, total: 5, ready: true
  });
  assert.deepEqual(DerbyRules.legacyCalcMatch('3', '1', '', '2', '0', ''), {
    base: 3, bonus: 0, total: 3, ready: true
  });
  assert.deepEqual(DerbyRules.legacyCalcMatch('1', '0', '', '0', '1', ''), {
    base: 0, bonus: 0, total: 0, ready: true
  });
});

test('l’adapter conserva il matching parziale dei marcatori del runtime precedente', () => {
  const result = DerbyRules.legacyCalcMatch('2', '1', 'Rossi,ross', '2', '1', 'Rossi');
  assert.equal(result.base, 5);
  assert.equal(result.bonus, 4);
  assert.equal(result.total, 9);
  // La regola Codex rigorosa è intenzionalmente distinta: non viene ancora
  // attivata sullo storico finché non è approvato il cambio di criterio.
  assert.equal(DerbyRules.calcMatch('2', '1', 'Rossi,ross', '2', '1', 'Rossi').bonus, 2);
});

test('punteggi incompleti non producono punti', () => {
  assert.deepEqual(DerbyRules.legacyCalcMatch('', '1', '', '2', '1', ''), {
    base: 0, bonus: 0, total: 0, ready: false
  });
});


test('la sezione è chiamata Tornei nella navigazione senza cambiare la chiave interna', () => {
  const match = html.match(/<button[^>]*data-tab="coppe"[^>]*>([\s\S]*?)<\/button>/);
  assert.ok(match, 'deve restare collegata alla sezione interna coppe');
  assert.match(match[1], />\s*Tornei\s*</);
  assert.match(html, /<h2[^>]*>Tornei<\/h2>/);
  assert.doesNotMatch(match[1], /Minigiochi/);
});
