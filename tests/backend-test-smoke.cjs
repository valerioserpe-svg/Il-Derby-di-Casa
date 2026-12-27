'use strict';

const assert = require('node:assert/strict');

const projectUrl = 'https://zpzoneiujrmffibwefwv.supabase.co';
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

async function post(functionName, body, token = publishableKey) {
  assert.ok(publishableKey, 'Set SUPABASE_PUBLISHABLE_KEY or SUPABASE_ANON_KEY to the current TEST public key');
  const response = await fetch(projectUrl + '/functions/v1/' + functionName, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

async function main() {
  const invalid = 'derby-ci-invalid-credential-never-a-real-code';
  const outcomes = {};

  outcomes.shared = await post('derby-auth', { action: 'login', code: invalid });
  outcomes.participantV = await post('derby-auth', { action: 'participant_login', participant: 'v', code: invalid });
  outcomes.participantC = await post('derby-auth', { action: 'participant_login', participant: 'c', code: invalid });
  outcomes.admin = await post('derby-auth', { action: 'admin_login', code: invalid });
  outcomes.footballSession = await post('football-data', {
    action: 'fixtures',
    round: 'Regular Season - 16',
  }, 'invalid-derby-session-token');

  process.stdout.write('TEST auth/backend status: ' + JSON.stringify(Object.fromEntries(Object.entries(outcomes).map(([key, value]) => [key, value.status]))) + '\\n');

  // Product configuration: one shared player code; participant-specific codes
  // are intentionally disabled. Admin remains a separate protected flow.
  assert.equal(outcomes.shared.status, 401,
    'shared login must reject an invalid code; got HTTP ' + outcomes.shared.status);
  for (const key of ['participantV', 'participantC']) {
    assert.equal(outcomes[key].status, 503,
      key + ' must remain disabled while the product uses one shared access code; got HTTP ' + outcomes[key].status);
    assert.equal(outcomes[key].body?.error, 'Accesso personale non configurato',
      key + ' should be disabled by missing optional personal-code configuration, not by a rate-limiter failure');
  }
  assert.equal(outcomes.admin.status, 401,
    'configured TEST admin login must reject an invalid code with HTTP 401; got HTTP ' + outcomes.admin.status);
  assert.ok([401, 503].includes(outcomes.footballSession.status),
    'football-data must fail closed with invalid session (401) or explicitly report missing server configuration (503); got HTTP ' + outcomes.footballSession.status);
  if (outcomes.footballSession.status === 503) {
    assert.match(String(outcomes.footballSession.body?.error || ''), /non configurato|configurazione/i,
      'HTTP 503 must identify missing server configuration rather than an unexpected error');
  }

  process.stdout.write('TEST backend smoke: shared login and admin reject invalid codes; personal-code login remains disabled as requested; football-data rejects an invalid session before any provider request. No provider request or derby_state write was made.\n');
}

main().catch(error => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
});
