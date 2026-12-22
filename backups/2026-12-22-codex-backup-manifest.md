# Backup manifest — 22 dicembre 2026

Questo manifest identifica lo snapshot del branch Codex. Non contiene secrets né dati Supabase.

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Commit snapshot: `78a9d8caa639e8b595a6cf1eebeb1d7a2f4dc45d`
- Data: 2026-12-22
- Snapshot: file tracciati GitHub elencati sotto; ogni SHA è il blob SHA del file nella revisione snapshot.
- `main` e il progetto Supabase di produzione non sono stati modificati da questa attività.

## File applicativi

| File | Blob SHA |
|---|---|
| `README.md` | `8cbfbbcbae361bb7e8ac7298af96ec5a1cca10a3` |
| `index.html` | `52a844d8b060951e87f0c9c6eda74ae5ccc028eb` |
| `style.css` | `df7a15792a3d64d6c58d79bb35085d343ab1a955` |
| `app.js` | `3cff62d8225cdeb4068fe448166ace35393fc71a` |
| `rules.js` | `7d880c83e7320cf8180a03073d3be68161829893` |
| `sync.js` | `c4b4053516e7885a501d7ea51cf472830d151be3` |
| `config.js` | `967a472f439ee29b1fc6661f1fc83394b05625f1` |
| `service-worker.js` | `5c32e29d509b57d4f301feb4e0a57dea958b7db7` |
| `supabase/functions/derby-auth/index.ts` | `6ddc757b63c6e1f6bd56fabe5bee379e8f96c5a3` |
| `supabase/functions/derby-auth/README.md` | `b0e392ea82187469c6e5c2e49078bba501f5422c` |
| `.github/workflows/integration-checks.yml` | `0ce0c1d80e7b0680e793205c487b873bfec766b9` |
| `.github/workflows/deploy-test-backend.yml` | `2ec367ef7de2977c7cf4b3a8494fd51e62b9a9a4` |

## Test inclusi

| Test | Blob SHA |
|---|---|
| `tests/day-close-volante.test.cjs` | `66181c590f686c7cde7fe52abec8ce872e7e2c3b` |
| `tests/own-goals.test.cjs` | `1ce45d0f8f98d68abe125d621ff185dd2b86334e` |
| `tests/volante.test.cjs` | `f748df8c4adc754dad4090bd59e6e8b192906af6` |
| `tests/supercoppa.test.cjs` | `554a2c271523e859d235b73f88ca110f32714b38` |
| `tests/frontend-integrity.test.cjs` | `5643a6ef6fa8fea0f953381fe421965af9a3cfea` |
| `tests/browser.cjs` | `915061faf7a4f4af54eb53a8fdc84dca44f0c96d` |

## Controlli

- Sintassi di tutti i file JS/CJS.
- Sintassi degli script inline pubblicati in `index.html`.
- Smoke test browser Playwright isolato con backend Supabase simulato: accesso, apertura Supercoppa, quattro pronostici e salvataggio.
- Verifica presenza degli asset PWA precache.
- Test di punteggio Supercoppa, autogol, Pronostico Volante e chiusura giornata.
- Type-check della Edge Function con Deno.

## Limiti del backup

È un manifest di ripristino verificabile, non un archivio ZIP autonomo. I file elencati vanno recuperati dal branch indicato alla revisione Git corrispondente. Non include file ignorati da Git, secrets, dati locali dei dispositivi o dati Supabase.
