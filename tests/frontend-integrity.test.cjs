'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const rules = fs.readFileSync(path.join(root, 'rules.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('gli script JavaScript incorporati in index.html sono sintatticamente validi', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/.test(match[1]))
    .map(match => match[2])
    .filter(source => source.trim());
  assert.ok(scripts.length > 0, 'Nessuno script inline trovato');
  scripts.forEach((source, index) => {
    assert.doesNotThrow(() => new vm.Script(source, { filename: 'index.html:inline-script-' + index }));
  });
});

test('tutti gli asset locali precache dichiarati dal service worker esistono', () => {
  const match = /const files = \[([\s\S]*?)\]\.map\(/.exec(worker);
  assert.ok(match, 'Elenco asset PWA non trovato');
  const files = [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
  assert.ok(files.includes('index.html'));
  assert.ok(!files.includes('service-worker.js'), 'Il service worker non deve precache sé stesso');
  for (const file of files) assert.ok(fs.existsSync(path.join(root, file)), 'Asset PWA mancante: ' + file);
});

test('la schermata Supercoppa è renderizzata dal modulo app e usa le chiavi canoniche delle regole', () => {
  for (const id of ['cup-view-supercoppa', 'sc-form', 'sc-v-total', 'sc-c-total', 'sc-winner-banner']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(app, /function renderCup\s*\(/);
  assert.match(app, /function updateCup\s*\(/);
  assert.match(app, /R\.cupKeys/);
  for (const key of ['esito90', 'scarto90', 'extra', 'winner']) assert.match(rules, new RegExp("'" + key + "'"));
});

test('l’HTML carica una sola pipeline di bootstrap nell’ordine corretto', () => {
  const refs = [...html.matchAll(/<script[^>]*src=["']([^"']+)/g)].map(match => match[1]);
  const order = ['config.js', 'rules.js', 'sync.js', 'app.js'];
  const indexes = order.map(file => refs.indexOf('./' + file));
  assert.ok(indexes.every(index => index >= 0));
  assert.deepEqual([...indexes].sort((a,b)=>a-b), indexes);
  assert.equal((html.match(/LOCAL_STATE_KEY/g) || []).length, 0, 'Il vecchio runtime inline non deve restare attivo');
});

test('il service worker usa una versione cache esplicita e aggiornata', () => {
  assert.ok(worker.includes("const cacheName = prefix + 'v56';"));
});


test('il pallino Cloud usa colori espliciti e distingue sincronizzazione, bozza ed errore', () => {
  assert.match(app, /const dot = \$\('sync-dot'\)/);
  assert.match(app, /ok: '#34d399'/);
  assert.match(app, /busy: '#fcd34d'/);
  assert.match(app, /pending: '#fcd34d'/);
  assert.match(app, /error: '#fb7185'/);
  assert.match(app, /demo: '#cbd5e1'/);
  assert.match(app, /dot\.style\.backgroundColor = colors\[mode\]/);
  assert.match(app, /pending: 'Bozza'/);
  assert.match(app, /button\.title = message/);
});

test('Albo d’Oro e Tornei mantengono glifi di navigazione distinti', () => {
  const iconFor = tab => {
    const button = html.indexOf('data-tab="' + tab + '"');
    const svgStart = html.indexOf('<svg class="nav-icon"', button);
    const svgEnd = html.indexOf('</svg>', svgStart);
    assert.ok(button >= 0 && svgStart > button && svgEnd > svgStart, 'Icona presente per ' + tab);
    return html.slice(svgStart, svgEnd + 6);
  };
  assert.notEqual(iconFor('albo'), iconFor('coppe'), 'Le icone delle due sezioni devono essere diverse');
});
test('la barra inferiore applica lo stato attivo fuori da app-shell', () => {
  assert.match(css, /\.derby-nav \.nav-btn\[aria-current="page"\]/);
  assert.match(css, /\.derby-nav \.nav-btn:not\(\[aria-current="page"\]\)/);
  assert.match(app, /button\.setAttribute\('aria-current', 'page'\)/);
  assert.match(app, /button\.style\.setProperty\('background', selected \? '#eaf2f7' : 'transparent', 'important'\)/);
  assert.match(app, /button\.style\.setProperty\('color', selected \? '#1d5e7d' : '#738395', 'important'\)/);
});


test('il popup Sync e i pulsanti Cloud restano in un unico pannello centrato', () => {
  assert.match(css, /#sync-modal\[open\]\s*\{[\s\S]*?position:\s*fixed\s*!important/);
  assert.match(css, /#sync-modal\[open\]\s*> div\s*\{[\s\S]*?width:\s*min\(100%, 28rem\)\s*!important/);
  assert.match(css, /#sync-modal\[open\]\s*> div\s*> \.grid\.grid-cols-2[\s\S]*?grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(html, /<button id="sb-push-btn"/);
  assert.match(html, /<button id="sb-pull-btn"/);
  assert.equal((html.match(/id="sb-push-btn"/g) || []).length, 1, 'Un solo pulsante Salva ora');
  assert.equal((html.match(/id="sb-pull-btn"/g) || []).length, 1, 'Un solo pulsante Ricarica');
});

test('la nav mobile lascia spazio al contenuto e rispetta la safe area inferiore', () => {
  assert.match(css, /\.content\s*\{[^}]*padding-bottom:\s*calc\(104px\s*\+\s*env\(safe-area-inset-bottom\)\)/s);
  assert.match(css, /nav\s*\{[^}]*padding-bottom:\s*max\(7px,\s*env\(safe-area-inset-bottom\)\)/s);
});

test('il popup Sync usa un set canonico di regole per dialog e pannello, scrollabile su viewport bassi', () => {
  const sectionStart = css.indexOf('/* Sync Supabase — dialog nativo e pannello unico.');
  const sectionEnd = css.indexOf('/* Barre di sistema:', sectionStart);
  assert.ok(sectionStart >= 0 && sectionEnd > sectionStart, 'Sezione CSS Sync canonica presente');
  const section = css.slice(sectionStart, sectionEnd);
  assert.equal((section.match(/^#sync-modal\[open\] \{/gm) || []).length, 1, 'Un solo blocco canonico per il dialog');
  assert.equal((section.match(/^#sync-modal\[open\] > div \{/gm) || []).length, 1, 'Un solo blocco canonico per il pannello');
  assert.match(section, /max-height:\s*min\(84vh,\s*84dvh\)/);
  assert.match(section, /overscroll-behavior:\s*contain/);
  assert.match(section, /@media \(max-height:\s*620px\)/);
});


test('la nuova icona premium è dichiarata per favicon, PWA e cache offline', () => {
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\.\/icon\.svg"/);
  assert.match(html, /rel="apple-touch-icon" href="\.\/apple-touch-icon\.png"/);
  assert.match(worker, /'icon\.svg'/);
  assert.match(worker, /'apple-touch-icon\.png'/);
  assert.match(worker, /const cacheName = prefix \+ 'v56';/);
});


test('controlli Pronostico Volante, admin e Cloud hanno nomi accessibili', () => {
  for (const id of ['volante-player','volante-match','volante-pick','admin-code','admin-player','admin-match','admin-home','admin-away','admin-scorers','admin-reason','sb-autosave']) {
    const control = new RegExp('<(?:input|select|textarea)\\b(?=[^>]*\\bid="' + id + '")[^>]*aria-label="[^"]+"', 's');
    assert.match(html, control, 'Nome accessibile mancante: ' + id);
  }
});

test('controlli principali hanno dimensione touch minima e focus visibile', () => {
  assert.match(css, /:is\(input:not\(\[type="checkbox"\]\), select, textarea\)\s*\{\s*min-height:\s*44px/s);
  assert.match(css, /:focus-visible\s*\{\s*outline:\s*3px solid #075985/s);
});

test('rispetta la preferenza di movimento ridotto', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /animation-duration:\s*\.01ms/);
});


test('la fonte risultati Serie A mostrata all’utente è Big Balls, non API-Football', () => {
  assert.match(html, /Fonte: Big Balls · Orari italiani/);
  assert.doesNotMatch(html, /Fonte:\s*API-Football/i);
});

test('index.html non contiene righe vuote o composte solo da spazi', () => {
  const blankLines = html.trimEnd().split(String.fromCharCode(10)).filter(line => line.trim() === '');
  assert.deepEqual(blankLines, [], 'L’HTML deve mantenere soltanto righe con contenuto');
});

test('i nomi delle squadre sono assegnati al DOM tramite textContent', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.ok(renderDay.includes("card.querySelector('h3').textContent = title"));
  assert.ok(!renderDay.includes('${m.home}') && !renderDay.includes('${m.away}'));
  assert.ok(!/innerHTML\\s*=\\s*`[^\`]*\\$\\{[^}]*m\\.(?:home|away|id)[^}]*\\}/.test(renderDay));
});

test('la PWA controlla gli aggiornamenti quando torna visibile e offre una scelta esplicita', () => {
  assert.match(html, /id="pwa-update-banner"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="pwa-update-now"[^>]*>Aggiorna app</);
  assert.match(html, /id="pwa-update-later"[^>]*>Più tardi</);
  assert.match(app, /registration\.update\(\)/);
  assert.match(app, /addEventListener\('visibilitychange', checkForUpdate\)/);
  assert.match(app, /addEventListener\('focus', checkForUpdate\)/);
  assert.match(app, /addEventListener\('controllerchange'/);
  assert.match(app, /if \(client\.dirty\)/);
  assert.match(app, /if \(!navigator\.onLine\)/);
  assert.match(app, /if \(reg\.waiting && hadController\)/);
});

test('la cache PWA cambia versione quando viene aggiornato il frontend', () => {
  assert.match(worker, /const cacheName = prefix \+ 'v56'/);
  assert.match(worker, /'app\.js'/);
  assert.match(worker, /'style\.css'/);
});

test('Sentry ignora soltanto gli eventi prodotti su host locali di test', () => {
  assert.match(html, /beforeSend\(event\)\s*\{/);
  assert.match(html, /host === 'localhost'/);
  assert.match(html, /host === '127\.0\.0\.1'/);
  assert.match(html, /host === '::1'/);
  assert.match(html, /return null;/);
  assert.match(html, /return event;/);
  assert.match(html, /sendDefaultPii:\s*false/);
});

test('le card Schedina sono costruite con nodi DOM e non con HTML interpolato', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.doesNotMatch(renderDay, /innerHTML\s*=/);
  assert.match(renderDay, /document\.createElement\('input'\)/);
  assert.match(renderDay, /card\.querySelector\('h3'\)\.textContent = title/);
  assert.match(renderDay, /input\.value = m\[key\]/);
  assert.ok(renderDay.includes("input.setAttribute('aria-label'"));
});

test('Schedina mantiene dieci partite e i data-field originali con marcatori collassabili', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.match(renderDay, /data-field = 'vh'/);
  assert.match(renderDay, /data-field = 'vScorers'/);
  assert.match(renderDay, /data-field = 'rScorers'/);
  assert.match(renderDay, /data-field = 'rOwnGoals'/);
  assert.match(renderDay, /details/);
  assert.match(renderDay, /summary/);
  assert.match(renderDay, /matches-list/);
});

test('controlli gol rapidi mantengono input data-field e delega eventi esistenti', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.match(renderDay, /data-field = 'rh'/);
  assert.match(renderDay, /data-field = who \+ field/);
  assert.match(app, /oninput = \$\('matches-list'\)\.onchange = editMatch/);
  assert.match(app, /function editMatch\(event\)/);
  assert.match(app, /function commitMatchChange\(input, match, key, value\)/);
});

test('banner chiusura giornata scorre nel normale flusso della pagina', () => {
  assert.match(html, /id="close-banner"/);
  assert.doesNotMatch(css, /#close-banner\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(css, /#close-banner\s*\{[^}]*z-index:/s);
});

test('Schedina mantiene dieci partite e i data-field originali con marcatori collassabili', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.match(renderDay, /data-field = 'vh'/);
  assert.match(renderDay, /data-field = 'vScorers'/);
  assert.match(renderDay, /data-field = 'rScorers'/);
  assert.match(renderDay, /data-field = 'rOwnGoals'/);
  assert.match(renderDay, /<details|details/);
  assert.match(renderDay, /summary/);
});

test('controlli gol rapidi mantengono input data-field e delega eventi esistenti', () => {
  const renderDay = app.slice(app.indexOf('function renderDay()'), app.indexOf('function footballDateFromKickoff'));
  assert.match(renderDay, /data-field = 'rh'/);
  assert.match(renderDay, /data-field = who \+ field/);
  assert.match(app, /oninput = \$\('matches-list'\)\.onchange = editMatch/);
  assert.match(app, /function editMatch\(event\)/);
  assert.match(app, /function commitMatchChange\(input, match, key, value\)/);
});

test('banner chiusura giornata scorre nel normale flusso della pagina', () => {
  assert.match(html, /id="close-banner"/);
  assert.doesNotMatch(css, /#close-banner\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(css, /#close-banner\s*\{[^}]*z-index:/s);
});
