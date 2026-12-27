'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const start = app.indexOf('function resolveChampionWelcome()');
const end = app.indexOf('function showChampionWelcomeIfNeeded()', start);
const resolver = app.slice(start, end);

test('Supercoppa screen resolves from verified real result independently of first-half progress', () => {
  assert.match(resolver, /cup\.winner\?\.r === 'Lazio'/);
  assert.match(resolver, /cup\.esito90\?\.r === '2'/);
  assert.match(resolver, /cup\.scarto90\?\.r === '-1'/);
  assert.match(resolver, /cup\.extra\?\.r === 'No'/);
  assert.match(resolver, /if \(cupChampion\)/);
  assert.doesNotMatch(resolver.slice(0, resolver.indexOf('const playedDays')), /playedDays|valerioPts|clarissaPts/);
});

test('first-half celebration is a separate later award', () => {
  assert.match(resolver, /playedDays\s*>=\s*19/);
  assert.match(resolver, /key\s*:\s*'andata'/);
});

test('session-level welcome remains reusable for each distinct competition', () => {
  assert.match(app, /derby-champion-welcome-seen:/);
  assert.match(app, /overlay\.dataset\.award\s*=\s*award\.key/);
});
