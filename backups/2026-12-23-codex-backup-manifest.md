# Backup Codex — 23 dicembre 2026

Manifest di ripristino dei sorgenti Git del progetto Il Derby di Casa. Non contiene secrets, codici di accesso, dati personali o un export del database Supabase.

## Snapshot verificato

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Commit sorgente fotografato: `6253bbbccdf1ee1c4674ce68eddb371a33bfc3ea`
- Data: 2026-12-23
- Service worker: cache `v38`
- Il manifest viene aggiornato con un commit documentale successivo; gli SHA seguenti appartengono al commit sorgente fotografato.

## File tracciati e SHA blob

| File | Blob SHA |
|---|---|
| `.github/workflows/deploy-test-backend.yml` | `2ec367ef7de2977c7cf4b3a8494fd51e62b9a9a4` |
| `.github/workflows/integration-checks.yml` | `ec598d27715fa8cca63ee4abbdec317c270e8671` |
| `LICENSE-Barlow.txt` | `d2f2fc55612e4559208ad05e8c6ec617e79ba333` |
| `LICENSE-Inter.txt` | `40589daa9de8bc96606292ea0be712ff0f0626eb` |
| `LICENSE-Lucide.txt` | `718bb3f0e44153809972abed31839375804bf652` |
| `README.md` | `d5a672ff6ab991bd93a1f42b6a4afe22fddb503f` |
| `albo-trophy.svg` | `242e988c5270048cd8f9d8240c3b2f8c4822d3a1` |
| `app.js` | `3cff62d8225cdeb4068fe448166ace35393fc71a` |
| `apple-touch-icon.png` | `337eb97fc6beb98e440f650451970008e3102d6b` |
| `backups/2026-12-22-codex-backup-manifest.md` | `54d22c74e1125b9627719377b78e7fe7b71d44de` |
| `backups/2026-12-23-codex-backup-manifest.md` (manifest precedente) | `1f4bc83176328e9655eba4cb07d2ea99887971ef` |
| `barlow.woff2` | `3726e9dccc00171c2b54534fc148d5dc5dcfddf7` |
| `config.js` | `967a472f439ee29b1fc6661f1fc83394b05625f1` |
| `historical/albo-storico-serie-a-2026-27.json` | `6763b54906efa3f223983f4a644bc71b0a3528f3` |
| `icon-192.png` | `5d551e9496dd4f907350e3ead64e7bf4f71f70ff` |
| `icon-512.png` | `7d23bbbd6b080ad194ad1f7dfc2d86c3ea9a24f0` |
| `index.html` | `5acf83ee2deca4f41cfb0d718bbcbc5321acdc52` |
| `inter.woff2` | `808ce167a5ad86f09a4989773cdab7a40d3bb590` |
| `manifest.json` | `739230234234c87bcfe23c1137100205c17bd0c7` |
| `rules.js` | `a5889f5e09ae56bd71969e88042c408e6ff2c1f4` |
| `service-worker.js` | `6e6307d79eebeaa6cd56b6710b82eb604dbb0c43` |
| `stadio-prossimo-turno.svg` | `5742d19f108dd8f834d4450153b83fec268248b6` |
| `stadio.svg` | `711e1d15de66c8b5de650352540e95effa774627` |
| `style.css` | `df7a15792a3d64d6c58d79bb35085d343ab1a955` |
| `supabase/config.toml` | `122d96328f2e6430ce7e8ec87fffa0dddb4b35a0` |
| `supabase/functions/derby-auth/README.md` | `b0e392ea82187469c6e5c2e49078bba501f5422c` |
| `supabase/functions/derby-auth/competition.ts` | `df25f17ba44bb88bd9945b882526845b1b408b92` |
| `supabase/functions/derby-auth/competition_test.ts` | `bff0e351067315ec46890a7fd07b84b86e05951c` |
| `supabase/functions/derby-auth/index.ts` | `870a3b15df7044de2b5388207ccc93e2f373e0cf` |
| `supercoppa-lazio-celebration.svg` | `ddec181eaa4f1ad2fd9e015c9972fd0ea1e4ba31` |
| `sync.js` | `c4b4053516e7885a501d7ea51cf472830d151be3` |
| `tests/browser.cjs` | `10f243a341806076ddef96bdf5095abe67a7a4c8` |
| `tests/champion-welcome-refresh.test.cjs` | `2100435095cb0e2741f94bb06b4b12b58bf04631` |
| `tests/champion-welcome.test.cjs` | `ca3f39e57cdc463086717fea2a065dedf07bb763` |
| `tests/codex-runtime-boundary.test.cjs` | `95fd08fea0e68e763333200d5d4eccfd0ca3a115` |
| `tests/day-close-volante.test.cjs` | `66181c590f686c7cde7fe52abec8ce872e7e2c3b` |
| `tests/frontend-integrity.test.cjs` | `d308a6e7b005fc7a9e34c7970e7d3e2b8e41dbee` |
| `tests/historical-albo.test.cjs` | `87c2f9ee2149316481c75a1199ca3308344d80bc` |
| `tests/lazio-champion-crest-and-close-button.test.cjs` | `a234d758a5f6c0f59ab0dcc35e368c49c8fbaf5c` |
| `tests/own-goals.test.cjs` | `1ce45d0f8f98d68abe125d621ff185dd2b86334e` |
| `tests/supercoppa-close-flow.test.cjs` | `8a3ee44713ecb3f71d2e25b547461d69ccbb756d` |
| `tests/supercoppa-tricolour-ios.test.cjs` | `240371544410db20d58c5f79e052171c3459470f` |
| `tests/supercoppa-welcome-independent.test.cjs` | `02f163bde869dc544dfde43c4021f27798fb3f61` |
| `tests/supercoppa.test.cjs` | `554a2c271523e859d235b73f88ca110f32714b38` |
| `tests/volante.test.cjs` | `f748df8c4adc754dad4090bd59e6e8b192906af6` |

