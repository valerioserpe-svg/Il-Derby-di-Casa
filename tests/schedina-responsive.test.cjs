'use strict';

const test = require('node:test');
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
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

function createTenMatchState() {
  const fixtures = [
    ['Cagliari', 'Genoa'], ['Fiorentina', 'Lazio'], ['Torino', 'Venezia FC'],
    ['AS Roma', 'Frosinone'], ['Monza', 'AC Milan'], ['Inter Milan', 'Sassuolo'],
    ['Como 1907', 'Lecce'], ['Udinese', 'Atalanta'], ['Parma', 'Napoli'],
    ['Bologna', 'Juventus']
  ];
  return {
    md: 16,
    md16: fixtures.map(([home, away], index) => ({
      id: index + 1,
      home,
      away,
      time: index === 1 ? '26/12 18:00' : '02/01 12:30',
      vh: index === 0 ? '0' : '1', va: index === 0 ? '' : '0', vScorers: '',
      ch: '0', ca: index === 0 ? '0' : '1', cScorers: '',
      rh: '', ra: '', rScorers: '', rOwnGoals: ''
    })),
    md16Prize: '',
    baseStandings: {
      valerioPts: 121, clarissaPts: 134,
      valerioWins: 7, clarissaWins: 5, playedDays: 12
    },
    albo: [{day:'G3',winner:'Clarissa',score:'22-4',prize:''},{day:'G16',winner:'Clarissa',score:'18-6',prize:''}],
    undo: null,
    supercoppaPrize: '',
    supercoppa: {
      esito90: { v: '1', c: '2', r: '1' },
      scarto90: { v: '1', c: '-1', r: '1' },
      extra: { v: 'No', c: 'Si', r: 'No' },
      winner: { v: 'Inter', c: 'Lazio', r: 'Inter' },
      closedAt: null,
      champion: ''
    }
  };
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname); }
    catch { res.writeHead(400).end(); return; }
    const target = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
    if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(target).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

