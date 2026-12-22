# Backup manifest — 22 dicembre 2026

Questo manifest identifica lo snapshot del branch Codex. Non contiene secrets né dati Supabase.

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Commit snapshot: `f1b9fff8e9a7b2a34a426796cbd4470e05743e6c`
- Data: 2026-12-22
- Snapshot: file tracciati GitHub elencati sotto; ogni SHA è il blob SHA del file nella revisione snapshot.
- `main` e il progetto Supabase di produzione non sono stati modificati da questa attività.

## File applicativi

| File | Blob SHA |
|---|---|
| `README.md` | `8cbfbbcbae361bb7e8ac7298af96ec5a1cca10a3` |
| `index.html` | `2854697f83a0c49ec0394e06a17746384a04e099` |
| `style.css` | `df7a15792a3d64d6c58d79bb35085d343ab1a955` |
| `app.js` | `3cff62d8225cdeb4068fe448166ace35393fc71a` |
| `rules.js` | `7d880c83e7320cf8180a03073d3be68161829893` |
| `sync.js` | `c4b4053516e7885a501d7ea51cf472830d151be3` |
| `config.js` | `967a472f439ee29b1fc6661f1fc83394b05625f1` |
| `service-worker.js` | `8cc432ca22f7692534bed535004bce6ed8958549` |
| `supabase/functions/derby-auth/index.ts` | `6ddc757b63c6e1f6bd56fabe5bee379e8f96c5a3` |
| `supabase/functions/derby-auth/README.md` | `b0e392ea82187469c6e5c2e49078bba501f5422c` |
| `.github/workflows/integration-checks.yml` | `f7506a0a162c29e28fb1c9385f7f05aaf741532a` |
| `.github/workflows/deploy-test-backend.yml` | `2ec367ef7de2977c7cf4b3a8494fd51e62b9a9a4` |

## Test inclusi

| Test | Blob SHA |
|---|---|
| `tests/day-close-volante.test.cjs` | `66181c590f686c7cde7fe52abec8ce872e7e2c3b` |
| `tests/own-goals.test.cjs` | `1ce45d0f8f98d68abe125d621ff185dd2b86334e` |
| `tests/volante.test.cjs` | `f748df8c4adc754dad4090bd59e6e8b192906af6` |
| `tests/supercoppa.test.cjs` | `554a2c271523e859d235b73f88ca110f32714b38` |
| `tests/frontend-integrity.test.cjs` | `d308a6e7b005fc7a9e34c7970e7d3e2b8e41dbee` |
| `tests/browser.cjs` | `f248b618c825a072bc2812b5c4c552ff4ad72594` |

## Controlli

- Sintassi di tutti i file JS/CJS.
- Sintassi degli script inline pubblicati in `index.html`.
- Smoke test browser Playwright isolato con backend Supabase simulato: accesso, apertura Supercoppa, quattro pronostici e salvataggio.
- Verifica presenza degli asset PWA precache.
- Test di punteggio Supercoppa, autogol, Pronostico Volante e chiusura giornata.
- Type-check della Edge Function con Deno.

## Limiti del backup

È un manifest di ripristino verificabile, non un archivio ZIP autonomo. I file elencati vanno recuperati dal branch indicato alla revisione Git corrispondente. Non include file ignorati da Git, secrets, dati locali dei dispositivi o dati Supabase.


## Aggiornamento backup — interventi incrementali

- Snapshot applicativo aggiornato al commit `f1b9fff8e9a7b2a34a426796cbd4470e05743e6c`.
- `index.html`: gerarchia delle utility tipografiche ripristinata (font-bold 700, font-semibold 600); rimosse le sovrascritture globali iniziali che appiattivano i pesi.
- `service-worker.js`: cache aggiornata a v32; navigazioni network-first con fallback offline, asset statici cache-first.
- La pulizia generale delle duplicazioni CSS e la gestione focus del dialogo restano da completare dopo l'ispezione del report e del codice effettivo.
- Nessuna modifica a `main`, deploy o backend Supabase.

- Aggiornamento successivo: `index.html` blob `2854697f83a0c49ec0394e06a17746384a04e099`; etichette navigazione 11px (10px fino a 360px), interlinea 1.2 e gestione wrapping.

