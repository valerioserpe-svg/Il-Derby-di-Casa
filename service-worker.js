'use strict';

// Cambiare la versione a ogni rilascio del frontend. Il prefisso include
// il percorso, per non cancellare cache di altre app sullo stesso dominio.
const scope = self.registration.scope;
const prefix = 'derby-casa:' + scope + ':';
const cacheName = prefix + 'v50';
const files = [
  'index.html',
  'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'stadio.svg', 'stadio-prossimo-turno.svg', 'albo-trophy.svg', 'supercoppa-lazio-celebration.svg', 'champion-stadium.svg', 'inter.woff2', 'barlow.woff2',
  'style.css', 'config.js', 'rules.js', 'sync.js', 'app.js',
  'historical/albo-storico-serie-a-2026-27.json'
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    // La v1 poteva contenere i pronostici nel vecchio HTML.
    // Elimina solo le sue voci di questo percorso, non cache altrui.
    const legacy = 'derby-casa-shell-v1';
    if (await caches.has(legacy)) {
      const cache = await caches.open(legacy);
      for (const request of await cache.keys()) {
        if (request.url === scope || files.includes(request.url)) await cache.delete(request);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') url.search = '';
  const asset = url.href === scope ? files[0] : url.href;
  if (!files.includes(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);

    // L'HTML di navigazione viene verificato prima in rete, così i rilasci
    // arrivano senza richiedere la cancellazione manuale della cache.
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(files[0], response.clone());
        return response;
      } catch (error) {
        const cachedPage = await cache.match(files[0]);
        if (cachedPage) return cachedPage;
        throw error;
      }
    }

    // Gli asset statici restano cache-first; la cache viene aggiornata
    // tramite il cambio versione e il successivo install del service worker.
    const cachedAsset = await cache.match(asset);
    if (cachedAsset) return cachedAsset;
    const response = await fetch(request);
    if (response && response.ok) await cache.put(asset, response.clone());
    return response;
  })());
});
