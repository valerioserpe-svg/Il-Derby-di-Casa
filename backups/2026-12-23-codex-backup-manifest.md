# Backup Codex — 23 dicembre 2026

Questo manifest registra lo stato verificato del ramo di integrazione Codex. È un backup di sorgenti tracciati Git, non un export del database. Non contiene secrets, chiavi o dati personali.

## Identificazione snapshot

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Commit sorgente fotografato: `37e93e49747fa7a6f5ab0256a141d201c0410011`
- Data verifica: 2026-12-23
- Cache PWA nel ramo: `v37`
- Il manifest è aggiunto come commit documentale successivo allo snapshot indicato; gli SHA sottostanti identificano i blob esattamente nel commit sorgente fotografato.

## Sorgenti applicativi

| File | Blob SHA |
|---|---|
| `README.md` | `8cbfbbcbae361bb7e8ac7298af96ec5a1cca10a3` |
| `index.html` | `f2eff7d0f026745debf27b839388a8fc3f210022` |
| `app.js` | `3cff62d8225cdeb4068fe448166ace35393fc71a` |
| `sync.js` | `c4b4053516e7885a501d7ea51cf472830d151be3` |
| `rules.js` | `7d880c83e7320cf8180a03073d3be68161829893` |
| `service-worker.js` | `f15a7dc01024eec94f12f445f868b5408ace49c7` |
| `supabase/functions/derby-auth/index.ts` | `870a3b15df7044de2b5388207ccc93e2f373e0cf` |
| `supabase/functions/derby-auth/competition.ts` | `df25f17ba44bb88bd9945b882526845b1b408b92` |
| `supabase/functions/derby-auth/competition_test.ts` | `bff0e351067315ec46890a7fd07b84b86e05951c` |
| `historical/albo-storico-serie-a-2026-27.json` | `6763b54906efa3f223983f4a644bc71b0a3528f3` |
| `supercoppa-lazio-celebration.svg` | presente nel tree dello snapshot (vedi SHA del tree Git) |

## Test tracciati

| File | Blob SHA |
|---|---|
| `tests/browser.cjs` | `10f243a341806076ddef96bdf5095abe67a7a4c8` |
| `tests/champion-welcome-refresh.test.cjs` | `2100435095cb0e2741f94bb06b4b12b58bf04631` |
| `tests/champion-welcome.test.cjs` | `056a54f13ded9d63827ad334a8990156c7dcf893` |
| `tests/day-close-volante.test.cjs` | `66181c590f686c7cde7fe52abec8ce872e7e2c3b` |
| `tests/frontend-integrity.test.cjs` | `d308a6e7b005fc7a9e34c7970e7d3e2b8e41dbee` |
| `tests/historical-albo.test.cjs` | `524c615dbc6f2314b3d09bdbb5fa8e5beb908b7f` |
| `tests/lazio-champion-crest-and-close-button.test.cjs` | `a234d758a5f6c0f59ab0dcc35e368c49c8fbaf5c` |
| `tests/own-goals.test.cjs` | `1ce45d0f8f98d68abe125d621ff185dd2b86334e` |
| `tests/supercoppa-close-flow.test.cjs` | `c62804da030a1cdabaf52b59e86b264bf1d178bd` |
| `tests/supercoppa-tricolour-ios.test.cjs` | `2adb504d7afab25a0a3fe33fa2dc934e9113f82d` |
| `tests/supercoppa-welcome-independent.test.cjs` | `02f163bde869dc544dfde43c4021f27798fb3f61` |
| `tests/supercoppa.test.cjs` | `554a2c271523e859d235b73f88ca110f32714b38` |
| `tests/volante.test.cjs` | `f748df8c4adc754dad4090bd59e6e8b192906af6` |

## Verifiche servizi — sola lettura

### Supabase

- Produzione `Il Derby di Casa`: progetto `jnxwcjzmfnqkscmlwebk`, stato `ACTIVE_HEALTHY`.
- Test `Il-derby-di-casa-test`: progetto `zpzoneiujrmffibwefwv`, stato `ACTIVE_HEALTHY`.
- Entrambi espongono `public.derby_state` con RLS attivo e una riga; schema osservato: `room_code` PK, `data` JSONB, `updated_at` timestamptz.
- Edge Function `derby-auth`: produzione ACTIVE versione 31; test ACTIVE versione 73. Gli hash sorgente osservati coincidono al momento della verifica.
- Advisor Supabase security, performance e health sul progetto produzione: nessun lint restituito.
- Nessuna query di scrittura, migrazione, deploy o modifica ai dati è stata eseguita.

### Sentry e Lighthouse

- Sentry `derby-di-casa`: nessun issue irrisolto restituito nella finestra degli ultimi 7 giorni.
- Lighthouse: catalogo metriche vuoto e nessuna data source collegata; al momento non è configurato per osservare metriche applicative.

### GitHub / PR

- PR #45: `fix/published-albo-duplicate-supercoppa-art` verso `main`, ancora separata dal ramo Codex.
- Workflow `Controlli di integrazione` sulla PR #45: conclusione SUCCESS.
- Passati: smoke test browser, sintassi JS, test automatici, test Deno della regola Supercoppa e type-check Edge Function.
- Supabase Preview: SKIPPED perché la creazione di preview branch è disabilitata nelle impostazioni GitHub/Supabase; non è un test fallito.
- Backup ZIP generato dal workflow: artifact ID `17653813764`, run `51314306254`, retention 14 giorni. Digest SHA-256: `f4c29b223fa7f4499dab7d77037ebcab8b5249aa307edf84e18f8caedc831f11`.
- URL artifact: https://github.com/valerioserpe-svg/Il-Derby-di-Casa/actions/runs/51314306254/artifacts/17653813764

## Stato architetturale Codex

- `index.html` contiene ancora il runtime UI principale inline; non carica `app.js`, `sync.js` o `rules.js` come moduli runtime.
- I moduli Codex esistono e hanno test, ma non devono essere considerati automaticamente attivi nella UI pubblicata.
- Sentry ha un riferimento/instrumentazione nel frontend; il controllo issue non sostituisce un collaudo reale su iPhone.
- La Edge Function presente su Supabase produzione è attiva, ma non è stata modificata in questa verifica.
- Il lavoro successivo deve partire dal branch `integration/unificazione-codex`, mantenendo `main` e Supabase produzione fuori dai cambiamenti fino a test e approvazione.

## Prossima sequenza raccomandata

1. Mappare il contratto dati tra runtime inline, `app.js`, `sync.js`, `rules.js` e Edge Function, prima di spostare logica.
2. Integrare per primo il layer di regole puro e coprirlo con test di regressione; poi introdurre il layer di sincronizzazione dietro una compatibilità esplicita con lo stato corrente.
3. Verificare su progetto Supabase test, non produzione, autenticazione, sessione, RLS, concorrenza e chiusura giornata.
4. Solo dopo, collegare il frontend ai moduli Codex e fare smoke test browser + collaudo sui due iPhone.
5. Aggiornare questo manifest a ogni checkpoint significativo.

## Limiti del backup

Il manifest identifica sorgenti Git e un artifact ZIP temporaneo; non è un export dati Supabase. Non contiene secrets, codici di accesso, file locali ignorati da Git o dati locali dei dispositivi. Per ripristinare il codice, usare il branch e il commit indicati, verificando gli SHA dei blob.
