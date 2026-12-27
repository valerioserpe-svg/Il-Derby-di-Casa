# PWA offline e design tokens

## Stato al 27 dicembre 2026

- Tailwind CSS 3.4.17 è compilato in `tailwind.generated.css`; non viene caricato dal CDN a runtime.
- Inter e Barlow utilizzano i file locali `inter.woff2` e `barlow.woff2`.
- Il Service Worker usa la cache versionata `v58` e precachea HTML, CSS generato, font, script, icone e archivio storico.
- Le richieste cross-origin, non-GET e con header Authorization non vengono intercettate dalla cache.
- Le navigazioni usano network-first con fallback sulla pagina locale; gli asset statici same-origin usano cache-first.

## Build CSS

Il build è riproducibile con:

```sh
npm ci
npm run build:tailwind
```

La versione CLI è fissata in `package.json` e `package-lock.json`. La CI rigenera il CSS e verifica che il file tracciato sia aggiornato. Se cambiano classi Tailwind in HTML o JavaScript, rigenerare e committare `tailwind.generated.css`.

La configurazione di build scansiona `index.html`, `app.js`, `sync.js`, `rules.js` e `config.js`, includendo le palette partecipanti Valerio e Clarissa e il font sans Inter.

## Offline e aggiornamenti

Il test Playwright `tests/pwa-offline.test.cjs`:

1. registra il Service Worker e verifica il precache del CSS locale;
2. mette il browser offline e verifica navigazione e CSS dalla cache;
3. serve una nuova versione del worker, chiama `registration.update()` e verifica che la nuova cache diventi attiva;
4. torna offline e verifica nuovamente la navigazione.

Il test non usa dati cloud, credenziali o risultati reali.

## Direzione visuale

La direzione attuale resta quella descritta in `docs/UI_DIRECTION.md`: navy per la struttura, blu per le azioni, verde/azzurro per i partecipanti, Inter e Barlow, Schedina compatta e storico consultabile. Questa build rimuove soltanto dipendenze CDN; non introduce un redesign.
