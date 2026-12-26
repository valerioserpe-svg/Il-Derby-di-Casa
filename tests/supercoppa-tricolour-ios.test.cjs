'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const serviceWorker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('tricolour stadium artwork is scoped only to the Supercoppa celebration', () => {
  assert.match(html, /#champion-welcome\[data-award="supercoppa"\] \.champion-photo/);
  assert.match(serviceWorker, /supercoppa-lazio-celebration\.svg/);
  assert.match(html, /id="champion-welcome-crest"/);
  assert.match(app, /award\.key==='supercoppa'/);
  assert.match(app, /media\.api-sports\.io\/football\/teams\/487\.png/);
  assert.match(serviceWorker, /cacheName = prefix \+ 'v57'/);
});

test('iOS viewport keeps safe areas without disabling user zoom', () => {
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover"/);
  assert.match(html, /env\(safe-area-inset-top\)/);
  assert.match(html, /env\(safe-area-inset-bottom\)/);
  assert.match(html, /#app-shell input, #app-shell select, #app-shell textarea \{ font-size: 16px; \}/);
  assert.match(html, /#login-screen input, #login-screen select, #login-screen textarea \{ font-size: 16px; \}/);
  assert.doesNotMatch(html, /maximum-scale\s*=|user-scalable\s*=\s*no/i);
});
