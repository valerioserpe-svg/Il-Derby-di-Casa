'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const requiredIds = [
  "sync-warning",
  "show-code",
  "fixtures",
  "fixtures-title",
  "new-md-form",
  "new-md-text",
  "new-md-btn",
  "new-md-error",
  "volante-history",
  "admin-history",
  "volante-submit",
  "admin-correct-submit",
  "volante-player",
  "volante-code",
  "volante-match",
  "volante-pick",
  "admin-code",
  "admin-player",
  "admin-match",
  "admin-reason",
  "admin-home",
  "admin-away",
  "admin-scorers",
  "settings",
  "logout",
  "export",
  "modal-message",
  "cup-summary",
  "day-progress",
  "volante-remaining",
  "volante-status",
  "admin-status"
];

test('il DOM espone tutti i controlli richiesti dal bootstrap modulare', () => {
  const present = new Set([...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]));
  const missing = requiredIds.filter(id => !present.has(id));
  assert.deepEqual(missing, [], 'Elementi DOM mancanti per app.js: ' + missing.join(', '));
});

test('i controlli Pronostico Volante e audit amministrativo hanno form e feedback accessibili', () => {
  for (const id of ['volante-player','volante-code','volante-match','volante-pick','admin-player','admin-code','admin-match','admin-reason','admin-home','admin-away','admin-scorers']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  for (const id of ['volante-status','admin-status','sync-warning']) {
    assert.match(html, new RegExp('id="' + id + '"[^>]*role="status"|id="' + id + '"[^>]*role="alert"'));
  }
});
