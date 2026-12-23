'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('champion welcome is re-evaluated after authoritative cloud state updates', () => {
  const change = app.slice(app.indexOf('change(next, remote)'), app.indexOf('expire()'));
  assert.match(change, /if \(remote\)/);
  assert.match(change, /renderAll\(true\);[\s\S]*showChampionWelcomeIfNeeded\(\)/);
});
