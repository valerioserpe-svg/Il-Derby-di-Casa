'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

async function main() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, '.' + pathname);
    if (!target.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(target).pipe(res);
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const state = {
    md: 16,
    md16: [{
      id: 1,
      home: 'Lazio', away: 'Roma', time: '20/12 19:45',
      vh: '2', va: '1', vScorers: '',
      ch: '1', ca: '1', cScorers: '',
      rh: '', ra: '', rScorers: '', rOwnGoals: ''
    }, {
      id: 2,
      home: 'Juventus', away: 'Milan', time: '20/12 20:45',
      vh: '0', va: '1', vScorers: '',
      ch: '0', ca: '1', cScorers: '',
      rh: '2', ra: '1', rScorers: 'Manual', rOwnGoals: ''
    }, {
      id: 3,
      home: 'Torino', away: 'Bologna', time: '01/01 21:00',
      vh: '1', va: '0', vScorers: '',
      ch: '0', ca: '0', cScorers: '',
      rh: '1', ra: '', rScorers: 'Manual parziale', rOwnGoals: ''
    }],
    md16Prize: '',
    baseStandings: {
      valerioPts: 121, clarissaPts: 134, valerioWins: 7, clarissaWins: 5, playedDays: 12
    },
    albo: [],
    undo: null,
    supercoppaPrize: '',
    supercoppa: {
      esito90: { v: '', c: '', r: '' },
      scarto90: { v: '', c: '', r: '' },
      extra: { v: '', c: '', r: '' },
      winner: { v: '', c: '', r: '' },
      closedAt: null,
      champion: ''
    }
  };

  let savedState = null;
  let saveCount = 0;
  let resolveSave;
  const saveSeen = new Promise(resolve => { resolveSave = resolve; });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const pageErrors = [];
  let browserPhase = 'bootstrap';
  page.on('pageerror', error => pageErrors.push(error.message));

  try {
    await page.route('https://cdn.tailwindcss.com', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: 'document.head.insertAdjacentHTML("beforeend", "<style>.hidden{display:none!important}</style>"); window.tailwind = window.tailwind || {};' }));
    let footballResultsEnabled = false;
    await page.route('**/functions/v1/football-data', async route => {
      const body = route.request().postDataJSON();
      assert.equal(body.action, 'fixtures');
      assert.match(body.round, /^Regular Season - (16|17)$/);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            round: 'Regular Season - 16',
            results: [{
              id: 7001,
              date: '2026-12-20T19:45:00+01:00',
              status: footballResultsEnabled ? { short: 'FT', long: 'Match Finished' } : { short: '2H', long: 'Second Half' },
              home: { name: 'Lazio' },
              away: { name: 'Roma' },
              goals: footballResultsEnabled ? { home: 2, away: 1 } : { home: 0, away: 0 }
            }, {
              id: 7002,
              date: '2026-12-20T20:45:00+01:00',
              status: { short: 'FT', long: 'Match Finished' },
              home: { name: 'Juventus' },
              away: { name: 'Milan' },
              goals: { home: 3, away: 2 }
            }, {
              id: 7003,
              date: '2027-01-01T21:00:00+01:00',
              status: { short: 'FT', long: 'Match Finished' },
              home: { name: 'Torino' },
              away: { name: 'Bologna' },
              goals: { home: 4, away: 0 }
            }]
          },
          cache: { hit: false, stale: false }
        })
      });
    });
    await page.route('https://media.api-sports.io/**', route => route.abort());
    await page.route('**/functions/v1/derby-auth', async route => {
      const body = route.request().postDataJSON();
      if (body.action === 'get') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: { data: state, updated_at: new Date().toISOString() } })
        });
      }
      if (body.action === 'close_competition') {
        state.supercoppa.closedAt = new Date().toISOString();
        state.supercoppa.champion = 'Lazio';
        return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ success: true, closedAt: state.supercoppa.closedAt, champion: 'Lazio' }) });
      }
      if (body.action === 'use_volante') {
        assert.equal(route.request().headers()['authorization'], 'Bearer browser-test-token');
        const participant = body.participant;
        const match = state.md16.find(item => String(item.id) === String(body.match_id));
        if (!match) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Partita non trovata' }) });
        if (!state.volante || state.volante.day !== state.md) state.volante = { day: state.md, uses: { v: [], c: [] } };
        const uses = state.volante.uses[participant];
        if (uses.length >= 2 || uses.some(entry => String(entry.matchId) === String(match.id))) {
          return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Utilizzi esauriti o già usati su questa partita' }) });
        }
        const entry = { id: 'volante-' + (uses.length + 1), matchId: match.id, pick: body.pick,
          usedAt: new Date().toISOString(), participant };
        uses.push(entry);
        return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ success: true, entry, remaining: 2 - uses.length }) });
      }
      if (body.action === 'admin_login') {
        if (body.code !== 'browser-admin-code') {
          return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Codice amministratore non valido' }) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ token: 'browser-admin-token', role: 'admin', expires_in: 43200 }) });
      }
      if (body.action === 'admin_correct') {
        assert.equal(route.request().headers()['authorization'], 'Bearer browser-admin-token');
        const match = state.md16.find(item => String(item.id) === String(body.match_id));
        if (!match) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Partita non trovata' }) });
        if (!body.reason || body.reason.trim().length < 5) {
          return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Motivo non valido' }) });
        }
        const previous = {};
        for (const [key, value] of Object.entries(body.patch || {})) {
          previous[key] = match[key] ?? '';
          match[key] = value;
        }
        const correction = { id: 'correction-1', day: state.md, matchId: match.id, participant: body.participant,
          reason: body.reason.trim(), previous, next: body.patch, correctedAt: new Date().toISOString() };
        state.adminCorrections = [...(state.adminCorrections || []), correction];
        return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ success: true, correction }) });
      }
      if (body.action === 'save') {
        saveCount += 1;
        savedState = body.data;
        Object.assign(state, body.data);
        if (body.data?.supercoppa?.esito90?.v === '1') resolveSave(savedState);
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true })
        });
      }
      if (body.action === 'login') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ token: 'browser-test-token', expires_in: 43200 })
        });
      }
      return route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unexpected test action: ' + body.action })
      });
    });

    await page.addInitScript(() => {
      sessionStorage.setItem('derby_di_casa_session_v1', 'browser-test-token');
    });
    await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'domcontentloaded' });
    try {
      await page.locator('#app-shell:not(.hidden)').waitFor({ timeout: 10000 });
      // Onboarding reale: ordine iniziale, navigazione, skip, riapertura e assenza di persistenza.
      browserPhase = 'onboarding iniziale e accessibilità';
      const guide = page.locator('#onboarding');
      await guide.waitFor({ state: 'visible', timeout: 10000 });
      const onboardingViewport = page.viewportSize();
      fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
      let guideCtaBottom = null;
      async function verifyGuideLayout(width, height, step, screenshot = false) {
        await page.setViewportSize({ width, height });
        const metrics = await page.evaluate(() => {
          const box = document.getElementById('onboarding');
          const bars = [...document.querySelectorAll('#onboarding-progress > span')].map(e=>e.getBoundingClientRect());
          const next = document.getElementById('onboarding-next').getBoundingClientRect();
          const header = document.querySelector('#onboarding .onboarding-header').getBoundingClientRect();
          return { row: bars.length === 4 && bars.every(b=>Math.abs(b.top-bars[0].top) < 1 && b.width > 20) && bars.every((b,i)=>!i || b.left > bars[i-1].right),
            overflow: box.scrollWidth > box.clientWidth, top:header.top, nextHeight:next.height, nextRight:next.right, nextBottom:next.bottom, previewCount:document.querySelectorAll('#onboarding-art .onboard-preview-frame').length };
        });
        assert.equal(metrics.row, true, 'Quattro segmenti su una riga a '+width+'px');
        assert.equal(metrics.overflow, false, 'Nessun overflow orizzontale onboarding a '+width+'px');
        assert.ok(metrics.top >= 0 && metrics.top < 100, 'Marchio visibile vicino alla parte superiore');
        assert.ok(metrics.nextHeight >= 44 && metrics.nextRight <= width, 'CTA accessibile e nel viewport');
        assert.equal(metrics.previewCount, 1, 'Una sola miniatura visibile per passaggio');
        if (height >= 760) assert.ok(metrics.nextBottom <= height, 'CTA visibile senza scroll sul dispositivo alto');
        if (screenshot) {
          if (guideCtaBottom === null) guideCtaBottom = metrics.nextBottom;
          else assert.ok(Math.abs(metrics.nextBottom-guideCtaBottom) <= 2, 'CTA mantiene la stessa posizione tra i quattro passaggi');
          await page.screenshot({path:path.join(root,'artifacts','onboarding-'+step+'-'+width+'.png')});
        }
      }
      assert.match(await page.locator('#onboarding-title').textContent(), /La sfida è/);
      assert.match(await page.locator('#onboarding-copy').textContent(), /Sfida amici, parenti o colleghi di lavoro/);
      assert.equal(await page.locator('#onboarding-step').textContent(), '1 di 4');
      await verifyGuideLayout(320,640,1);
      await verifyGuideLayout(390,844,1,true);
      const completionKeys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(key => /onboard|first.?run/i.test(key)));
      assert.deepEqual(completionKeys, [], 'L’onboarding non deve salvare flag o completamenti nel browser');
      await page.locator('#onboarding-next').click();
      assert.match(await page.locator('#onboarding-title').textContent(), /schedina/i);
      await verifyGuideLayout(390,844,2,true);
      await page.locator('#onboarding-back').click();
      assert.match(await page.locator('#onboarding-title').textContent(), /La sfida è/);
      await page.locator('#onboarding-next').click();
      await page.locator('#onboarding-next').click();
      assert.match(await page.locator('#onboarding-title').textContent(), /Ogni punto conta/);
      await verifyGuideLayout(390,844,3,true);
      await page.locator('#onboarding-next').click();
      assert.match(await page.locator('#onboarding-title').textContent(), /Costruisci la tua storia/);
      assert.equal(await page.locator('#onboarding-step').textContent(), '4 di 4');
      await verifyGuideLayout(390,844,4,true);
      await verifyGuideLayout(320,640,4);
      await verifyGuideLayout(430,932,4);
      if (onboardingViewport) await page.setViewportSize(onboardingViewport);
      await page.locator('#onboarding-next').click();
      await guide.waitFor({ state: 'hidden' });
      await page.locator('#open-onboarding').click();
      await guide.waitFor({ state: 'visible' });
      await page.locator('#onboarding-skip').click();
      await guide.waitFor({ state: 'hidden' });
      const completionKeysAfter = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(key => /onboard|first.?run/i.test(key)));
      assert.deepEqual(completionKeysAfter, [], 'La chiusura o Salta non devono persistere il completamento');



    // Offline event must not promise persistence or successful cloud synchronization.
    browserPhase = 'offline: messaggio prudente';
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    const offlineMessage = await page.locator('#modal-status-text').textContent();
    assert.match(offlineMessage, /Connessione assente/);
    assert.match(offlineMessage, /possono essere conservate/);
    assert.match(offlineMessage, /verrà tentata la sincronizzazione/);
    assert.match(offlineMessage, /Verifica l.esito del salvataggio/);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    // Bottom navigation legibility and screenshot evidence at the requested mobile widths.
    browserPhase = 'navigazione mobile: etichette e spaziatura';
    const navEvidence = [];
    fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      const metrics = await page.evaluate(() => {
        const nav = document.querySelector('.derby-nav');
        const buttons = [...(nav?.querySelectorAll('.nav-btn') || [])];
        const labels = buttons.map(button => {
          const label = button.querySelector('span');
          const style = label ? getComputedStyle(label) : null;
          const rect = label?.getBoundingClientRect();
          return {
            text: label?.textContent?.trim() || '',
            fontSize: style ? parseFloat(style.fontSize) : 0,
            clipped: Boolean(label && (label.scrollWidth > label.clientWidth + 1)),
            visible: Boolean(rect && rect.width > 0 && rect.height > 0 &&
              rect.left >= 0 && rect.right <= window.innerWidth)
          };
        });
        const rects = buttons.map(button => button.getBoundingClientRect());
        const overlaps = rects.some((rect, index) => index > 0 &&
          rect.left < rects[index - 1].right - 1);
        return {
          count: buttons.length,
          labels,
          overlaps,
          bodyWidth: document.body.scrollWidth,
          viewportWidth: window.innerWidth,
          navHeight: nav?.getBoundingClientRect().height || 0,
          buttonHeights: rects.map(rect => rect.height)
        };
      });
      assert.equal(metrics.count, 6, 'La navigazione deve mantenere tutte e sei le destinazioni a ' + width + 'px');
      assert.ok(metrics.labels.every(label => label.text && label.fontSize >= 11 && !label.clipped && label.visible),
        'Le etichette devono restare leggibili e non tagliate a ' + width + 'px: ' + JSON.stringify(metrics));
      assert.equal(metrics.overlaps, false, 'I pulsanti della navigazione non devono sovrapporsi a ' + width + 'px');
      assert.ok(metrics.bodyWidth <= metrics.viewportWidth, 'La pagina non deve avere overflow orizzontale a ' + width + 'px');
      assert.ok(metrics.buttonHeights.every(height => height >= 44), 'I target touch devono restare almeno 44px a ' + width + 'px');
      navEvidence.push({ width, ...metrics });
      await page.screenshot({ path: path.join(root, 'artifacts', 'mobile-nav-' + width + '.png') });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));

    browserPhase = 'bootstrap: punteggi Home e archivio';
    await page.waitForFunction(() =>
      document.getElementById('home-v-points')?.textContent === '121' &&
      document.getElementById('home-c-points')?.textContent === '134' &&
      document.querySelectorAll('#historic-albo-list button[data-historic-day]').length === 11
    );
    assert.equal(await page.locator('#home-v-wins').textContent(), '7 vittorie');
    assert.equal(await page.locator('#home-c-wins').textContent(), '5 vittorie');
    assert.equal(await page.locator('#home-played-badge').textContent(), '12 giornate');

    // Il Volante è disponibile solo sulle partite iniziate e non terminate.
    browserPhase = 'volante: selettore partita live';
    await page.locator('button[data-tab="schedina"]').click();
    browserPhase = 'schedina: stepper gol e referto';
    assert.equal(await page.locator('#matches-list .match').count(), 3);
    const firstMatch = page.locator('#matches-list .match').first();
    assert.equal(await firstMatch.locator('.player-row').count(), 2);
    assert.equal(await firstMatch.locator('.match-player-details[open]').count(), 0);
    assert.equal(await firstMatch.locator('.match-referee[open]').count(), 0);
    assert.equal(await firstMatch.locator('.match-score-details[open]').count(), 0);
    assert.equal(await firstMatch.locator('[data-score-for="v"]').textContent(), '2 : 1');
    assert.equal(await firstMatch.locator('[data-score-for="r"]').textContent(), '– : –');
    await firstMatch.locator('.match-real-details > summary').click();
    const realHome = firstMatch.locator('[data-field="rh"]');
    await firstMatch.locator('button[data-goal-step-for="rh"][data-goal-step="1"]').click();
    assert.equal(await realHome.inputValue(), '1', 'Il pulsante + deve incrementare il risultato reale');
    assert.equal(await firstMatch.locator('[data-score-for="r"]').textContent(), '1 : –');
    await firstMatch.locator('button[data-goal-step-for="rh"][data-goal-step="-1"]').click();
    assert.equal(await realHome.inputValue(), '0', 'Il pulsante − deve decrementare il risultato reale');
    await realHome.fill('');
    assert.equal(await realHome.inputValue(), '', 'Il test ripristina il campo reale vuoto');
    await firstMatch.locator('.match-real-details > summary').click();
    await firstMatch.locator('.match-player-details > summary').first().click();
    assert.equal(await firstMatch.locator('.match-player-details').first().evaluate(el => el.open), true);
    await firstMatch.locator('.match-player-details > summary').first().click();
    assert.equal(await firstMatch.locator('.match-player-details').first().evaluate(el => el.open), false);
    await firstMatch.locator('.match-referee > summary').click();
    assert.equal(await firstMatch.locator('.match-referee').evaluate(el => el.open), true);
    await firstMatch.locator('.match-referee > summary').click();
    assert.equal(await firstMatch.locator('.match-referee').evaluate(el => el.open), false);
    // A 360px viewport verifies Schedina readability without horizontal overflow.
    const originalViewport = page.viewportSize();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    const schedinaLayout = await page.evaluate(() => {
      const match = document.querySelector('#matches-list .match');
      const labels = [...(match?.querySelectorAll('.match-player-name') || [])];
      return {
        bodyWidth: document.body.scrollWidth,
        viewportWidth: window.innerWidth,
        labelFontSizes: labels.map(label => parseFloat(getComputedStyle(label).fontSize)),
        matchWidth: match?.getBoundingClientRect().width || 0
      };
    });
    assert.ok(schedinaLayout.labelFontSizes.every(size => size >= 13),
      'Le etichette dei partecipanti devono essere almeno 13px su mobile: ' + JSON.stringify(schedinaLayout));
    assert.ok(schedinaLayout.bodyWidth <= schedinaLayout.viewportWidth,
      'La Schedina non deve generare overflow orizzontale a 360px: ' + JSON.stringify(schedinaLayout));
    assert.ok(schedinaLayout.matchWidth <= schedinaLayout.viewportWidth,
      'La card della partita deve rimanere entro la larghezza del viewport');
    await page.setViewportSize(originalViewport);
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForFunction(() => document.querySelectorAll('#volante-match option').length === 1 &&
      document.querySelector('#volante-match option')?.value === '1');
    assert.equal(await page.locator('#volante-submit').isEnabled(), true);
    await page.locator('#volante-player').selectOption('v');
    await page.locator('#volante-pick').selectOption('1');
    browserPhase = 'volante: registrazione Valerio';
    await page.locator('#volante-submit').click();
    await page.waitForFunction(() => document.getElementById('volante-remaining')?.textContent.includes('Valerio 1/2'));
    assert.match(await page.locator('#volante-history').textContent(), /Valerio · Lazio – Roma · 1/);
    assert.deepEqual(state.volante.uses.v.map(entry => entry.matchId), [1]);

    // Il server rifiuta il riutilizzo dello stesso bonus sulla stessa partita.
    browserPhase = 'volante: rifiuto duplicato';
    await page.locator('#volante-submit').click();
    await page.waitForFunction(() => document.getElementById('volante-status')?.textContent.includes('Utilizzi esauriti'));
    assert.equal(state.volante.uses.v.length, 1);

    // L'altro partecipante mantiene i propri utilizzi indipendenti.
    browserPhase = 'volante: registrazione Clarissa';
    await page.locator('#volante-player').selectOption('c');
    await page.locator('#volante-pick').selectOption('X');
    await page.locator('#volante-submit').click();
    await page.waitForFunction(() => document.getElementById('volante-remaining')?.textContent.includes('Clarissa 1/2'));
    assert.equal(state.volante.uses.c.length, 1);
    assert.equal(await page.locator('#volante-history p').count(), 2);

    // Le rettifiche admin richiedono un codice valido e una motivazione.
    browserPhase = 'admin: apertura modulo e validazione motivazione';
    await page.locator('summary').filter({ hasText: 'Strumenti amministrativi' }).click();
    await page.locator('#admin-match').selectOption('1');
    await page.locator('#admin-home').fill('3');
    await page.locator('#admin-away').fill('0');
    await page.locator('#admin-code').fill('browser-admin-code');
    await page.locator('#admin-correct-submit').click();
    await page.waitForFunction(() => document.getElementById('admin-status')?.textContent.includes('obbligatorio'));
    assert.equal(state.adminCorrections?.length || 0, 0, 'Senza motivazione non va registrata alcuna rettifica');

    browserPhase = 'admin: salvataggio e audit trail';
    await page.locator('#admin-reason').fill('Correzione punteggio ufficiale');
    await page.locator('#admin-correct-submit').click();
    await page.waitForFunction(() => document.getElementById('admin-status')?.textContent.includes('Correzione registrata'));
    assert.equal(state.md16[0].vh, '3');
    assert.equal(state.md16[0].va, '0');
    assert.equal(state.adminCorrections.length, 1);
    assert.match(await page.locator('#admin-history').textContent(), /Correzione punteggio ufficiale/);
    await page.locator('button[data-tab="home"]').click();

    // Verify actual approved rendering on production HTML/CSS and capture both screens.
    browserPhase = 'classifica: rendering approvato e stili calcolati';
    const homeStandings = page.locator('#home-standings-to-albo > div');
    await homeStandings.waitFor({ state: 'visible' });
    const standingsStyle = await page.evaluate(() => {
      const card = document.querySelector('#home-standings-to-albo > div');
      const grid = card?.querySelector('.grid.grid-cols-2');
      const values = [...document.querySelectorAll('#home-v-points,#home-c-points')];
      const style = card ? getComputedStyle(card) : null;
      const gridStyle = grid ? getComputedStyle(grid) : null;
      return {
        cardBackground: style?.backgroundImage || '',
        cardRadius: style?.borderRadius || '',
        cardShadow: style?.boxShadow || '',
        gridBackground: gridStyle?.backgroundImage || '',
        gridBorder: gridStyle?.borderTopWidth || '',
        values: values.map(node => ({ fontSize: getComputedStyle(node).fontSize, lineHeight: getComputedStyle(node).lineHeight })),
        cardRect: card?.getBoundingClientRect().toJSON()
      };
    });
    assert.match(standingsStyle.cardBackground, /linear-gradient/i, 'Classifica: sfondo del riquadro di confronto applicato');
    assert.match(standingsStyle.cardRadius, /20px/, 'Classifica: raggio card approvato');
    assert.notEqual(standingsStyle.cardShadow, 'none', 'Classifica: ombra card applicata');
    assert.match(standingsStyle.gridBackground, /linear-gradient/i, 'Classifica: superficie graduata della griglia');
    assert.ok(standingsStyle.values.every(v => parseFloat(v.fontSize) >= 34), 'Classifica: punteggi gerarchicamente evidenti');
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await page.locator('#home-standings-to-albo .grid.grid-cols-2').evaluate(grid => {
        const children = [...grid.children].slice(0, 2).map(node => node.getBoundingClientRect());
        const style = getComputedStyle(grid);
        return {
          columns: style.gridTemplateColumns.split(' ').filter(Boolean).length,
          template: style.gridTemplateColumns,
          first: children[0] ? { left: children[0].left, right: children[0].right, width: children[0].width } : null,
          second: children[1] ? { left: children[1].left, right: children[1].right, width: children[1].width } : null,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth
        };
      });
      assert.equal(layout.columns, 2, 'Classifica: confronto affiancato a ' + width + 'px: ' + JSON.stringify(layout));
      assert.ok(layout.first && layout.second && layout.second.left >= layout.first.right - 1,
        'Classifica: le due colonne non devono sovrapporsi a ' + width + 'px');
      assert.ok(layout.scrollWidth <= layout.clientWidth,
        'Classifica: nessun overflow orizzontale a ' + width + 'px');
      await page.screenshot({ path: path.join(root, 'artifacts', 'classifica-' + width + '.png'), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(root, 'artifacts', 'classifica-approved.png'), fullPage: true });

    browserPhase = 'schedina: rendering approvato e stili calcolati';
    await page.locator('button[data-tab="schedina"]').evaluate(button => button.click());
    await page.waitForFunction(() => document.querySelectorAll('#matches-list .match-card').length > 0);
    const matchCard = page.locator('#matches-list .match-card').first();
    const schedinaStyle = await matchCard.evaluate(card => {
      const teams = card.querySelector('.match-teams');
      const crest = card.querySelector('.match-team-crest');
      const players = card.querySelector('.player-row');
      const goal = card.querySelector('.goal-stepper .goal');
      const style = getComputedStyle(card);
      return {
        background: style.backgroundImage,
        radius: style.borderRadius,
        shadow: style.boxShadow,
        padding: style.padding,
        crestWidth: crest ? getComputedStyle(crest).width : null,
        teamsGap: teams ? getComputedStyle(teams).gap : null,
        playerBackground: players ? getComputedStyle(players).backgroundImage : null,
        goalHeight: goal ? getComputedStyle(goal).height : null,
        rect: card.getBoundingClientRect().toJSON()
      };
    });
    assert.match(schedinaStyle.background, /linear-gradient/i, 'Schedina: superficie broadcast scura applicata');
    assert.match(schedinaStyle.radius, /22px/, 'Schedina: raggio card approvato');
    assert.notEqual(schedinaStyle.shadow, 'none', 'Schedina: ombra card applicata');
    assert.ok(parseFloat(schedinaStyle.crestWidth) >= 54, 'Schedina: stemmi leggibili su mobile');
    assert.ok(parseFloat(schedinaStyle.goalHeight) >= 40, 'Schedina: input risultato con touch target minimo');
    await page.screenshot({ path: path.join(root, 'artifacts', 'schedina-approved.png'), fullPage: true });

    await matchCard.locator('.match-real-details > summary').click();
    for (const [width, height] of [[320,844],[360,844],[375,844],[390,844],[430,844],[568,320],[844,390],[932,430]]) {
      await page.setViewportSize({ width, height });
      const targets = await page.locator('#matches-list .goal-stepper button.goal-step:visible').evaluateAll(buttons =>
        buttons.map(button => {
          const rect = button.getBoundingClientRect();
          return { field: button.dataset.goalStepFor, step: button.dataset.goalStep, width: rect.width, height: rect.height };
        }));
      assert.ok(targets.some(target => target.step === '1') && targets.some(target => target.step === '-1'),
        'Schedina: entrambi i tipi di pulsante devono essere presenti');
      for (const target of targets) {
        assert.ok(target.width >= 44 && target.height >= 44,
          'Schedina: touch target minimo 44×44 a ' + width + 'px: ' + JSON.stringify(target));
      }
      const overflow = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        cardRight: document.querySelector('#matches-list .match-card')?.getBoundingClientRect().right
      }));
      assert.ok(overflow.documentWidth <= width && overflow.cardRight <= width + 1,
        'Schedina senza overflow a ' + width + 'px: ' + JSON.stringify(overflow));
    }
    await matchCard.locator('.match-real-details > summary').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('button[data-tab="home"]').evaluate(button => button.click());


    // Il riquadro Classifica generale è un collegamento accessibile all'Albo d'Oro.
    const standingsLink = page.locator('#home-standings-to-albo');
    assert.equal(await standingsLink.count(), 1);
    assert.equal(await standingsLink.getAttribute('data-go'), 'albo');
    const beforeNavigation = await page.evaluate(() => ({
      valerio: document.getElementById('home-v-points').textContent,
      clarissa: document.getElementById('home-c-points').textContent,
      days: document.getElementById('home-played-badge').textContent
    }));
    await standingsLink.click();
    await page.waitForFunction(() =>
      document.querySelectorAll('.tab-panel:not(.hidden)').length === 1 &&
      !document.getElementById('tab-albo').classList.contains('hidden') &&
      document.querySelector('.derby-nav button[aria-current="page"]')?.dataset.tab === 'albo'
    );
    assert.equal(await page.locator('#historic-albo-list button[data-historic-day]').count(), 11);
    await page.locator('button[data-tab="home"]').click();
    assert.deepEqual(await page.evaluate(() => ({
      valerio: document.getElementById('home-v-points').textContent,
      clarissa: document.getElementById('home-c-points').textContent,
      days: document.getElementById('home-played-badge').textContent
    })), beforeNavigation, 'La navigazione verso Albo d’Oro non deve alterare punteggi o giornate');

    // Il popup Sync Supabase deve essere centrato nel viewport anche su mobile.
    await page.locator('#open-sync-btn').click();
    const syncDialog = page.locator('#sync-modal');
    await syncDialog.waitFor({ state: 'visible' });
    const dialogBox = await syncDialog.locator('> div').first().boundingBox();
    const viewport = page.viewportSize();
    assert.ok(dialogBox, 'Il contenuto del popup Sync deve essere visibile');
    const dialogCenterY = dialogBox.y + dialogBox.height / 2;
    const dialogCenterX = dialogBox.x + dialogBox.width / 2;
    assert.ok(Math.abs(dialogCenterY - viewport.height / 2) <= 24,
      'Il popup Sync deve essere centrato verticalmente nel viewport');
    assert.ok(Math.abs(dialogCenterX - viewport.width / 2) <= 24,
      'Il popup Sync deve essere centrato orizzontalmente nel viewport');
    assert.ok(dialogBox.x >= 0 && dialogBox.x + dialogBox.width <= viewport.width,
      'Il popup Sync deve rimanere interamente nel viewport in orizzontale');
    assert.ok(dialogBox.y >= 0 && dialogBox.y + dialogBox.height <= viewport.height,
      'Il popup Sync deve rimanere interamente nel viewport');
    for (const id of ['#sb-push-btn', '#sb-pull-btn']) {
      const actionBox = await page.locator(id).boundingBox();
      assert.ok(actionBox, id + ' deve essere visibile nel popup');
      assert.ok(actionBox.x >= dialogBox.x && actionBox.x + actionBox.width <= dialogBox.x + dialogBox.width,
        id + ' deve restare dentro il pannello');
      assert.ok(actionBox.y >= dialogBox.y && actionBox.y + actionBox.height <= dialogBox.y + dialogBox.height,
        id + ' deve restare dentro il pannello');
    }
    await page.locator('#close-sync-btn').click();
    await syncDialog.waitFor({ state: 'hidden' });

    assert.equal(await page.locator('#historic-valerio-points').count(), 0, 'Lo storico non deve duplicare i totali della classifica');
    assert.equal(await page.locator('#historic-albo-meta').count(), 0, 'Lo storico non deve mostrare il riepilogo ridondante');

    footballResultsEnabled = true;
    await page.locator('#football-refresh-btn').click();
    await page.waitForFunction(() =>
      document.getElementById('m-1-rh')?.value === '2' &&
      document.getElementById('m-1-ra')?.value === '1' &&
      document.getElementById('m-2-rh')?.value === '2' &&
      document.getElementById('m-2-ra')?.value === '1'
    );
    const footballDeadline = Date.now() + 5000;
    while ((!savedState || savedState.md16?.[0]?.rh !== '2') && Date.now() < footballDeadline) {
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.equal(savedState.md16[0].rh, '2', 'Il risultato ufficiale deve essere salvato nel Cloud');
    assert.equal(savedState.md16[0].ra, '1', 'Il risultato ufficiale deve essere salvato nel Cloud');
    assert.equal(savedState.md16[1].rh, '2', 'Il risultato manuale completo non deve essere sovrascritto');
    assert.equal(savedState.md16[1].ra, '1', 'Il risultato manuale completo non deve essere sovrascritto');
    assert.equal(savedState.md16[1].rScorers, 'Manual', 'I marcatori manuali devono restare invariati');
    assert.equal(savedState.md16[2].rh, '1', 'Un risultato manuale parziale deve essere preservato');
    assert.equal(savedState.md16[2].ra, '', 'L’importazione non deve completare un risultato manuale parziale');
    assert.equal(savedState.md16[2].rScorers, 'Manual parziale', 'I marcatori associati al risultato parziale devono restare invariati');
    await page.waitForFunction(() => /1 (?:risultato aggiornato|risultati ufficiali acquisiti)/.test(document.getElementById('football-refresh-status')?.textContent || ''));
    assert.match(await page.locator('#football-refresh-status').textContent(), /1 (?:risultato aggiornato|risultati ufficiali acquisiti)/);
    } catch (error) {
      const diagnostic = {
        browserPhase,
        volanteMatchOptions: await page.locator('#volante-match option').allTextContents().catch(() => []),
        volanteRemaining: await page.locator('#volante-remaining').textContent().catch(() => null),
        volanteStatus: await page.locator('#volante-status').textContent().catch(() => null),
        adminStatus: await page.locator('#admin-status').textContent().catch(() => null),
        pageErrors,
        loginMessage: await page.locator('#login-message').textContent().catch(() => null),
        syncStatus: await page.locator('#sync-badge-text').textContent().catch(() => null),
        appShellClass: await page.locator('#app-shell').getAttribute('class').catch(() => null),
        appShellHidden: await page.locator('#app-shell').getAttribute('hidden').catch(() => null)
      };
      throw new Error('Test browser fallito in fase "' + browserPhase + '": ' + JSON.stringify(diagnostic) + ' · ' + error.message);
    }

    // Trigger the delegated navigation handler without depending on the fixed
    // bottom-bar's scroll position in a headless mobile viewport.
    await page.locator('button[data-tab="coppe"]').evaluate(button => button.click());
    await page.locator('#cup-view-hub:not(.hidden)').waitFor();
    await page.locator('button[data-derby-action="cup-supercoppa"]').click();
    await page.locator('#cup-view-supercoppa:not(.hidden)').waitFor();
    assert.equal(await page.locator('#sc-form article').count(), 4, 'La schermata deve mostrare i quattro pronostici');

    const choice = page.locator('#sc-esito90-v');
    await choice.selectOption('1');
    assert.equal(await choice.inputValue(), '1', 'La scelta deve risultare selezionata');

    let timeout;
    const result = await Promise.race([
      saveSeen,
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Salvataggio mock non ricevuto entro 5 secondi')), 5000); })
    ]);
    clearTimeout(timeout);
    assert.equal(result.supercoppa.esito90.v, '1', 'Il pronostico deve essere inviato al salvataggio cloud');

    const alternative = page.locator('#sc-esito90-v');
    const cancel = page.locator('#prediction-confirm-cancel');
    const accept = page.locator('#prediction-confirm-accept');
    const dialog = page.locator('#prediction-confirm');
    const savesAfterInitialChoice = saveCount;

    // Una modifica successiva deve chiedere conferma e non cambiare subito lo stato.
    await alternative.focus();
    await alternative.selectOption('2');
    await dialog.waitFor({ state: 'visible' });
    assert.equal(await page.locator('#prediction-confirm-current').textContent(), 'Inter');
    assert.equal(await page.locator('#prediction-confirm-next').textContent(), 'Lazio');
    assert.equal(await choice.inputValue(), '1');
    assert.equal(await alternative.inputValue(), '1');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-cancel');

    // Il focus non deve poter uscire dal dialog neppure dopo un focus programmatico esterno.
    await alternative.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-cancel');
    await alternative.focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-accept');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-cancel');

    // Annulla non deve cambiare lo stato né salvare.
    await cancel.click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await choice.inputValue(), '1');
    assert.equal(saveCount, savesAfterInitialChoice);
    assert.equal(await page.evaluate(() => document.activeElement.id === 'sc-esito90-v'), true);

    // Escape e ciclo del focus da tastiera.
    await alternative.focus();
    await alternative.selectOption('2');
    await dialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-accept');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'prediction-confirm-cancel');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await choice.inputValue(), '1');

    // Conferma applica il nuovo valore e invia il salvataggio.
    await alternative.focus();
    await alternative.selectOption('2');
    await dialog.waitFor({ state: 'visible' });
    await accept.click();
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => {
      const selected = document.querySelector('#sc-esito90-v');
      return selected && selected.value === '2';
    });
    const deadline = Date.now() + 5000;
    while (saveCount <= savesAfterInitialChoice && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.ok(saveCount > savesAfterInitialChoice, 'Conferma deve inviare un nuovo salvataggio');
    assert.equal(savedState.supercoppa.esito90.v, '2');
    assert.equal(await page.evaluate(() => document.activeElement.id === 'sc-esito90-v'), true);

    // Il risultato reale non deve aprire il popup, neppure quando viene modificato.
    const realResult = page.locator('#sc-esito90-r');
    await realResult.selectOption('1');
    assert.equal(await dialog.isVisible(), false);
    await realResult.selectOption('2');
    assert.equal(await dialog.isVisible(), false);

    // La chiusura richiede un secondo tocco, poi blocca i pronostici.
    const closeButton = page.locator('#sc-close-btn');
    await closeButton.click();
    assert.equal(await closeButton.textContent(), 'Conferma chiusura definitiva');
    await closeButton.click();
    await page.locator('#sc-closed-banner').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#sc-close-btn').isVisible(), false);
    assert.equal(await page.locator('#sc-esito90-v').isDisabled(), true);
    assert.equal(await page.locator('#sc-prize').isDisabled(), true);
    assert.equal(await page.locator('#sc-closed-banner').textContent(), '🔒 Supercoppa chiusa · Pronostici bloccati definitivamente.');

    // La schermata celebrativa della Supercoppa è parte del flusso di chiusura:
    // il test la congeda prima di navigare nell'albo storico.
    const championWelcome = page.locator('#champion-welcome');
    if (await championWelcome.isVisible()) {
      const celebrationBackground = await page.locator('#champion-welcome .champion-photo').evaluate(el => getComputedStyle(el).backgroundImage);
      assert.match(celebrationBackground, /stadio\.svg/,
        'La celebrazione Supercoppa deve usare lo stadio del progetto da una prospettiva alternativa');
      await page.locator('#champion-welcome-crest-fallback').waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await page.locator('#champion-welcome-crest').isVisible(), false,
        'Se il provider non carica lo stemma, l’immagine rotta deve essere nascosta');
      await page.locator('#champion-welcome-enter').click();
      await championWelcome.waitFor({ state: 'hidden' });
    }

    // L'albo storico è consultabile senza entrare nello stato cloud corrente.
    const saveCountBeforeHistory = saveCount;
    await page.locator('button[data-tab="albo"]').click();
    await page.locator('#historic-albo-list button[data-historic-day="15"]').waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await page.locator('#historic-albo-list button[data-historic-day]').count(), 11);
    await page.locator('#historic-albo-list button[data-historic-day="15"]').click();
    await page.locator('#historic-albo-detail:not(.hidden)').waitFor();
    assert.match(await page.locator('#historic-albo-detail-title').textContent(), /15ª Giornata · Valerio/);
    assert.equal(await page.locator('#historic-albo-detail-rows article').count(), 10);
    assert.match(await page.locator('#historic-albo-detail-rows').textContent(), /Udinese - Frosinone/);
    const historicDayButton = page.locator('#historic-albo-list button[data-historic-day="15"]');
    assert.equal(await historicDayButton.getAttribute('aria-expanded'), 'true');
    await historicDayButton.focus();
    await historicDayButton.press('Enter');
    await page.locator('#historic-albo-detail').waitFor({ state: 'hidden' });
    assert.equal(await historicDayButton.getAttribute('aria-expanded'), 'false');
    await historicDayButton.press('Enter');
    await page.locator('#historic-albo-detail:not(.hidden)').waitFor();
    await page.locator('#historic-albo-detail-close').click();
    await page.locator('#historic-albo-detail').waitFor({ state: 'hidden' });
    assert.equal(await historicDayButton.getAttribute('aria-expanded'), 'false');
    assert.equal(saveCount, saveCountBeforeHistory, 'Aprire lo storico non deve salvare o modificare dati cloud');
    assert.deepEqual(savedState.albo, [], 'Lo storico PDF deve restare separato dall’albo cloud corrente');

    // G16 deve essere visibile nell’unico Albo e mantenere il dettaglio live in sola lettura.
    await page.locator('#historic-albo-active-day:not(.hidden)').waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('#historic-albo-active-day-open').click();
    await page.locator('#albo-detail:not(.hidden)').waitFor();
    assert.match(await page.locator('#albo-detail-title').textContent(), /G16/);
    assert.equal(await page.locator('#albo-detail-table article').count(), 3);
    assert.match(await page.locator('#albo-detail-table').textContent(), /Torino/);
    assert.match(await page.locator('#albo-detail-table').textContent(), /Lazio/);
    assert.match(await page.locator('#albo-detail-table').textContent(), /Juventus/);
    assert.equal(saveCount, saveCountBeforeHistory, 'Aprire G16 in sola lettura non deve salvare dati cloud');
    assert.equal(await page.locator('.champion-fireworks span').count(), 3, 'La schermata celebrativa deve includere tre fuochi animati');
    assert.equal(await page.locator('.champion-fireworks span').first().evaluate(el => getComputedStyle(el).animationName), 'champion-firework-burst');

    // Dopo la chiusura G16 deve restare consultabile anche con il turno corrente a G17.
    state.md = 17;
    state.md16 = [];
    state.albo = [{
      day: 'G16', winner: 'Clarissa', score: '18-6',
      valerioPoints: 6, clarissaPoints: 18, prize: 'Lettiera obbligata',
      matches: [{
        home: 'Lazio', away: 'Roma', vh: '1', va: '0', vScorers: '',
        ch: '2', ca: '1', cScorers: '', rh: '2', ra: '1',
        rScorers: '', rOwnGoals: '', vPoints: 0, cPoints: 0
      }]
    }];
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app-shell:not(.hidden)').waitFor({ timeout: 10000 });
    // La guida non memorizza il completamento: a ogni nuova autenticazione è proposta di nuovo.
    await page.locator('#onboarding').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('#onboarding-skip').click();
    await page.locator('#onboarding').waitFor({ state: 'hidden' });
    await page.locator('button[data-tab="albo"]').click();
    await page.locator('#historic-albo-live-days button').waitFor({ state: 'visible', timeout: 5000 });
    assert.match(await page.locator('#historic-albo-live-days').textContent(), /G16/);
    assert.equal(await page.locator('#historic-albo-live-days button').count(), 1);
    assert.equal(await page.locator('#historic-albo-active-day').isVisible(), false);
    await page.locator('#historic-albo-live-days button').click();
    await page.locator('#albo-detail:not(.hidden)').waitFor();
    assert.match(await page.locator('#albo-detail-title').textContent(), /G16 · Clarissa/);
    assert.equal(await page.locator('#albo-detail-table article').count(), 1);
    assert.match(await page.locator('#albo-detail-table').textContent(), /Lazio/);
    assert.equal((await page.locator('button[data-tab="coppe"]').textContent()).trim(), 'Tornei');

    // Tornei: hub, Supercoppa interattiva e vista predisposta della Coppa Italia.
    await page.locator('button[data-tab="coppe"]').evaluate(button => button.click());
    await page.locator('#cup-view-hub:not(.hidden)').waitFor();
    assert.match(await page.locator('#cup-winners-title').textContent(), /I campioni delle competizioni/);
    assert.match(await page.locator('#cup-view-hub').textContent(), /Supercoppa Italiana/);
    const cupButtons = page.locator('#cup-view-hub button');
    const cupButtonCount = await cupButtons.count();
    assert.ok(cupButtonCount >= 2, 'Il hub Tornei deve presentare le competizioni navigabili');
    await page.locator('#cup-view-hub button.cup-hub-card').filter({ hasText: 'Competizione non ancora disponibile' }).click();
    await page.locator('#cup-view-italia:not(.hidden)').waitFor();
    assert.match(await page.locator('#cup-view-italia').textContent(), /Calendario, squadre e pronostici verranno configurati/);
    await page.locator('#cup-view-italia button.cup-back').click();
    await page.locator('#cup-view-hub:not(.hidden)').waitFor();
    await page.locator('#cup-view-hub button').filter({ hasText: 'Supercoppa Italiana' }).click();
    await page.locator('#cup-view-supercoppa:not(.hidden)').waitFor();
    assert.equal(await page.locator('#sc-form article').count(), 4);
    await page.locator('#cup-view-supercoppa button.cup-back').click();
    await page.locator('#cup-view-hub:not(.hidden)').waitFor();

    // Serie A: verifica la fonte Big Balls e la presenza di fixtures renderizzate.
    await page.locator('button[data-tab="seriea"]').evaluate(button => button.click());
    await page.locator('#tab-seriea:not(.hidden)').waitFor();
    assert.match(await page.locator('#tab-seriea').textContent(), /Fonte: Big Balls/);
    await page.waitForFunction(() => document.querySelectorAll('#seriea-fixtures article').length > 0);
    assert.match(await page.locator('#seriea-fixtures').textContent(), /Lazio/);

    // Regole e Bacheca Badge: navigazione bidirezionale e cinque riconoscimenti.
    await page.locator('button[data-tab="regole"]').evaluate(button => button.click());
    await page.locator('#tab-regole:not(.hidden)').waitFor();
    assert.match(await page.locator('#tab-regole').textContent(), /Regolamento Definitivo/);
    await page.locator('#tab-regole button').filter({ hasText: 'Bacheca dei Badge' }).click();
    await page.locator('#tab-badge:not(.hidden)').waitFor();
    assert.equal(await page.locator('#badge-day').textContent(), '17ª');
    assert.equal(await page.locator('#badge-board article').count(), 5);
    await page.locator('#tab-badge button').filter({ hasText: 'Torna al Regolamento' }).click();
    await page.locator('#tab-regole:not(.hidden)').waitFor();


    // Every bottom-navigation destination must update aria-current and
    // receive the visible active treatment (the nav sits outside #app-shell).
    const navTabs = page.locator('.derby-nav button[data-tab]');
    assert.equal(await navTabs.count(), 6, 'La navigazione inferiore deve contenere sei schede');
    for (const tab of await navTabs.evaluateAll(nodes => nodes.map(node => node.dataset.tab))) {
      const button = page.locator('.derby-nav button[data-tab="' + tab + '"]');
      await button.evaluate(node => node.click());
      await page.waitForFunction(value =>
        document.querySelectorAll('.derby-nav button[aria-current="page"]').length === 1 &&
        document.querySelector('.derby-nav button[aria-current="page"]').dataset.tab === value, tab);
      // Let the CSS transition settle before inspecting the computed color.
      await page.waitForTimeout(250);
      const styles = await button.evaluate(node => ({
        background: getComputedStyle(node).backgroundColor,
        color: getComputedStyle(node).color
      }));
      assert.notEqual(styles.color, 'rgb(115, 131, 149)', tab + ' deve evidenziare testo e icona rispetto alle schede inattive');
    }

    // Keyboard accessibility: native tab order must reach the six navigation
    // buttons in DOM order and the focused control must expose a visible ring.
    const firstNavButton = page.locator('.derby-nav button[data-tab="home"]');
    await firstNavButton.focus();
    await page.keyboard.press('Tab');
    assert.equal(
      await page.evaluate(() => document.activeElement?.dataset.tab || null),
      'schedina',
      'Tab deve spostare il focus dalla Classifica alla Schedina'
    );
    const keyboardFocus = await page.locator('.derby-nav button[data-tab="schedina"]').evaluate(node => ({
      matches: node.matches(':focus-visible'),
      outlineStyle: getComputedStyle(node).outlineStyle,
      outlineWidth: getComputedStyle(node).outlineWidth
    }));
    assert.equal(keyboardFocus.matches, true, 'La navigazione da tastiera deve mostrare :focus-visible');
    assert.equal(keyboardFocus.outlineStyle, 'solid', 'Il focus tastiera deve avere un contorno visibile');
    assert.equal(keyboardFocus.outlineWidth, '3px', 'Il contorno focus deve essere di 3px');
    await page.keyboard.press('Shift+Tab');
    assert.equal(
      await page.evaluate(() => document.activeElement?.dataset.tab || null),
      'home',
      'Shift+Tab deve riportare il focus alla Classifica'
    );

    // Matrice responsive della navigazione: barra e sei controlli sempre nel viewport.
    for (const [width, height] of [[320,1000],[360,1000],[375,1000],[390,1000],[430,1000],[768,1000],[1024,1000],[1440,1000],[568,320],[844,390],[932,430]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(60);
      const geometry = await page.locator('.derby-nav').evaluate(nav => {
        const rect = nav.getBoundingClientRect();
        const buttons = [...nav.querySelectorAll('button[data-tab]')].map(button => {
          const box = button.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
        });
        return {
          nav: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
          buttons,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth
        };
      });
      assert.ok(geometry.nav.width > 0 && geometry.nav.height > 0, 'Navigazione visibile a ' + width + 'px');
      assert.ok(geometry.nav.left >= -1 && geometry.nav.right <= width + 1,
        'Barra di navigazione interamente nel viewport a ' + width + 'px');
      assert.equal(geometry.buttons.length, 6, 'Sei destinazioni presenti a ' + width + 'px');
      assert.ok(geometry.nav.top >= -1 && geometry.nav.bottom <= height + 1,
        'Barra di navigazione visibile verticalmente a ' + width + '×' + height + 'px');
      for (const [index, button] of geometry.buttons.entries()) {
        assert.ok(button.width > 0 && button.height > 0, 'Pulsante ' + index + ' visibile a ' + width + 'px');
        assert.ok(button.left >= geometry.nav.left - 1 && button.right <= geometry.nav.right + 1,
          'Pulsante ' + index + ' contenuto nella barra a ' + width + 'px');
        assert.ok(button.left >= -1 && button.right <= width + 1,
          'Pulsante ' + index + ' interamente nel viewport a ' + width + 'px');
      }
      assert.ok(geometry.scrollWidth <= geometry.clientWidth,
        'Nessun overflow orizzontale a ' + width + 'px');
    }

    // Reflow proxy for desktop browser zoom 200% at a 1280×960 base viewport.
    // This is a reduced CSS viewport, not a real browser zoom or text-only zoom test.
    browserPhase = 'accessibilità: reflow 640×480';
    await page.setViewportSize({ width: 640, height: 480 });
    for (const tab of await navTabs.evaluateAll(nodes => nodes.map(node => node.dataset.tab))) {
      const button = page.locator('.derby-nav button[data-tab="' + tab + '"]');
      await button.evaluate(node => node.click());
      await page.waitForFunction(value =>
        document.querySelector('.derby-nav button[aria-current="page"]')?.dataset.tab === value, tab);
      const geometry = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        nav: document.querySelector('.derby-nav').getBoundingClientRect().toJSON(),
        height: window.innerHeight
      }));
      assert.ok(geometry.scrollWidth <= geometry.clientWidth,
        'Reflow: nessun overflow orizzontale nella sezione ' + tab + ': ' + JSON.stringify(geometry));
      assert.ok(geometry.nav.top >= -1 && geometry.nav.bottom <= geometry.height + 1,
        'Reflow: navigazione raggiungibile nella sezione ' + tab);
      await page.screenshot({ path: path.join(root, 'artifacts', 'reflow-' + tab + '.png'), fullPage: true });
    }

    assert.deepEqual(pageErrors, [], 'La pagina non deve generare errori JavaScript');
    process.stdout.write('Browser test superato: accesso, Supercoppa, salvataggio, conferma modifica, Annulla, Escape, focus trap e risultato reale.\\n');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
