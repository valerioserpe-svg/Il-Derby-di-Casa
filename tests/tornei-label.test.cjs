'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('Tornei usa un glifo distinto dall’Albo d’Oro', () => {
  const albo = html.match(/<button[^>]*data-tab="albo"[^>]*>([\\s\\S]*?)<\\/button>/);
  const tornei = html.match(/<button[^>]*data-tab="coppe"[^>]*>([\\s\\S]*?)<\\/button>/);
  assert.ok(albo && tornei, 'Schede Albo d’Oro e Tornei non trovate');
  const icon = block => block.match(/<svg class="nav-icon"[\\s\\S]*?<\\/svg>/)?.[0];
  assert.ok(icon(albo[1]) && icon(tornei[1]), 'Glifi di navigazione non trovati');
  assert.notEqual(icon(tornei[1]), icon(albo[1]), 'Tornei non deve riutilizzare il glifo dell’Albo d’Oro');
  assert.match(icon(tornei[1]), /M4 4h5v5H4z/);
});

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
