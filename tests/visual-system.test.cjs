'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const testCss = fs.readFileSync(path.join(root, 'test', 'style.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('Professional UI styles remain mirrored in the isolated TEST PWA', () => {
  assert.equal(testCss, css, 'test/style.css must be byte-identical to style.css');
  assert.match(css, /Derby Professional UI/);
  assert.match(css, /#home-standings-to-albo/);
  assert.match(css, /#app-shell \.match-card/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /href="\.\/style\.css"/);
});

test('Primary navigation and keyboard skip link have accessible names and targets', () => {
  assert.match(html, /skip-link/);
  assert.match(html, /id="app-main"/);
  assert.match(html, /aria-label="Navigazione principale"/);
  assert.match(css, /\.skip-link:focus/);
  assert.match(css, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(css, /safe-area-inset-bottom/);
});

test('The established Derby design tokens remain present', () => {
  assert.match(css, /--ink:\s*#0b2546/i);
  assert.match(css, /--blue:\s*#095dbf/i);
  assert.match(css, /--green:\s*#087557/i);
  assert.match(css, /--sky:\s*#1261bf/i);
  assert.match(css, /font-family:Inter/);
  assert.match(css, /font-family:Barlow/);
});


test('Only the selected app tab is visible; the flex panel style never overrides hidden', () => {
  assert.match(css, /#app-shell \.tab-panel\.hidden\s*\{\s*display:\s*none\s*!important;\s*\}/);
  assert.match(html, /id="tab-home" class="tab-panel/);
  assert.match(html, /id="tab-schedina" class="tab-panel hidden/);
  assert.match(html, /id="tab-albo" class="tab-panel hidden/);
});


test('Primary navigation delegates taps from icons and labels to the owning button', () => {
  assert.match(css, /#app-shell nav\.derby-nav \{[^}]*pointer-events:\s*auto/s);
  assert.match(css, /#app-shell nav\.derby-nav \.nav-btn > \* \{\s*pointer-events:\s*none/s);
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /primaryNavigation\.addEventListener\('click'/);
  assert.match(app, /event\.target\.closest\('button\[data-tab\]'\)/);
});


test('Primary navigation fits the viewport at mobile and desktop breakpoints', () => {
  assert.match(css, /#app-shell nav\.derby-nav\s*\{[^}]*position:\s*fixed\s*!important/);
  assert.match(css, /@media \(min-width:\s*1024px\)\s*\{[^}]*#app-shell nav\.derby-nav\s*\{[^}]*position:\s*sticky\s*!important/s);
  assert.match(css, /#app-shell nav\.derby-nav\s*\{[^}]*inset-inline:\s*0\s*!important/s);
  assert.match(html, /nav aria-label="Navigazione principale" class="derby-nav/);
});
