'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('la schermata celebrativa è presente ma subordinata a sessione e chiusura server-side', () => {
  assert.match(html, /id="champion-welcome"/);
  assert.match(html, /appState\\.supercoppa\\?\\.closedAt && appState\\.supercoppa\\?\\.champion === 'Lazio'/);
  assert.match(html, /id="champion-welcome-enter"/);
  assert.match(html, /welcome\\.classList\\.remove\\('hidden'\\)/);
  assert.match(html, /champion-welcome'\\)\\.classList\\.add\\('hidden'\\)/);
});

test('la foto ha attribuzione e licenza compatibile dichiarate nella schermata', () => {
  assert.match(html, /Nicholas Gemini/);
  assert.match(html, /creativecommons\\.org\\/licenses\\/by-sa\\/3\\.0/);
  assert.match(html, /Immagine d'archivio, non della finale 2026/);
});

test('la PWA aggiorna la cache per distribuire la nuova schermata', () => {
  assert.match(worker, /const cacheName = prefix \\+ 'v35';/);
});
