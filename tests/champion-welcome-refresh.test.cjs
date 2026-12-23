'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('champion welcome is re-evaluated after authoritative cloud state updates', () => {
  const apply = html.slice(html.indexOf('function applyRemoteState'), html.indexOf('function setLoginMessage'));
  assert.match(apply, /if \(appStarted\) showChampionWelcomeIfNeeded\(\)/);
  assert.match(apply, /renderAll\(\);[\s\S]*showChampionWelcomeIfNeeded\(\)/);
});
