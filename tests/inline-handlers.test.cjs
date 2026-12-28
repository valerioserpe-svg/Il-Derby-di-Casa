'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('published HTML does not contain inline event-handler attributes', () => {
  assert.doesNotMatch(html, /\son(?:click|change|input|submit|keydown|keyup|focus|blur)\s*=/i);
});

test('legacy navigation and save actions are delegated from explicit data attributes', () => {
  for (const action of [
    'schedina', 'supercoppa', 'save', 'cup-supercoppa',
    'cup-italia', 'cup-hub', 'badge', 'regole'
  ]) {
    assert.ok(html.includes('data-derby-action="' + action + '"'), 'missing action marker: ' + action);
  }
  assert.match(app, /document\.addEventListener\('click', event => \{/);
  assert.match(app, /trigger\.dataset\.derbyAction/);
  assert.match(app, /switchTab\('schedina'\)/);
  assert.match(app, /showCupView\('italia'\)/);
  assert.match(app, /saveStateNow\(\)/);
});


test('toast notifications are announced politely and atomically to assistive technology', () => {
  assert.match(html, /id="toast"[^>]*role="status"[^>]*aria-live="polite"[^>]*aria-atomic="true"/);
  assert.match(html, /id="toast-text"/);
  assert.match(app, /text\('toast-text', message\)/);
});