for (const entry of ['/', '/test/index.html']) test('Schedina ' + entry + ': disclosure, leggibilità mobile, input senza auto-zoom e pinch zoom consentito', { timeout: 45000 }, async () => {
  const { server, port } = await startStaticServer();
  const state = createTenMatchState();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block'
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'));
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.route('https://cdn.tailwindcss.com', route => route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'document.head.insertAdjacentHTML("beforeend", "<style>.hidden{display:none!important}</style>"); window.tailwind = window.tailwind || {};'
    }));
    await page.route('https://browser.sentry-cdn.com/**', route => route.abort());
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('https://fonts.gstatic.com/**', route => route.abort());
    await page.route('https://media.api-sports.io/**', route => route.abort());
    await page.route('**/functions/v1/football-data', route => route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' }));

    await page.route('**/functions/v1/derby-auth', async route => {
      const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      };
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: cors });
      }
      const body = route.request().postDataJSON();
      if (body.action === 'get') {
        return route.fulfill({
          status: 200,
          headers: cors,
          contentType: 'application/json',
          body: JSON.stringify({ data: { data: state, updated_at: '2026-12-26T10:00:00.000Z' } })
        });
      }
      return route.fulfill({
        status: 200,
        headers: cors,
        contentType: 'application/json',
        body: JSON.stringify({ success: true })
      });
    });

    await page.addInitScript(() => {
      sessionStorage.setItem('derby_di_casa_session_v1', 'responsive-test-token');
      // TEST uses a namespaced storage adapter; seed the exact storage key.
      sessionStorage.setItem('derby_test:derby_test_di_casa_session_v1', 'responsive-test-token');
    });
    await page.goto(`http://127.0.0.1:${port}${entry}`, { waitUntil: 'domcontentloaded' });
    try {
      await page.locator('#app-shell:not(.hidden)').waitFor({ timeout: 15000 });
    } catch (error) {
      const message = await page.locator('#login-message').textContent().catch(() => '');
      throw new Error(`Avvio ${entry}: ${message || 'login non completato'}; errori JS: ${pageErrors.join('; ')}`, { cause: error });
    }
    if (entry === '/') {
      await page.locator('#onboarding').waitFor({ state: 'visible', timeout: 10000 });
      await page.locator('#onboarding-skip').click();
      await page.locator('#onboarding').waitFor({ state: 'hidden' });
    }
    const headerMark = page.locator('#app-shell header img[src="./marchio-B-background.svg"]');
    await headerMark.waitFor({state:'visible'});
    await page.waitForFunction(() => document.querySelector('#app-shell header img[src="./marchio-B-background.svg"]')?.naturalWidth > 0);
    const home = page.locator('#tab-home');
    const homeKpis = home.locator(':scope > .grid.grid-cols-3');
    assert.equal(await homeKpis.locator(':scope > div').count(), 3);
    const homePreviewDir = path.join(root, 'artifacts');
    fs.mkdirSync(homePreviewDir, { recursive: true });
    const homePrefix = entry === '/' ? 'web' : 'test';
    for (const width of [320, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await homeKpis.evaluate(grid => {
        const rect = el => {const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width};};
        const [last,record,cup] = [...grid.children].map(rect);
        const g=rect(grid);
        return {last,record,cup,g,columns:getComputedStyle(grid).gridTemplateColumns,
          documentWidth:document.documentElement.scrollWidth, viewportWidth:window.innerWidth,
          titleColor:getComputedStyle(document.getElementById('home-next-title')).color,
          heroBackground:getComputedStyle(document.querySelector('.home-stadium-card')).backgroundImage};
      });
      assert.ok(Math.abs(layout.last.top-layout.record.top)<=2 && layout.last.right<=layout.record.left+1, `KPI affiancati ${width}: ${JSON.stringify(layout)}`);
      assert.ok(layout.cup.top>=Math.max(layout.last.bottom,layout.record.bottom)-1 && Math.abs(layout.cup.width-layout.g.width)<=2, `Supercoppa a tutta larghezza ${width}: ${JSON.stringify(layout)}`);
      assert.ok(layout.documentWidth<=width && layout.g.right<=width, `Classifica senza overflow ${width}: ${JSON.stringify(layout)}`);
      assert.match(layout.heroBackground,/linear-gradient/);
      assert.doesNotMatch(layout.heroBackground,/url\(/);
      assert.equal(layout.titleColor,'rgb(19, 45, 68)');
      if ([320,390].includes(width)) await home.screenshot({path:path.join(homePreviewDir,`classifica-compact-${homePrefix}-${width}.png`)});
    }
    await page.setViewportSize({ width:390, height:844 });
    await page.locator('button[data-tab="schedina"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#matches-list .match').length === 10);
    const crestSources = await page.locator('#matches-list .match-team-crest img').evaluateAll(imgs => imgs.map(img=>Number(img.getAttribute('src').match(/(\d+)\.png$/)?.[1])));
    assert.equal(crestSources.length, 20, 'Tutti i 20 stemmi G17 devono avere una sorgente');
    assert.deepEqual([...crestSources].sort((a,b)=>a-b), [487,488,489,490,492,494,495,496,497,499,500,502,503,505,512,517,523,867,895,1579].sort((a,b)=>a-b));

    const match = page.locator('#matches-list .match').first();
    assert.equal(await match.locator('.match-score-details[open]').count(), 0);
    assert.equal(await match.locator('[data-score-for="v"]').textContent(), '0 : –');
    assert.equal(await match.locator('[data-score-for="c"]').textContent(), '0 : 0');
    assert.equal(await match.locator('[data-score-for="r"]').textContent(), '– : –');
    assert.equal(await match.locator('[data-field="vh"]').isVisible(), false);
    const previewDir = path.join(root, 'artifacts');
    fs.mkdirSync(previewDir, { recursive: true });
    const prefix = entry === '/' ? 'web' : 'test';
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await match.screenshot({path: path.join(previewDir, `schedina-compact-${prefix}-${width}.png`)});
    }
    const scoreSummary = match.locator('.match-score-details > summary').first();
    await scoreSummary.focus();
    await scoreSummary.press('Enter');
    assert.equal(await match.locator('[data-field="va"]').isVisible(), true);
    await match.locator('[data-goal-step-for="va"][data-goal-step="1"]').click();
    assert.equal(await match.locator('[data-score-for="v"]').textContent(), '0 : 1');
    assert.equal(await match.locator('.match-score-details').first().evaluate(el => el.open), true);
    const locked = page.locator('#matches-list .match').nth(1);
    await locked.locator('.match-score-details > summary').first().click();
    assert.equal(await locked.locator('[data-field="vh"]').isDisabled(), true);
    assert.equal(await locked.locator('[data-goal-step-for="vh"][data-goal-step="1"]').isDisabled(), true);
    await locked.locator('.match-score-details > summary').first().click();
    const viewportResults = [];
    for (const [width, height] of [[320, 740], [360, 800], [375, 812], [390, 844], [430, 932]]) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('#matches-list .match')];
        const editInputs = [
          ...document.querySelectorAll('#matches-list .match .match-score-details[open] .goal-stepper .goal'),
          ...document.querySelectorAll('#matches-list .match .match-meta input.kick')
        ].filter(el => el.getClientRects().length > 0);
        const labels = [...document.querySelectorAll('#matches-list .match-player-name')];
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          cardCount: cards.length,
          maxCardRight: Math.max(...cards.map(card => card.getBoundingClientRect().right)),
          minLabelFont: Math.min(...labels.map(el => parseFloat(getComputedStyle(el).fontSize))),
          minEditFont: Math.min(...editInputs.map(el => parseFloat(getComputedStyle(el).fontSize))),
          inputCount: editInputs.length,
          minInputHeight: Math.min(...editInputs.map(el => el.getBoundingClientRect().height)),
          visibleGoals: [...document.querySelectorAll('.match-score-details[open] .goal-stepper button.goal-step')].filter(el => el.getClientRects().length > 0).map(el => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]),
          metaWidths: [...document.querySelectorAll('#matches-list .match .match-meta input.kick')]
            .filter(el => el.getClientRects().length > 0)
            .map(el => el.getBoundingClientRect().width)
        };
      });
      assert.equal(layout.cardCount, 10, `Dieci card devono restare renderizzate a ${width}px`);
      assert.ok(layout.documentWidth <= width && layout.bodyWidth <= width,
        `Overflow orizzontale a ${width}px: ${JSON.stringify(layout)}`);
      assert.ok(layout.maxCardRight <= width,
        `Una card supera il viewport a ${width}px: ${JSON.stringify(layout)}`);
      assert.ok(layout.minLabelFont >= 13,
        `Le etichette dei partecipanti devono essere almeno 13px: ${JSON.stringify(layout)}`);
      assert.ok(layout.minEditFont >= 16,
        `Gli input della Schedina devono essere almeno 16px per evitare auto-zoom iOS: ${JSON.stringify(layout)}`);
      assert.ok(layout.inputCount > 0 && layout.minInputHeight >= 30,
        `I controlli visibili devono mantenere un'altezza utile: ${JSON.stringify(layout)}`);
      assert.ok(layout.metaWidths.length === 10 && layout.metaWidths.every(width => width >= 117 && width <= 133),
        `Il campo data/orario deve restare compatto e coerente su mobile: ${JSON.stringify(layout.metaWidths)}`);
      assert.ok(layout.visibleGoals.length >= 4 && layout.visibleGoals.every(([w,h]) => w >= 44 && h >= 44), `Touch ${width}: ${JSON.stringify(layout.visibleGoals)}`);
      viewportResults.push(layout);
    }

    const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
    assert.doesNotMatch(viewportMeta, /maximum-scale\s*=\s*1|user-scalable\s*=\s*no/i);
    const cdp = await context.newCDPSession(page);
    const zoomResults = [];
    for (const scale of [1.25, 1.5, 2]) {
      await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale });
      const actualScale = await page.evaluate(() => window.visualViewport?.scale ?? 1);
      assert.ok(actualScale >= scale - 0.05,
        `Il browser deve consentire lo zoom ${scale}x (scala osservata ${actualScale})`);
      zoomResults.push({ requested: scale, actual: actualScale });
    }
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    assert.deepEqual(pageErrors, [], `Nessun errore JavaScript: ${pageErrors.join('; ')}`);
    await context.close();

    assert.equal(viewportResults.length, 5);
    assert.equal(zoomResults.length, 3);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
