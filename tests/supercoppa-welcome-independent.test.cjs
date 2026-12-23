'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function resolveChampionWelcome()');
const end = html.indexOf('function showChampionWelcomeIfNeeded()', start);
const resolver = html.slice(start, end);

test('Supercoppa screen resolves from verified real result independently of first-half progress', () => {
  assert.match(resolver, /cup\.winner\?\.r === 'Lazio'/);
  assert.match(resolver, /cup\.esito90\?\.r === '2'/);
  assert.match(resolver, /cup\.scarto90\?\.r === '-1'/);
  assert.match(resolver, /cup\.extra\?\.r === 'No'/);
  assert.match(resolver, /if \(cupChampion\)/);
  assert.doesNotMatch(resolver.slice(0, resolver.indexOf('const playedDays')), /playedDays|valerioPts|clarissaPts/);
});

test('first-half celebration is a separate later award', () => {
  assert.match(resolver, /playedDays >= 19/);
  assert.match(resolver, /key: 'andata'/);
});

test('session-level welcome remains reusable for each distinct competition', () => {
  assert.match(html, /derby-champion-welcome-seen:/);
  assert.match(html, /overlay\.dataset\.award = award\.key/);
});
