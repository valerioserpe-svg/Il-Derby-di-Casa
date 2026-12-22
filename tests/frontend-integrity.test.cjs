'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('gli script JavaScript incorporati in index.html sono sintatticamente validi', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/.test(match[1]))
    .map(match => match[2])
    .filter(source => source.trim());
  assert.ok(scripts.length > 0, 'Nessuno script inline trovato');
  scripts.forEach((source, index) => {
    assert.doesNotThrow(() => new vm.Script(source, { filename: 'index.html:inline-script-' + index }));
  });
});

test('tutti gli asset locali precache dichiarati dal service worker esistono', () => {
  const match = /const files = \[([\s\S]*?)\]\.map\(/.exec(worker);
  assert.ok(match, 'Elenco asset PWA non trovato');
  const files = [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
  assert.ok(files.includes('index.html'));
  assert.ok(!files.includes('service-worker.js'), 'Il service worker non deve precache sé stesso');
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(root, file)), 'Asset PWA mancante: ' + file);
  }
});

test('la schermata Supercoppa contiene i quattro pronostici e i riepiloghi dei punti', () => {
  for (const id of ['cup-view-supercoppa', 'sc-form', 'sc-v-total', 'sc-c-total', 'sc-winner-banner']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /function renderSupercoppa\s*\(/);
  assert.match(html, /function updateSupercoppaTotals\s*\(/);
  for (const key of ['esito90', 'scarto90', 'extra', 'winner']) {
    assert.match(html, new RegExp("key: '" + key + "'"));
  }
});

test('i workflow GitHub non distribuiscono Edge Function o secrets Supabase', () => {
  const workflows = path.join(root, '.github', 'workflows');
  for (const file of fs.readdirSync(workflows).filter(name => /\\.ya?ml$/i.test(name))) {
    const source = fs.readFileSync(path.join(workflows, file), 'utf8');
    assert.doesNotMatch(source, /supabase\\s+(functions\\s+deploy|secrets\\s+set)/i, 'Deploy Supabase non consentito nel workflow: ' + file);
  }
});

test('il service worker usa una versione cache esplicita', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v\d+';/);
});
