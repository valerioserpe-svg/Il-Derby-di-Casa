'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const tailwind = fs.readFileSync(path.join(root, 'tailwind.generated.css'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('Tailwind and web fonts are local build assets, with no runtime CDN dependency', () => {
  assert.doesNotMatch(html, /cdn\\.tailwindcss\\.com|fonts\\.googleapis\\.com|fonts\\.gstatic\\.com/);
  assert.match(html, /href=["']\\.\\/tailwind\\.generated\\.css["']/);
  assert.match(worker, /'tailwind\\.generated\\.css'/);
  assert.doesNotMatch(worker, /cdn\\.tailwindcss\\.com|fonts\\.googleapis\\.com|fonts\\.gstatic\\.com/);
});

test('the compiled Tailwind stylesheet contains the app utilities and custom participant palette', () => {
  assert.match(tailwind, /\\.flex\\s*\\{/);
  assert.match(tailwind, /\\.bg-slate-100\\s*\\{/);
  assert.match(tailwind, /\\.text-valerio-700\\s*\\{/);
  assert.match(tailwind, /\\.text-clarissa-700\\s*\\{/);
  assert.ok(tailwind.length > 20000, 'the generated stylesheet should contain the Tailwind preflight and utilities');
});

test('local Inter and Barlow font fallbacks are available for offline rendering', () => {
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
