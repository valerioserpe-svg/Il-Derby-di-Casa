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
const provider = fs.readFileSync(path.join(root, 'supabase', 'functions', 'football-data', 'bigballs.ts'), 'utf8');

test('Big Balls is called only from the authenticated Edge Function, never from the browser', () => {
  assert.match(html, /id="football-refresh-btn"/);
  assert.match(app, /async function refreshFootballResults\(options = \{\}\)/);
  assert.match(sync, /async footballFixtures\(from, to, round = ''\)/);
  assert.match(sync, /functions\/v1\/football-data/);
  assert.match(edge, /Deno\.env\.get\("BBS_API_KEY"\)/);
  assert.match(provider, /https:\/\/api\.bigballsdata\.com\/v1\/matches/);
  assert.match(provider, /Authorization: `Bearer \$\{apiKey\}`/);
  assert.doesNotMatch(html + app + sync, /BBS_API_KEY|api\.bigballsdata\.com/);
  assert.doesNotMatch(edge + provider, /API_FOOTBALL_KEY|x-apisports-key/);
});

test('official scores are imported only for completed matches and saved through the Cloud client', () => {
  assert.match(app, /new Set\(\['FT', 'AET', 'PEN'\]\)/);
  assert.match(app, /fixture\.goals\.home/);
  assert.match(app, /fixture\.goals\.away/);
  assert.match(app, /client\.edit\(\);[\s\S]*client\.sync\('save'\)/);
});

test('the browser refresh UI is covered by the browser smoke test and cache is versioned', () => {
  const browser = fs.readFileSync(path.join(root, 'tests', 'browser.cjs'), 'utf8');
  assert.match(browser, /football-refresh-btn/);
  assert.match(browser, /Il risultato ufficiale deve essere salvato nel Cloud/);
  assert.match(worker, /const cacheName = prefix \+ 'v66';/);
});

test('Serie A shows the complete matchday and shares automatic refresh with the Schedina', () => {
  assert.match(html, /id="seriea-refresh-btn"/);
  assert.match(html, /id="seriea-refresh-status"/);
  assert.match(app, /function renderSerieA\(\)/);
  assert.match(app, /const fixtures = \[\.\.\.footballFixtures\]/);
  assert.match(app, /function startFootballAutoRefresh\(\)/);
  assert.match(app, /}, 600000\)/);
  assert.match(app, /footballFixtures = fixtures/);
  assert.match(app, /setFootballStatus\(message \+ ' · Tabellone Serie A aggiornato\.'/);
});

