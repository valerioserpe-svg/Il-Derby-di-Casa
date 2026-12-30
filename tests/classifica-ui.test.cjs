'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootCss = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
const testCss = fs.readFileSync(path.join(__dirname, '..', 'test', 'style.css'), 'utf8');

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
