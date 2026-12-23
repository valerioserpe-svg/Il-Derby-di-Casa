'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8');

test('close flow confirms backend response and re-reads authoritative cloud state', () => {
  assert.match(html, /closure\?\.success/);
  assert.match(html, /await pullFromCloud\(false\)/);
  assert.match(html, /closure\.alreadyClosed/);
  assert.match(html, /Risultati reali incompleti o non coerenti/);
  assert.match(html, /closeCompetitionArmed = false/);
});

test('closing errors distinguish validation conflict and show the actual result fields', () => {
  assert.match(html, /error\.status === 409/);
  for (const key of ['esito90','scarto90','extra','winner']) assert.match(html, new RegExp(key));
});

test('PWA cache is versioned for this frontend release', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v37';/);
});
