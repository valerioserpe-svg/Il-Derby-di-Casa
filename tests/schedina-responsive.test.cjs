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
    ['Lazio', 'Roma'], ['Juventus', 'Milan'], ['Inter', 'Napoli'],
    ['Atalanta', 'Bologna'], ['Fiorentina', 'Torino'], ['Genoa', 'Como'],
    ['Cagliari', 'Udinese'], ['Parma', 'Verona'], ['Lecce', 'Empoli'],
    ['Sassuolo', 'Monza']
  ];
  return {
    md: 16,
    md16: fixtures.map(([home, away], index) => ({
      id: index + 1,
      home,
      away,
      time: `26/12 ${String(18 + (index % 4)).padStart(2, '0')}:00`,
      vh: '1', va: '0', vScorers: '',
      ch: '0', ca: '1', cScorers: '',
      rh: '', ra: '', rScorers: '', rOwnGoals: ''
    })),
    md16Prize: '',
    baseStandings: {
      valerioPts: 121, clarissaPts: 134,
      valerioWins: 7, clarissaWins: 5, playedDays: 12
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

test('Schedina con dieci partite: leggibilità mobile, input senza auto-zoom e pinch zoom consentito', { timeout: 45000 }, async () => {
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
    });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app-shell:not(.hidden)').waitFor({ timeout: 15000 });
    await page.locator('#onboarding').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('#onboarding-skip').click();
    await page.locator('#onboarding').waitFor({ state: 'hidden' });
    await page.locator('button[data-tab="schedina"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#matches-list .match').length === 10);

    const viewportResults = [];
    for (const [width, height] of [[320, 740], [360, 800], [375, 812], [390, 844], [430, 932]]) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('#matches-list .match')];
        const editInputs = [
          ...document.querySelectorAll('#matches-list .match .goal-stepper .goal'),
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
