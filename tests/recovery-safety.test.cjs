'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('JSON backup export serializes the in-memory state without saving to cloud', () => {
  const match = app.match(/\$\('export'\)\.onclick = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(match, 'the export handler should exist');
  const handler = match[1];
  assert.match(handler, /JSON\.stringify\(state, null, 2\)/);
  assert.match(handler, /new Blob\(\[JSON\.stringify/);
  assert.match(handler, /link\.download = 'Derby-di-Casa-G'/);
  assert.doesNotMatch(handler, /client\.sync|fetch\(|\.save\(/);
});

test('the current UI does not pretend to support importing a backup JSON', () => {
  assert.match(html, /id="export"[^>]*>Esporta backup JSON/);
  assert.doesNotMatch(html, /<input[^>]+type=["']file["']/i);
});
