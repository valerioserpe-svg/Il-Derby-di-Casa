'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('la voce di navigazione e il titolo della sezione mostrano Tornei', () => {
  const tab = html.match(/<button[^>]*data-tab="coppe"[^>]*>([\s\S]*?)<\/button>/);
  assert.ok(tab, 'Tab tecnica coppe non trovata');
  assert.match(tab[1], />\s*Tornei\s*</);
  assert.match(html, /<h2[^>]*>Tornei<\/h2>/);
  assert.doesNotMatch(tab[1], /Minigiochi/);
});

test('la navigazione aggiorna lo stato selezionato per ogni scheda', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /button\.classList\.toggle\('bg-clarissa-50', selected\)/);
  assert.match(app, /button\.classList\.toggle\('text-slate-500', !selected\)/);
  assert.match(app, /button\.setAttribute\('aria-current', 'page'\)/);
});
