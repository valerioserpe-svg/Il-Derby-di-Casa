'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const testCss = fs.readFileSync(path.join(root, 'test', 'style.css'), 'utf8');
const releaseCss = fs.readFileSync(path.join(root, 'ui-release.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');

test('Professional UI styles remain mirrored in the isolated TEST PWA', () => {
  assert.equal(testCss, css, 'test/style.css must be byte-identical to style.css');
  assert.match(css, /Derby Professional UI/);
  assert.match(css, /#home-standings-to-albo/);
  assert.match(css, /#app-shell \.match-card/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /href="\.\/style\.css"/);
  assert.match(html, /href="\.\/ui-release\.css"/);
  assert.ok(html.indexOf('</style>') < html.indexOf('ui-release.css'));
});

test('Primary navigation and keyboard skip link have accessible names and targets', () => {
  assert.match(html, /skip-link/);
  assert.match(html, /id="app-main"/);
  assert.match(html, /aria-label="Navigazione principale"/);
  assert.match(css, /\.skip-link:focus/);
  assert.match(css, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(css, /safe-area-inset-bottom/);
});

test('The established Derby design tokens remain present', () => {
  assert.match(css, /--ink:\s*#0b2546/i);
  assert.match(css, /--blue:\s*#095dbf/i);
  assert.match(css, /--green:\s*#087557/i);
  assert.match(css, /--sky:\s*#1261bf/i);
  assert.match(css, /font-family:Inter/);
  assert.match(css, /font-family:Barlow/);
});


test('Only the selected app tab is visible; the flex panel style never overrides hidden', () => {
  assert.match(css, /#app-shell \.tab-panel\.hidden\s*\{\s*display:\s*none\s*!important;\s*\}/);
  assert.match(html, /id="tab-home" class="tab-panel/);
  assert.match(html, /id="tab-schedina" class="tab-panel hidden/);
  assert.match(html, /id="tab-albo" class="tab-panel hidden/);
});


test('Primary navigation delegates taps from icons and labels to the owning button', () => {
  assert.match(css, /#app-shell nav\.derby-nav \{[^}]*pointer-events:\s*auto/s);
  assert.match(css, /#app-shell nav\.derby-nav \.nav-btn > \* \{\s*pointer-events:\s*none/s);
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /primaryNavigation\.addEventListener\('click'/);
  assert.match(app, /event\.target\.closest\('button\[data-tab\]'\)/);
});


test('Primary navigation stays interactive and adapts its width at desktop breakpoints', () => {
  assert.match(css, /#app-shell nav\.derby-nav\s*\{[^}]*position:\s*fixed/);
  assert.match(css, /#app-shell nav\.derby-nav\s*\{[^}]*z-index:\s*45/);
  assert.match(css, /#app-shell nav\.derby-nav\s*\{[^}]*pointer-events:\s*auto/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[^{]*\{[^}]*#app-shell \.derby-nav\s*\{[^}]*left:\s*0;[^}]*right:\s*0;[^}]*transform:\s*none;[^}]*max-width:\s*672px;[^}]*width:\s*100%/s);
  assert.match(html, /nav aria-label="Navigazione principale" class="derby-nav/);
});


test('Small informational text avoids low-contrast slate-400 on light surfaces', () => {
  const lowContrastText = /<(?:span|div|p|h[1-6])\\b[^>]*class="[^"]*\\btext-slate-400\\b/;
  assert.doesNotMatch(html, lowContrastText);
});


test('Small amber text on light cards uses a contrast-safe shade', () => {
  const lowContrastAmberText = /<(?:span|div|p|h[1-6])\\b[^>]*class="[^"]*\\btext-amber-600\\b/;
  assert.doesNotMatch(html, lowContrastAmberText);
});


test('Login validation text uses a high-contrast error color', () => {
  assert.match(html, /id="login-message"[^>]*text-rose-700/);
  assert.doesNotMatch(html, /id="login-message"[^>]*text-rose-600/);
});


test('Input placeholders meet readable contrast on light fields', () => {
  assert.match(css, /input::placeholder,textarea::placeholder\s*\{color:#526781/);
  assert.match(css, /\.match-card \.scorers::placeholder\s*\{color:#526781/);
});

test('Primary green and amber actions use contrast-safe text/background pairs', () => {
  assert.match(css, /\.derby-green-contrast\s*\{\s*background-color:#15803d;\s*color:#fff;\s*\}/);
  assert.match(css, /\.derby-amber-contrast\s*\{\s*background-color:#92400e;/);
  assert.match(html, /id="close-now-btn"[^>]*derby-amber-contrast/);
  assert.match(html, /data-derby-action="schedina"[^>]*derby-green-contrast/);
});


test('PWA update banner content and actions are centered', () => {
  assert.match(css, /\.pwa-update-banner > p\s*\{[^}]*text-align:\s*center/s);
  assert.match(css, /\.pwa-update-actions\s*\{[^}]*justify-content:\s*center/s);
});


test('Schedina typography and controls follow the Supercoppa visual hierarchy', () => {
  assert.match(css, /#app-shell #tab-schedina \.match-card \.match-title\s*\{[^}]*color:\s*#f3f7fb/s);
  assert.match(css, /#app-shell #tab-schedina \.match-card \.match-player-name\s*\{[^}]*font-size:\s*1rem/s);
  assert.match(css, /#app-shell #tab-schedina \.match-card \.goal-stepper \.goal,[\s\S]*?min-height:\s*40px/s);
  assert.match(css, /#app-shell #tab-schedina \.match-card \.match-details-summary::before\s*\{[^}]*width:\s*22px/s);
  assert.match(testCss, /#app-shell #tab-schedina \.match-card \.match-title/);
});


test('Schedina renders a Supercoppa-style team matchup with crest fallbacks', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const testApp = fs.readFileSync(path.join(root, 'test', 'app.js'), 'utf8');
  for (const source of [app, testApp]) {
    assert.match(source, /createTeamCrest/);
    assert.match(source, /Stemma '\s*\+\s*teamName/);
    assert.match(source, /media\.api-sports\.io\/football\/teams\//);
    assert.match(source, /match-team-name/);
  }
  assert.match(css, /#app-shell #tab-schedina \.match-teams/);
  assert.match(css, /#app-shell #tab-schedina \.match-team-crest img/);
  assert.match(css, /#app-shell #tab-schedina \.match-team-initials/);
  assert.match(testCss, /#app-shell #tab-schedina \.match-teams/);
});


test('root and TEST PWA publish separate, explicit local asset builds', () => {
  const rootHtml = html;
  const testHtml = fs.readFileSync(path.join(root, 'test', 'index.html'), 'utf8');
  const rootTailwind = fs.readFileSync(path.join(root, 'tailwind.generated.css'), 'utf8');
  const testTailwind = fs.readFileSync(path.join(root, 'test', 'tailwind.generated.css'), 'utf8');
  assert.match(rootHtml, /href="\.\/style\.css"/);
  assert.match(rootHtml, /href="\.\/tailwind\.generated\.css"/);
  assert.match(testHtml, /href="\.\/style\.css"/);
  assert.match(testHtml, /href="\.\/tailwind\.generated\.css"/);
  assert.notEqual(rootTailwind, testTailwind,
    'The TEST Tailwind bundle is separately built and must never be treated as the production root asset');
  assert.equal(css, testCss, 'The presentation CSS shared by root and TEST must stay byte-identical');
});

test('Classifica and Schedina approved rendering selectors target the live markup structure', () => {
  const panel = id => {
    const start = html.indexOf('id="' + id + '"');
    assert.ok(start >= 0, 'Missing panel ' + id);
    const end = html.indexOf('</section>', start);
    return html.slice(start, end);
  };
  const home = panel('tab-home');
  const schedina = panel('tab-schedina');
  assert.match(home, /<button[^>]*id="home-standings-to-albo"/);
  assert.match(home, /id="home-v-points"/);
  assert.match(home, /id="home-c-points"/);
  assert.match(home, /class="grid grid-cols-2 gap-3"/);
  assert.match(schedina, /id="matches-list"/);
  assert.match(css, /#app-shell #tab-home #home-standings-to-albo/);
  assert.match(css, /#app-shell #tab-schedina #matches-list/);
  assert.match(css, /#app-shell #tab-schedina \.match-card/);
  assert.match(css, /\.tab-panel\.hidden\s*\{\s*display:\s*none\s*!important/);
});

test('GitHub Pages publishes the production entry point and local production styles at root', () => {
  assert.match(html, /href="\.\/tailwind\.generated\.css"/);
  assert.match(html, /href="\.\/style\.css"/);
  assert.match(html, /href="\.\/ui-release\.css"/);
  assert.ok(html.indexOf('</style>') < html.indexOf('ui-release.css'));
  assert.equal((html.match(/<link[^>]+rel="stylesheet"/g) || []).length, 3);
  assert.equal((html.match(/id="tab-home"/g) || []).length, 1);
  assert.equal((html.match(/id="tab-schedina"/g) || []).length, 1);
  assert.match(worker, /'index\.html'[\s\S]*'style\.css'[\s\S]*'tailwind\.generated\.css'/);
  assert.ok(worker.includes("'ui-release.css'"));
});


test('Production PWA cache revision advances when publishing refreshed Classifica and Schedina assets', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v81';/);
});
