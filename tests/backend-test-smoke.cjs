'use strict';

const assert = require('node:assert/strict');

const projectUrl = 'https://zpzoneiujrmffibwefwv.supabase.co';
const publishableKey = 'sb_publishable_zTypyU2eXiXoZW25W3nL2Q_mttZniOI';

async function post(functionName, body, token = publishableKey) {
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
  const checks = [
    ['login condiviso', 'derby-auth', { action: 'login', code: invalid }],
    ['login Valerio', 'derby-auth', { action: 'participant_login', participant: 'v', code: invalid }],
    ['login Clarissa', 'derby-auth', { action: 'participant_login', participant: 'c', code: invalid }],
    ['login amministratore', 'derby-auth', { action: 'admin_login', code: invalid }],
  ];
  for (const [label, fn, body] of checks) {
    const result = await post(fn, body);
    assert.equal(result.status, 401, label + ': expected configured credentials to reject an invalid code; got HTTP ' + result.status);
  }

  const football = await post('football-data', {
    action: 'fixtures',
    round: 'Regular Season - 16',
  }, 'invalid-derby-session-token');
  assert.equal(
    football.status,
    401,
    'football-data should have its server secrets configured and reject an invalid Derby session before any provider request; got HTTP ' + football.status,
  );
  process.stdout.write('TEST backend smoke: 4 invalid-login rejections + invalid football session rejection passed. No provider request or derby_state write was made.\n');
}

main().catch(error => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
});
