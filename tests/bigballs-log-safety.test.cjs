'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const edge = fs.readFileSync(path.join(root, 'supabase/functions/football-data/index.ts'), 'utf8');
const provider = fs.readFileSync(path.join(root, 'supabase/functions/football-data/bigballs.ts'), 'utf8');

function extractLoggerCalls(source) {
  const calls = [];
  const pattern = /console\.(?:log|info|warn|error)\s*\(/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const open = source.indexOf('(', match.index);
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let i = open; i < source.length; i++) {
      const char = source[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === quote) quote = null;
        continue;
      }
      if (char === '"' || char === "'" || char === String.fromCharCode(96)) {
        quote = char;
        continue;
      }
      if (char === '(') depth++;
      if (char === ')' && --depth === 0) {
        calls.push(source.slice(match.index, i + 1));
        pattern.lastIndex = i + 1;
        break;
      }
    }
  }
  return calls;
}

test('Big Balls diagnostic source contains no per-match contract payload', () => {
  assert.doesNotMatch(edge + provider, /contractDiagnostics|contract_diagnostics/);
  assert.doesNotMatch(edge + provider, /detailKeys|leagueKeys/);
});

test('Big Balls logger arguments never include match identifiers or provider payloads', () => {
  const calls = extractLoggerCalls(edge + '\n' + provider);
  assert.ok(calls.length > 0, 'Expected structured diagnostics to be present');
  for (const call of calls) {
    assert.doesNotMatch(call, /\b(?:id|source_?id|match_?id|fixture_?id|detailKeys|leagueKeys|contractDiagnostics|contract_diagnostics|payload|home|away)\s*:/i,
      'Unsafe diagnostic field in logger call');
    assert.doesNotMatch(call, /\b(?:fixture|match|detail|row|result)\.(?:id|source_?id|home|away)\b/i,
      'Per-match data referenced by logger call');
  }
});

test('Big Balls detail diagnostics expose aggregate counters only', () => {
  assert.match(edge, /http_status_counts:\s*lookup\.httpStatusCounts/);
  assert.match(edge, /failure_counts:\s*lookup\.failureCounts/);
  assert.match(edge, /batch_size:\s*lookup\.requestsMade/);
  assert.match(edge, /failed_count:\s*lookup\.failed\.length/);
  assert.doesNotMatch(edge, /lookup\.contractDiagnostics/);
});
