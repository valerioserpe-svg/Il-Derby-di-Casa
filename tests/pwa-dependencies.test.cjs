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
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.ok(html.includes('./tailwind.generated.css'));
  assert.ok(worker.includes("'tailwind.generated.css'"));
  assert.doesNotMatch(worker, /cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test('the compiled Tailwind stylesheet contains the app utilities and custom participant palette', () => {
  for (const selector of ['.flex{', '.bg-slate-100{', '.text-valerio-700{', '.text-clarissa-700{']) {
    assert.ok(tailwind.includes(selector), 'missing generated utility ' + selector);
  }
  assert.ok(tailwind.length > 5000, 'the generated stylesheet should contain the Tailwind preflight and utilities');
});

test('local Inter and Barlow font fallbacks are available for offline rendering', () => {
  assert.match(css, /@font-face\s*\{[^}]*font-family:Inter;[^}]*url\(inter\.woff2\)/s);
  assert.match(css, /@font-face\s*\{[^}]*font-family:Barlow;[^}]*url\(barlow\.woff2\)/s);
  assert.ok(worker.includes("'inter.woff2'"));
  assert.ok(worker.includes("'barlow.woff2'"));
});

test('the service worker keeps navigation fallback local and bypasses authenticated and cross-origin requests', () => {
  assert.ok(worker.includes("if (request.mode === 'navigate')"));
  assert.ok(worker.includes("request.headers.has('authorization')"));
  assert.ok(worker.includes('url.origin !== self.location.origin'));
});
