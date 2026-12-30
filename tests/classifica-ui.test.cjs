'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootCss = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
const testCss = fs.readFileSync(path.join(__dirname, '..', 'test', 'style.css'), 'utf8');
const releaseCss = fs.readFileSync(path.join(__dirname, '..', 'ui-release.css'), 'utf8');
const testReleaseCss = fs.readFileSync(path.join(__dirname, '..', 'test', 'ui-release.css'), 'utf8');

test('Classifica readability and action hierarchy styles are present in production and TEST', () => {
  for (const css of [rootCss, testCss]) {
    assert.match(css, /#app-shell #tab-home \.grid\.grid-cols-3 > div > :first-child/);
    assert.match(css, /font-size:\s*\.75rem/);
    assert.match(css, /#app-shell #tab-home #football-refresh-status/);
    assert.match(css, /data-derby-action="schedina"/);
    assert.match(css, /data-derby-action="supercoppa"/);
    assert.match(css, /#home-standings-to-albo:hover/);
    assert.match(css, /@media \(max-width: 360px\)/);
    assert.match(css, /prefers-reduced-motion: reduce/);
  }
});

test('production and TEST share the same presentation stylesheet', () => {
  assert.equal(rootCss, testCss);
});

test('release overrides load after legacy inline styles in production and TEST', () => {
  assert.equal(releaseCss, testReleaseCss);
  assert.ok(releaseCss.includes('#app-shell nav.derby-nav'));
  for (const html of [fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'test', 'index.html'), 'utf8')]) {
    assert.ok(html.indexOf('</style>') < html.indexOf('ui-release.css'), 'release CSS must load after the inline legacy styles');
  }
});
