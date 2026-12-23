'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fn = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'derby-auth', 'index.ts'), 'utf8');

test('Supercoppa welcome uses the same Lazio crest as the competition section', () => {
  assert.match(html, /id="champion-welcome-crest"/);
  assert.match(html, /award\.key === 'supercoppa'/);
  assert.match(html, /media\.api-sports\.io\/football\/teams\/487\.png/);
  assert.match(html, /Logo Il Derby di Casa/);
});

test('close competition button is wired to the server action', () => {
  assert.match(html, /getElementById\('sc-close-btn'\)\.addEventListener\('click', closeSupercoppa\)/);
  assert.match(html, /callDerbyAuth\('close_competition', \{ competition: 'supercoppa' \}\)/);
  assert.match(html, /if \(!loaded \|\| !appState\.supercoppa\?\.closedAt\)/);
  assert.match(fn, /body\.action==="close_competition"/);
  assert.match(fn, /canCloseSupercoppa\(cup\)/);
  assert.match(fn, /cup\.closedAt=new Date\(\)\.toISOString\(\)/);
});
