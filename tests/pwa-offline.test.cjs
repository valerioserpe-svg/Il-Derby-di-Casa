'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const workerSource = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

test('PWA serves the app and compiled CSS offline, then activates an updated cache', { timeout: 45000 }, async function () {
  let workerRevision = 'v82';
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    if (pathname === '/service-worker.js') {
      response.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
        'Service-Worker-Allowed': '/',
      });
      response.end(workerSource.replaceAll('v82', workerRevision));
      return;
    }
    const target = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, '.' + pathname);
    if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': mime[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(target).pipe(response);
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const origin = 'http://127.0.0.1:' + address.port;
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await context.newPage();
  await page.route('https://browser.sentry-cdn.com/**', route => route.abort());

  try {
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) registration = await navigator.serviceWorker.register('/service-worker.js');
      await navigator.serviceWorker.ready;
      return registration.scope;
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

    const initialCache = await page.evaluate(async () => {
      const keys = await caches.keys();
      const cacheName = keys.find(key => key.endsWith(':v82'));
      if (!cacheName) return null;
      const cache = await caches.open(cacheName);
      const css = await cache.match(new URL('tailwind.generated.css', location.href).href);
      const releaseCss = await cache.match(new URL('ui-release.css', location.href).href);
      const icon512 = await cache.match(new URL('icon-512.png', location.href).href);
      const brand = await cache.match(new URL('marchio-B-background.svg', location.href).href);
      return { cacheName, cssCached: Boolean(css), releaseCssCached: Boolean(releaseCss), icon512Cached: Boolean(icon512), brandCached: Boolean(brand) };
    });
    assert.ok(initialCache, 'the v82 cache should be active');
    assert.equal(initialCache.cssCached, true, 'the compiled Tailwind stylesheet should be precached');
    assert.equal(initialCache.releaseCssCached, true, 'the release override stylesheet should be precached');
    assert.equal(initialCache.icon512Cached, true, 'D 512px must be precached');
    assert.equal(initialCache.brandCached, true, 'B must be precached');

    await context.setOffline(true);
    const offlineResponse = await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    assert.equal(offlineResponse.status(), 200);
    assert.equal(offlineResponse.fromServiceWorker(), true);
    assert.match(await page.locator('title').textContent(), /Il Derby di Casa/);
    const offlineCss = await page.evaluate(async () => {
      const response = await fetch('/tailwind.generated.css');
      return { ok: response.ok, text: await response.text() };
    });
    assert.equal(offlineCss.ok, true);
    assert.ok(offlineCss.text.includes('.flex{'));

    await context.setOffline(false);
    await page.evaluate(() => { window.__oldServiceWorkerController = navigator.serviceWorker.controller; });
    workerRevision = 'v83';
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration.update();
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller) &&
      navigator.serviceWorker.controller !== window.__oldServiceWorkerController, { timeout: 20000 });
    await page.waitForFunction(async () => {
      const keys = await caches.keys();
      return keys.some(key => key.endsWith(':v83')) && !keys.some(key => key.endsWith(':v82'));
    }, { timeout: 20000 });
    const updatedCache = await page.evaluate(async () => {
      const keys = await caches.keys();
      return keys.filter(key => key.includes('derby-casa:'));
    });
    assert.equal(updatedCache.filter(key => key.endsWith(':v83')).length, 1, 'the v83 cache should be active exactly once');
    // Old-cache deletion is asserted deterministically by service-worker.test.cjs;
    // an in-flight request from the previous controller may briefly recreate its cache.

    await context.setOffline(true);
    const updatedOfflineResponse = await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    assert.equal(updatedOfflineResponse.status(), 200);
    assert.equal(updatedOfflineResponse.fromServiceWorker(), true);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
