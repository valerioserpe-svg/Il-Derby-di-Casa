# Backup release Albo G16 e schermata celebrativa — 23 dicembre 2026

## Snapshot pubblicato

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `main`
- Commit di rilascio: `6f4b3f902fb9ea56235fa54d7688ea7ddc110fec`
- Pull request: [#45](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/pull/45) — merged
- Cache PWA: `v38`

## Sorgenti e test nello snapshot

| File | Blob SHA |
|---|---|
| `index.html` | `7f4cadb179a3793695ae6305b9113be750acbfea` |
| `service-worker.js` | `2f6c8f64749de0bf1e6b698c4b174f390993b5c4` |
| `supercoppa-lazio-celebration.svg` | `ddec181eaa4f1ad2fd9e015c9972fd0ea1e4ba31` |
| `historical/albo-storico-serie-a-2026-27.json` | `6763b54906efa3f223983f4a644bc71b0a3528f3` |
| `tests/browser.cjs` | `e8e0b7ac832bf3fee7788216c5e8716b040b5425` |
| `tests/historical-albo.test.cjs` | `2a30535bcd1b4470ec62a6798b3691a212c4b39b` |
| `tests/champion-welcome.test.cjs` | `ca3f39e57cdc463086717fea2a065dedf07bb763` |
| `tests/supercoppa-close-flow.test.cjs` | `8a3ee44713ecb3f71d2e25b547461d69ccbb756d` |

## Modifiche incluse

- Il pannello Albo legacy non interattivo è nascosto; resta un solo archivio storico visibile con pulsanti di dettaglio.
- La Giornata 16 è stata spostata nell'archivio visibile come riga live separata, alimentata da `appState.md16`; il dettaglio resta in sola lettura.
- La G16 non viene copiata nel JSON storico PDF e non modifica i totali storici 115 pt / 116 pt né i premi assegnati.
- La schermata celebrativa include tre fuochi d'artificio CSS animati, senza asset esterni e con supporto a `prefers-reduced-motion`.
- Service worker aggiornato a v38; l'artwork Supercoppa resta precaricato.

## Verifiche e deploy

- PR workflow sul commit sorgente `1c18fff5f5ced8eaa77e02f64edddee9e33ec392`: SUCCESS.
- Browser smoke test Playwright: SUCCESS, incluso click G16 e dettaglio in sola lettura.
- Test automatici Node: SUCCESS.
- Test Deno della chiusura Supercoppa: SUCCESS.
- Type-check Edge Function: SUCCESS.
- GitHub Pages build e deploy del commit main `6f4b3f902fb9ea56235fa54d7688ea7ddc110fec`: SUCCESS.
- Artifact ZIP dei sorgenti, generato dal workflow PR con lo stesso tree applicativo:
  [derby-backup artifact](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/actions/runs/51319979358/artifacts/17655754790)
- Digest SHA-256: `aab479fe066b60dccb06d143287a90154dc9e5bf9a919637ba48c0ec34e4f7fa`.
- Supabase produzione: `ACTIVE_HEALTHY`; nessuna migration, Edge Function o dato cloud modificato.
- Sentry: nessun issue irrisolto negli ultimi 24h al controllo post-merge.

## Limiti del backup

L'archivio ZIP contiene i sorgenti Git tracciati, non un export del database Supabase né secrets, credenziali o dati locali dei dispositivi. L'artifact GitHub ha retention di 14 giorni; questo manifest e il commit Git restano nel repository.
