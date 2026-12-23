'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const sync = fs.readFileSync(path.join(root, 'sync.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('close flow confirms backend response and re-reads authoritative cloud state', () => {
  assert.match(app, /closure\?\.success/);
  assert.match(app, /await client\.sync\('reload'\)/);
  assert.match(app, /closure\.alreadyClosed/);
  assert.match(sync, /close_competition/);
  assert.match(app, /closeCompetitionArmed = false/);
});

test('closing errors distinguish validation conflict and show the actual result fields', () => {
  assert.match(app, /error\.status===409/);
  for (const key of ['esito90','scarto90','extra','winner']) assert.match(app, new RegExp(key));
});

test('PWA cache is versioned for this frontend release', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v40';/);
});
