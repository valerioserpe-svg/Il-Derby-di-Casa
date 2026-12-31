'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('onboarding exposes four guided steps with accessible navigation controls', () => {
  for (const id of ['onboarding', 'onboarding-kicker', 'onboarding-title', 'onboarding-copy',
    'onboarding-progress', 'onboarding-step', 'onboarding-back', 'onboarding-next', 'onboarding-skip']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /aria-modal="true"[^>]*role="dialog"/);
  assert.match(app, /const onboardingSlides = \[/);
  assert.equal((app.match(/kicker: '/g) || []).length, 4);
  assert.match(app, /onboardingStep === 3 \? 'Entra nel Derby' : 'Avanti'/);
});

test('the first authenticated entry opens onboarding before the optional champion celebration', () => {
  const enter = app.slice(app.indexOf('async function enter('), app.indexOf("$('show-code').onclick"));
  const reveal = enter.indexOf("$('app-shell').classList.remove('hidden')");
  const intro = enter.indexOf("openOnboarding({ after: true })");
  assert.ok(reveal >= 0 && intro > reveal, 'La guida deve partire dopo l’ingresso nell’app');
  const close = app.slice(app.indexOf('function closeOnboarding()'), app.indexOf("$('onboarding-next').addEventListener"));
  assert.match(close, /if \(shouldCelebrate\) showChampionWelcomeIfNeeded\(\)/);
  assert.match(close, /else if \(returnTarget/);
});

test('onboarding can be reopened from Home and does not persist completion or first-run state', () => {
  assert.match(html, /id="open-onboarding"/);
  assert.ok(app.includes("$('open-onboarding').addEventListener('click', () => openOnboarding())"));
  assert.doesNotMatch(app, /(?:localStorage|sessionStorage)\.(?:setItem|getItem)\([^)]*(?:onboard|first.?run)/i);
  assert.doesNotMatch(app, /onboarding[^\n]*(?:completed|complete|seen|first)/i);
});

test('skip, previous, next and Escape close the guide without changing application data', () => {
  assert.ok(app.includes("$('onboarding-next').addEventListener('click'"));
  assert.ok(app.includes("$('onboarding-back').addEventListener('click'"));
  assert.ok(app.includes("$('onboarding-skip').addEventListener('click', closeOnboarding)"));
  assert.match(app, /if \(event.key === 'Escape'\)[\s\S]*closeOnboarding\(\)/);
  assert.ok(app.includes("$('onboarding').addEventListener('keydown'"));
  assert.match(app, /focusable\[0\]/);
  assert.match(app, /last\.focus\(\)/);
  assert.ok(app.includes("$('onboarding')?.classList.add('hidden')"));
});

test('PWA cache revision advances for the onboarding frontend assets', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v76';/);
});