## Modifiche Codex incluse

- Il runtime inline carica `rules.js` prima dello script applicativo principale.
- Il calcolo punteggi esistente delega a `DerbyRules.legacyCalcMatch`, adapter che mantiene la logica storica (matching parziale dei marcatori).
- `DerbyRules.calcMatch` rimane il criterio Codex rigoroso, con matching esatto e gestione della molteplicità; non è stato attivato sullo storico perché cambierebbe i punti.
- Nuovo test `tests/codex-runtime-boundary.test.cjs` copre ordine di caricamento, cache PWA, punteggi legacy e differenza esplicita rispetto alla nuova regola.
- Service worker v38 include `rules.js` nel precache.
- `app.js` e `sync.js` non sono ancora caricati: i rispettivi pannelli e controlli non sono tutti presenti nel markup attuale. La migrazione va completata prima di attivarli.
- README aggiornato con il checkpoint e i criteri di compatibilità.

## Stato dei controlli e servizi

- PR #45 resta aperta verso `main`; il workflow frontend/rules della PR è SUCCESS. Supabase Preview è SKIPPED perché disabilitato nelle impostazioni di integrazione.
- Il workflow sul commit Codex `6253bbbccdf1ee1c4674ce68eddb371a33bfc3ea` è in esecuzione; il risultato finale va verificato nel run collegato prima di considerare il checkpoint validato.
- Supabase produzione e test risultano entrambi `ACTIVE_HEALTHY`; tabella `public.derby_state` con RLS attivo. Gli advisor security, performance e health di produzione non hanno restituito lint.
- Nessuna query di scrittura, migrazione o deploy Supabase eseguiti.
- Sentry: nessun issue irrisolto restituito negli ultimi 7 giorni.
- Lighthouse: nessuna data source e nessuna metrica configurata; non può ancora fornire telemetria applicativa.
- Figma: connessione account verificata; nessun file/design è stato modificato in questo checkpoint.

## Limiti

Questo manifest è un indice di ripristino Git, non un export del database. Non include secrets, codici, file ignorati da Git o dati locali dei dispositivi. Per ripristinare, usare il branch e il commit indicati e verificare gli SHA dei blob.
