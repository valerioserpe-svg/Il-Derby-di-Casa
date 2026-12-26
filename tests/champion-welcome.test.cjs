'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('post-login welcome resolves Supercoppa champion independently of formal closure', () => {
  assert.match(html, /id="champion-welcome"/);
  assert.match(app, /function resolveChampionWelcome\(\)/);
  assert.match(app, /cup\.winner\?\.r === 'Lazio'/);
  assert.match(app, /cup\.esito90\?\.r === '2'/);
  assert.match(app, /cup\.scarto90\?\.r === '-1'/);
  assert.match(app, /cup\.extra\?\.r === 'No'/);
  assert.match(app, /if \(cupChampion\)/);
  assert.match(app, /Supercoppa Italiana/);
  assert.match(app, /showChampionWelcomeIfNeeded\(\)/);
});

test('first-half title is assigned only after 19 completed matchdays and no tie', () => {
  assert.match(app, /playedDays\s*>=\s*19/);
  assert.match(app, /v\s*!==\s*c/);
  assert.match(app, /CAMPIONI · GIRONE D’ANDATA/);
});

test('welcome screen uses the Derby logo, can be dismissed, and is session-scoped', () => {
  assert.match(app, /icon-192\.png/);
  assert.match(html, /id="champion-welcome-enter"/);
  assert.match(app, /derby-champion-welcome-seen:/);
  assert.match(app, /sessionStorage\.setItem/);
  assert.doesNotMatch(app, /Special:FilePath\/Supporters_of_SS_Lazio/);
});

test('champion welcome respects iPhone safe areas and dynamic viewport', () => {
  assert.match(html, /#champion-welcome\s*\{[\s\S]*?min-height:\s*100dvh/);
  assert.match(html, /env\(safe-area-inset-top\)/);
  assert.match(html, /env\(safe-area-inset-bottom\)/);
});

test('PWA cache is updated for the champion welcome screen', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v55';/);
  assert.match(html, /champion-stadium/);
  assert.match(worker, /champion-stadium/);
});

test('champion welcome is a keyboard-contained modal and restores focus', () => {
  assert.match(html, /aria-describedby="champion-welcome-message"/);
  assert.match(html, /aria-modal="true"[^>]*role="dialog"[^>]*tabindex="-1"/);
  assert.match(app, /championWelcomeReturnFocus/);
  assert.match(app, /function dismissChampionWelcome\(\)/);
  assert.match(app, /event\.key === 'Escape'/);
  assert.match(app, /event\.key !== 'Tab'/);
  assert.match(app, /event\.shiftKey/);
  assert.match(app, /focusable\[0\]/);
  assert.match(app, /focusable\[focusable\.length - 1\]/);
  assert.match(app, /target\.focus\(\{ preventScroll: true \}\)/);
  assert.match(app, /champion-welcome-enter'\)\.onclick = \(\) => \{\s*dismissChampionWelcome\(\)/);
});
