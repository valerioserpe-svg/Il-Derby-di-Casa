'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const testHtml = fs.readFileSync(path.join(root, 'test', 'index.html'), 'utf8');
const testApp = fs.readFileSync(path.join(root, 'test', 'app.js'), 'utf8');
const sync = fs.readFileSync(path.join(root, 'sync.js'), 'utf8');
const fn = fs.readFileSync(path.join(root, 'supabase', 'functions', 'derby-auth', 'index.ts'), 'utf8');

test('Supercoppa welcome uses the same Lazio crest as the competition section', () => {
  assert.match(html, /id="champion-welcome-crest"/);
  assert.match(app, /award\.key==='supercoppa'/);
  assert.match(app, /media\.api-sports\.io\/football\/teams\/487\.png/);
  assert.match(app, /crest\.onerror=cup\?\(\)=>\{/);
  assert.match(html, /id="champion-welcome-crest-fallback"[^>]*>LAZ<\/span>/);
  assert.match(testHtml, /id="champion-welcome-crest-fallback"[^>]*>LAZ<\/span>/);
  assert.match(testApp, /crest\.onerror=cup\?\(\)=>\{/);
  assert.match(app, /Logo Il Derby di Casa/);
});

test('close competition button is wired to the authenticated sync client', () => {
  assert.match(html, /id="sc-close-btn"/);
  assert.match(app, /\$\('sc-close-btn'\)\.onclick = closeSupercoppa/);
  assert.match(sync, /async closeCompetition\(\)/);
  assert.match(sync, /this\.call\('close_competition'/);
  assert.match(app, /if\(state\.supercoppa\?\.closedAt\)return/);
  assert.match(fn, /body\.action==="close_competition"/);
  assert.match(fn, /canCloseSupercoppa\(cup\)/);
  assert.match(fn, /cup\.closedAt=new Date\(\)\.toISOString\(\)/);
});
