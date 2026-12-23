'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const sync = fs.readFileSync(path.join(root, 'sync.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const edge = fs.readFileSync(path.join(root, 'supabase', 'functions', 'football-data', 'index.ts'), 'utf8');

test('API-Football is called from the authenticated Edge Function, not directly from the browser', () => {
  assert.match(html, /id="football-refresh-btn"/);
  assert.match(app, /async function refreshFootballResults\(\)/);
  assert.match(sync, /async footballFixtures\(from, to\)/);
  assert.match(sync, /functions\/v1\/football-data/);
  assert.match(edge, /Deno\.env\.get\("API_FOOTBALL_KEY"\)/);
  assert.match(edge, /x-apisports-key/);
  assert.doesNotMatch(html + app + sync, /API_FOOTBALL_KEY|x-apisports-key/);
});

test('API-Football imports only finished real scores and saves them through the Cloud client', () => {
  assert.match(app, /new Set\(\['FT', 'AET', 'PEN'\]\)/);
  assert.match(app, /fixture\.goals\.home/);
  assert.match(app, /fixture\.goals\.away/);
  assert.match(app, /client\.edit\(\);[\s\S]*client\.sync\('save'\)/);
});

test('the browser refresh UI is covered by the browser smoke test and cache is versioned', () => {
  const browser = fs.readFileSync(path.join(root, 'tests', 'browser.cjs'), 'utf8');
  assert.match(browser, /football-refresh-btn/);
  assert.match(browser, /Il risultato ufficiale deve essere salvato nel Cloud/);
  assert.match(worker, /const cacheName = prefix \+ 'v42';/);
});