- Aggiornamento successivo: `index.html` blob `c7a5c4e40b64841ff61268e39968ca97bc3c7241` (commit `ccb395d1bd721e112840f36ef3f76ac84188b05f`).
- Navigazione: entrambe le chiamate `window.scrollTo` usano ora `behavior: 'auto'` per uniformare il cambio scheda senza animazione.
- Sicurezza DOM: in `renderDynamic()` i nomi delle squadre sono inseriti tramite `document.createElement()` e `textContent`, non più interpolati in `innerHTML`. Il calendario e il testo circostante mantengono la struttura prevista.
- Verifica riferimenti: `index.html` non contiene riferimenti a `app.js`, `sync.js` o `rules.js`; non sono stati eliminati o modificati. La loro eventuale attivazione resta fuori da questo intervento.
- I test con input HTML ostile, dispositivi iPhone, rete instabile e concorrenza multi-dispositivo restano da eseguire; nessun esito di test runtime viene dichiarato.

- Revisione precache: `service-worker.js` aggiornato a cache v33, blob `a3b14785bf87369bae519c5e51e2c429dd062dbb` (commit `ad0f242ba6fc754ed962ff7d1f9787dcab9d3f2f`). Rimossi dalla lista precache `style.css`, `config.js`, `rules.js`, `sync.js` e `app.js`: nel tree del repository non ci sono altre pagine HTML e l'HTML distribuito non li importa né li carica; `sync.js` importa `rules.js`, ma nessuno dei due è agganciato al runtime HTML. I file restano nel repository.
- Tailwind CDN: non sostituito in questo intervento. Il repository non contiene una toolchain di build Tailwind (nessun `package.json`, `tailwind.config.js` o `postcss.config.js`); la migrazione richiede predisporre e verificare la compilazione, senza alterare la UI.
- Supabase: `config.js` e credenziali lasciati invariati come richiesto. La chiave pubblicabile non è stata copiata nel manifest.
- Test browser/offline e verifica visiva della migrazione Tailwind non eseguiti in questo intervento.

- Popup conferma pronostico: collegato il dialogo preesistente alle modifiche delle selezioni Supercoppa già valorizzate. Prima scelta senza conferma; modifica successiva mostra valore attuale e nuovo valore. Annulla/Escape/overlay chiudono senza cambiare lo stato; Conferma applica il nuovo valore e invoca il normale `scheduleSave()`. Aggiunta gestione focus iniziale, ciclo Tab/Shift+Tab e ripristino focus (anche sul pulsante ricreato dopo conferma).
- `index.html` blob aggiornato: `f5349f7cff6e56ef5c03c953b4ecd39cd847a62f`. Commit implementazione: `86a5b3c262dbfd3bda987ebb6cdfbf45c8e78224`.
- Ambito: conferma applicata alle selezioni Supercoppa (bottoni `data-sc`), non ai campi di testo/risultato della Schedina Serie A. Nessuna modifica a sincronizzazione, punteggi, Supabase o amministrazione.
- Test browser e tastiera del popup non ancora eseguiti; il commit necessita di CI e verifica manuale.

- Rifinitura popup: la conferma è limitata ai pronostici dei partecipanti (`who === 'v'` o `who === 'c'`); le selezioni del risultato reale (`who === 'r'`) non vengono intercettate. Blob finale `index.html`: `54cb05d87a0077f8d6e9f2d0f5253fed1706bf54`; commit `a34526d1cc1cc730c62702d8b0418029a6ceff81`.

- Test popup: `tests/browser.cjs` aggiornato (blob `1af20f8e026316f38be680497e5ea7d9c9cf4847`, commit `aa1638e9bfcba406f4830bda545c298fbc3de089`). Copre apertura e contenuto del dialogo, mancata applicazione prima della conferma, Annulla, Escape, focus trap Tab/Shift+Tab, ripristino focus, salvataggio dopo Conferma e assenza di conferma sulle selezioni del risultato reale.

- Correzione harness browser: il test intercetta Tailwind CDN con uno stub; lo stub ora definisce esplicitamente `.hidden { display:none!important }`, così la simulazione riproduce la utility usata dal dialogo per chiudersi. La CI #140 aveva segnalato un timeout nel controllo `state: hidden`: l'elemento aveva la classe `hidden`, ma lo stub non forniva lo stile che la rende effettivamente invisibile. Nessuna modifica al comportamento dell'applicazione.
