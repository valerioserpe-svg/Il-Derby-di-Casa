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
  assert.match(worker, /const cacheName = prefix \+ 'v82';/);
});

test('la prima schermata espone il testo approvato e la promessa del gioco', () => {
  const copy = 'Sfida amici, parenti o colleghi di lavoro e trasforma ogni giornata in un piccolo derby.';
  assert.ok(app.includes(copy));
  assert.ok(html.includes(copy));
  assert.match(app, /Pronostica risultato e marcatori prima del fischio d’inizio\./);
  assert.match(app, /Un 2-1 indovinato vale 5 punti\. Scala la classifica e conquista i tuoi badge\./);
  assert.match(app, /Raccogli vittorie, trofei e ricordi nell’Albo d’Oro\./);
});

test('onboarding mostra il marchio e quattro anteprime illustrative senza controlli interattivi', () => {
  const section = html.slice(html.indexOf('<section id="onboarding"'), html.indexOf('<section id="champion-welcome"'));
  assert.match(section, /src="\.\/marchio-B-background\.svg"/);
  const templates = [...section.matchAll(/<template id="onboarding-preview-(\d)">([\s\S]*?)<\/template>/g)];
  assert.equal(templates.length, 4);
  for (const [,id,content] of templates) {
    assert.match(content, /ESEMPIO/);
    assert.doesNotMatch(content, /<(?:button|input|a|select|textarea)\b/);
    assert.ok(app.includes("art: 'onboarding-preview-"+id+"'"));
  }
  assert.match(app, /\$\(slide\.art\)\.content\.cloneNode\(true\)/);
});

test('la guida usa una sola riga di quattro segmenti anche su mobile', () => {
  const css = fs.readFileSync(path.join(root, 'ui-release.css'), 'utf8');
  assert.match(css, /#onboarding #onboarding-progress\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /#onboarding:not\(\.hidden\)\s*\{[^}]*justify-content:\s*flex-start/);
});

test('la miniatura illustrativa della Schedina mostra Lazio 2–1 Roma', () => {
  const preview=html.slice(html.indexOf('<template id="onboarding-preview-2">'),html.indexOf('<template id="onboarding-preview-3">'));
  assert.match(preview, /<strong>Lazio<\/strong>[\s\S]*?<span>2<\/span><b>:<\/b><span>1<\/span>[\s\S]*?<strong>Roma<\/strong>/);
  assert.match(preview,/ESEMPIO/);
});
