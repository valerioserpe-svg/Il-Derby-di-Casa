'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function resolveChampionWelcome()');
const end = html.indexOf('function showChampionWelcomeIfNeeded()', start);
const resolver = html.slice(start, end);

test('Supercoppa celebration is independent of first-half matchday completion', () => {
  assert.match(resolver, /if \(cup\.champion\)/);
  assert.doesNotMatch(resolver.slice(0, resolver.indexOf('const playedDays')), /playedDays|valerioPts|clarissaPts/);
  assert.match(resolver, /key: 'supercoppa'/);
});

test('first-half celebration remains a separate award after 19 played days', () => {
  assert.match(resolver, /playedDays >= 19/);
  assert.match(resolver, /key: 'andata'/);
});

test('session-level welcome remains reusable for each distinct competition', () => {
  assert.match(html, /derby-champion-welcome-seen:/);
  assert.match(html, /overlay\.dataset\.award = award\.key/);
});
