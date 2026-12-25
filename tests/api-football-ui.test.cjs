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
  assert.match(app, /async function refreshFootballResults\(options = \{\}\)/);
  assert.match(sync, /async footballFixtures\(from, to, round = ''\)/);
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
  assert.match(worker, /const cacheName = prefix \+ 'v52';/);
});

test('Serie A shows the complete API-Football matchday and shares automatic refresh with the Schedina', () => {
  assert.match(html, /id="seriea-refresh-btn"/);
  assert.match(html, /id="seriea-refresh-status"/);
  assert.match(app, /function renderSerieA\(\)/);
  assert.match(app, /const fixtures = \[\.\.\.footballFixtures\]/);
  assert.match(app, /function startFootballAutoRefresh\(\)/);
  assert.match(app, /}, 600000\)/);
  assert.match(app, /footballFixtures = fixtures/);
  assert.match(app, /setFootballStatus\(message \+ ' · Tabellone Serie A aggiornato\.'/);
});

test('Serie A requests the active API-Football round even when the Schedina has no matches', () => {
  assert.match(app, /function buildSchedinaFromFixtures\(fixtures\)/);
  assert.match(app, /const round = 'Regular Season - ' \+ Number\(state\.md\)/);
  assert.match(app, /client\.footballFixtures\(null, null, round\)/);
  assert.match(sync, /async footballFixtures\(from, to, round = ''\)/);
  assert.match(edge, /isValidRound\(round\)/);
  assert.match(edge, /providerUrl\.searchParams\.set\("round", round as string\)/);
});

test('Serie A retries after a transient Cloud sync lock instead of waiting ten minutes', () => {
  assert.match(app, /footballRetryTimer = setTimeout\([\s\S]*1800\)/);
  assert.match(app, /Sincronizzazione Cloud in corso: riprovo automaticamente/);
  assert.match(app, /clearTimeout\(footballRetryTimer\)/);
  assert.match(worker, /const cacheName = prefix \+ 'v52';/);
});

test('API-Football failures expose safe provider diagnostics without exposing credentials', () => {
  assert.match(edge, /diagnostic_code: "provider_http_error"/);
  assert.match(edge, /provider_status: providerResponse\.status/);
  assert.match(edge, /provider_payload_error/);
  assert.match(sync, /diagnosticCode: result\?\.diagnostic_code/);
  assert.match(sync, /providerStatus: result\?\.provider_status/);
  assert.match(app, /Verificare chiave API-Football e abilitazione del campionato/);
  assert.doesNotMatch(edge + app + sync, /API_FOOTBALL_KEY\s*[:=]\s*["'][^"']+/);
});

test('API-Football plan restrictions load the official 17th matchday fallback without overwriting existing predictions', () => {
  assert.match(edge, /provider_plan_restricted/);
  assert.match(app, /function officialSerieARound17Fixtures\(\)/);
  assert.match(app, /2027-01-02T12:30:00\+01:00/);
  assert.match(app, /2027-01-03T20:45:00\+01:00/);
  assert.match(app, /footballFixtures = officialSerieARound17Fixtures\(\)/);
  assert.match(app, /if \(state\.md16\.length \|\| !fixtures\.length\) return false/);
  assert.match(app, /Aggiornamento automatico dei risultati sospeso/);
  assert.match(worker, /const cacheName = prefix \+ 'v52';/);
});
