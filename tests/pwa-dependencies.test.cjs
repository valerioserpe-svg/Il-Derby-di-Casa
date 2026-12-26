'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

// Keep this inventory explicit until CDN assets can be replaced by a verified local build.
test('external presentation dependencies are documented and never treated as offline cache assets', () => {
  assert.match(html, /https:\/\/cdn\\.tailwindcss\\.com/);
  assert.match(html, /https:\/\/fonts\\.googleapis\\.com/);
  assert.match(html, /https:\/\/fonts\\.gstatic\\.com/);
  assert.doesNotMatch(worker, /cdn\\.tailwindcss\\.com|fonts\\.googleapis\\.com|fonts\\.gstatic\\.com/);
});

test('local Inter and Barlow font fallbacks are precached for offline rendering', () => {
  assert.match(css, /@font-face\\s*\\{[^}]*font-family:Inter;[^}]*url\\(inter\\.woff2\\)/s);
  assert.match(css, /@font-face\\s*\\{[^}]*font-family:Barlow;[^}]*url\\(barlow\\.woff2\\)/s);
  assert.match(worker, /'inter\\.woff2'/);
  assert.match(worker, /'barlow\\.woff2'/);
});

test('the service worker keeps navigation fallback local and bypasses authenticated and cross-origin requests', () => {
  assert.match(worker, /if \\(request\\.mode === 'navigate'\\)[\\s\\S]*?catch \\(error\\)[\\s\\S]*?cache\\.match\\(files\\[0\\]\\)/);
  assert.match(worker, /if \\(request\\.method !== 'GET' \\|\\| request\\.headers\\.has\\('authorization'\\)\\) return/);
  assert.match(worker, /if \\(url\\.origin !== self\\.location\\.origin\\) return/);
});

test('semantic design tokens are additive and do not replace the existing compatibility tokens', () => {
  for (const token of ['--derby-color-ink','--derby-color-primary','--derby-color-valerio','--derby-color-clarissa','--derby-space-4','--derby-radius-card']) {
    assert.match(css, new RegExp(token));
  }
  assert.match(css, /--ink:/);
  assert.match(css, /--blue:/);
  assert.match(css, /--green:/);
  assert.match(css, /--sky:/);
});
