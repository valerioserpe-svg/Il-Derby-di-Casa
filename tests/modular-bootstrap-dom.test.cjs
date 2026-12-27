'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const requiredIds = [
  'sync-warning', 'show-code', 'fixtures', 'fixtures-title',
  'new-md-form', 'new-md-text', 'new-md-btn', 'new-md-error',
  'volante-history', 'admin-history', 'volante-submit', 'admin-correct-submit',
  'volante-player', 'volante-match', 'volante-pick',
  'admin-code', 'admin-player', 'admin-match', 'admin-reason',
  'admin-home', 'admin-away', 'admin-scorers', 'settings', 'logout', 'export',
  'modal-message', 'cup-summary', 'day-progress', 'volante-remaining',
  'volante-status', 'admin-status'
];

function staticMarkup() {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

test('il DOM espone tutti i controlli richiesti dal bootstrap modulare', () => {
  const markup = staticMarkup();
  const present = new Set([...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const missing = requiredIds.filter(id => !present.has(id));
  assert.deepEqual(missing, [], 'Elementi DOM mancanti per app.js: ' + missing.join(', '));
});

test('i controlli Pronostico Volante e audit amministrativo hanno feedback accessibili', () => {
  const markup = staticMarkup();
  for (const id of ['volante-status', 'admin-status']) {
    assert.match(markup, new RegExp('id="' + id + '"[^>]*role="status"'));
  }
  assert.match(markup, /id="sync-warning"[^>]*role="alert"/);
});

test('gli ID del bootstrap sono univoci nel markup HTML statico', () => {
  const markup = staticMarkup();
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  assert.deepEqual(duplicates, [], 'ID duplicati: ' + duplicates.join(', '));
});


test('il Pronostico Volante non richiede un codice personale', () => {
  const markup = staticMarkup();
  assert.match(markup, /id="volante-player"/);
  assert.doesNotMatch(markup, /id="volante-code"/);
  assert.doesNotMatch(markup, /Codice personale[\s\S]{0,180}volante/i);
});
