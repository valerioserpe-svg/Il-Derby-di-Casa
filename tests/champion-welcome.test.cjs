'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8');

test('post-login welcome resolves Supercoppa champion independently of formal closure', () => {
  assert.match(html, /id="champion-welcome"/);
  assert.match(html, /function resolveChampionWelcome\(\)/);
  assert.match(html, /cup\.winner\?\.r === 'Lazio'/);
  assert.match(html, /cup\.esito90\?\.r === '2'/);
  assert.match(html, /cup\.scarto90\?\.r === '-1'/);
  assert.match(html, /cup\.extra\?\.r === 'No'/);
  assert.match(html, /if \(cupChampion\)/);
  assert.match(html, /Supercoppa Italiana/);
  assert.match(html, /showChampionWelcomeIfNeeded\(\)/);
});

test('first-half title is assigned only after 19 completed matchdays and no tie', () => {
  assert.match(html, /playedDays >= 19/);
  assert.match(html, /valerio !== clarissa/);
  assert.match(html, /CAMPIONI · GIRONE D’ANDATA/);
});

test('welcome screen uses only the Derby logo, can be dismissed, and is session-scoped', () => {
  assert.match(html, /src="\.\/icon-192\.png"/);
  assert.match(html, /id="champion-welcome-enter"/);
  assert.match(html, /derby-champion-welcome-seen:/);
  assert.match(html, /sessionStorage\.setItem/);
  assert.doesNotMatch(html, /Special:FilePath\/Supporters_of_SS_Lazio/);
});

test('PWA cache is updated for the champion welcome screen', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v39';/);
  assert.match(html, /champion-stadium/);\n  assert.match(worker, /champion-stadium/);\n});\n