test('Serie A asks for the selected round even when the Schedina has no matches', () => {
  assert.match(app, /function buildSchedinaFromFixtures\(fixtures\)/);
  assert.match(app, /const round = 'Regular Season - ' \+ Number\(state\.md\)/);
  assert.match(app, /client\.footballFixtures\(null, null, round\)/);
  assert.match(sync, /async footballFixtures\(from, to, round = ''\)/);
  assert.match(edge, /isValidRound\(round\)/);
  assert.match(provider, /searchParams\.set\("league", "seriea"\)/);
  assert.match(provider, /searchParams\.set\("page", String\(page\)\)/);
  assert.doesNotMatch(provider, /searchParams\.set\("offset"/);
  assert.match(provider, /fixture\.league\.round === round/);
  assert.match(edge, /selectBigBallsRound\(enrichedFixtures, round as string\)/);
  assert.match(edge, /isCompleteSerieARound\(fixtures\)/);
});

test('Serie A retries after a transient Cloud sync lock instead of waiting ten minutes', () => {
  assert.match(app, /footballRetryTimer = setTimeout\([\s\S]*1800\)/);
  assert.match(app, /Sincronizzazione dei dati in corso\. Riprovo automaticamente/);
  assert.match(app, /clearTimeout\(footballRetryTimer\)/);
  assert.match(worker, /const cacheName = prefix \+ 'v66';/);
});

test('Big Balls errors expose safe diagnostics without leaking provider credentials', () => {
  assert.match(edge, /diagnostic_code: status === 503 \? "provider_unauthorized"/);
  assert.match(edge, /diagnostic_code: "provider_invalid_payload"/);
  assert.match(edge, /diagnostic_code: "incomplete_round"/);
  assert.match(sync, /diagnosticCode: result\?\.diagnostic_code/);
  assert.doesNotMatch(sync, /API-Football|api-football/i);
  assert.doesNotMatch(edge + provider + app + sync, /BBS_API_KEY\s*[:=]\s*["'][^"']+/);
});

test('football-data logs safe stage diagnostics without exposing provider or auth secrets', () => {
  assert.match(edge, /safeErrorClass/);
  assert.match(edge, /safeErrorMessage/);
  assert.match(edge, /stage: "provider_fetch"/);
  assert.match(edge, /stage: "cache_read"/);
  assert.match(edge, /stage: "quota_claim"/);
  assert.match(edge, /stage: "provider_normalize"/);
  assert.match(edge, /stage: "round_select"/);
  assert.match(edge, /stage: "cache_write"/);
  assert.doesNotMatch(edge, /console\.(?:log|warn|error)\([^;]*(?:apiKey|DERBY_SESSION_SECRET|SUPABASE_SERVICE_ROLE_KEY)/);
});

test('football-data round-select diagnostics include requested round and sanitized label counts', () => {
  assert.match(edge, /requested_round: round/);
  assert.match(edge, /round_label_counts:/);
  assert.match(edge, /distinct_round_label_count:/);
  assert.match(edge, /slice\(0, 80\)/);
});

test('football client retries internal quota cooldown responses automatically', () => {
  assert.match(app, /error\.status === 429 && !diagnostic && Number\(error\.retryAfter\) > 0/);
  assert.match(app, /Il servizio sta rispettando il limite interno/);
  assert.match(app, /scheduleFootballRoundIndexResume\(Number\(error\.retryAfter\)\)/);
  assert.match(app, /scheduleFootballRoundIndexResume/);
});

test('football client exposes round-index progress for bounded automatic retries', () => {
  assert.ok(sync.includes('roundIndexProgress: result?.round_index_progress'));
  assert.match(app, /diagnostic === 'round_index_building'/);
  assert.match(app, /scheduleFootballRoundIndexResume/);
  assert.match(app, /scheduleFootballRoundIndexResume\(retryAfter\)/);
});

test('Big Balls matchday metadata is list-first and detail fallback is disabled pending contract proof', () => {
  assert.match(provider, /"Bbs-Version": "2026-11-09"/);
  assert.match(provider, /round_present_count/);
  assert.match(provider, /round_string_count/);
  assert.match(edge, /const listRound = fixture\.league\?\.round/);
  assert.match(edge, /round_list_metadata_missing/);
  assert.doesNotMatch(edge, /edgeRuntime\.waitUntil|fetchBigBallsMatchRounds|runBigBallsRoundIndexWorker/);
  assert.match(app, /diagnostic === 'round_list_metadata_missing'/);
  assert.ok(sync.includes('roundIndexProgress: result?.round_index_progress'));
  assert.doesNotMatch(edge, /round.*(?:guess|infer).*date/i);
});

test('API-Football legacy implementation has been removed', () => {
  const logic = fs.readFileSync(path.join(root, 'supabase', 'functions', 'football-data', 'logic.ts'), 'utf8');
  assert.doesNotMatch(edge + provider + app + sync + logic, /API_FOOTBALL_KEY|x-apisports-key|v3\\.football\\.api-sports\\.io|API-Football|api-football/i);
});

test('an incomplete Big Balls round is never published or cached and existing predictions remain untouched', () => {
  assert.match(edge, /Il provider non ha restituito tutte le 10 partite/);
  assert.match(edge, /if \(byRound && !isCompleteSerieARound\(fixtures\)\)/);
  assert.match(edge, /football_api_cache/);
  assert.match(app, /if \(state\.md16\.length \|\| !fixtures\.length\) return false/);
  assert.doesNotMatch(app, /API-Football|api-football|provider_plan_restricted/);
  assert.match(provider, /new Set\(fixtures\.map\(fixture => fixture\.source_id\)\)/);
});

test('Big Balls cache hit is checked before consuming refresh quota and uses a 60-second TTL', () => {
  const cacheRead = edge.indexOf('.from("football_api_cache")');
  const quotaClaim = edge.indexOf('.rpc("claim_football_api_request"');
  assert.ok(cacheRead >= 0 && quotaClaim > cacheRead, 'La cache deve essere controllata prima della quota');
  assert.match(edge, /isCacheFresh\(cached, now\)/);
  assert.match(edge, /Date\.now\(\) \+ 60000/);
});

test('long matchday enrichment timeout applies only to football fixtures', () => {
  const genericCall = sync.indexOf('async call(');
  const genericTimeout = sync.indexOf('controller.abort(), 15000', genericCall);
  const footballCall = sync.indexOf('async footballFixtures(');
  const footballTimeout = sync.indexOf('controller.abort(), 90000', footballCall);
  assert.ok(genericCall >= 0 && genericTimeout > genericCall);
  assert.ok(footballCall > genericCall && footballTimeout > footballCall);
});
test('Big Balls missing list rounds use bounded detail enrichment instead of failing closed', () => {
  assert.match(edge, /fetchBigBallsMatchRounds/);
  assert.match(edge, /retryableIds\.slice\(0, Math\.min\(10/);
  assert.match(edge, /round_index_building/);
  assert.doesNotMatch(edge, /runBigBallsRoundIndexWorker/);
});

test('Big Balls list diagnostics are minimized and include the provider response version', () => {
  assert.match(edge, /provider_list_contract/);
  assert.match(provider, /Bbs-Version/);
  assert.match(provider, /round_present_count/);
  assert.match(provider, /round_other_type_count/);
  assert.doesNotMatch(provider, /console\.(?:log|info|warn)\([^)]*(?:apiKey|Authorization|match\.id|home\.name)/);
});

test('round index retry survives reload and resumes only when the page becomes active', () => {
  assert.match(app, /derby-football-round-index-pending/);
  assert.match(app, /getFootballRoundIndexRetryAt/);
  assert.match(app, /scheduleFootballRoundIndexResume/);
  assert.match(app, /document\.addEventListener\('visibilitychange'/);
  assert.doesNotMatch(app, /footballRoundIndexRetries\s*<\s*5/);
});

test('Big Balls uses official list round metadata before detail fallback and repairs cached nulls', () => {
  assert.match(provider, /const round = typeof input\.round === "string"/);
  assert.match(edge, /const listRound = fixture\.league\?\.round/);
  assert.match(edge, /savedRounds\[fixture\.source_id\] = listRound/);
  assert.match(edge, /filter\(fixture => !isValidRound\(savedRounds\[fixture\.source_id\]\)\)/);
  assert.match(provider, /typeof rounds\[id\] !== "string"/);
  assert.match(provider, /return \{ id, ok: false as const \}/);
});

test('Big Balls detail enrichment is bounded, resumable and logs only aggregate provider diagnostics', () => {
  assert.match(provider, /fetchBigBallsMatchRounds/);
  assert.match(provider, /const concurrency = 2/);
  assert.match(edge, /retryableIds\.slice\(0, Math\.min\(10/);
  assert.match(edge, /round_index_building/);
  assert.match(edge, /http_status_counts: lookup\.httpStatusCounts/);
  assert.match(edge, /failure_counts: lookup\.failureCounts/);
  assert.doesNotMatch(edge, /console\.(?:log|info|warn)\([^)]*(?:source_id|fixture\.id|home\.name|away\.name)/);
});

test('Big Balls missing round contract exposes resumable progress and bounded retry guidance', () => {
  assert.match(edge, /round_index_building/);
  assert.match(edge, /retry_after_seconds: retryAfter/);
  assert.match(edge, /round_index_progress/);
  assert.match(app, /scheduleFootballRoundIndexResume/);
});
