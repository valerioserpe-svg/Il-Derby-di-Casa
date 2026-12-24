# Il Derby di Casa — handover operativo
Aggiornato: 24 dicembre 2026, dopo PR #71 e deploy test football-data v3

## Stato di produzione verificato

- Repository: https://github.com/valerioserpe-svg/Il-Derby-di-Casa
- Baseline runtime dopo PR #71: `e549d9afedaec4b288d1890fc295174aa33096c4` (PR #72 aggiorna solo la documentazione).
- CI integrazione: success sul commit main.
- GitHub Pages: deploy completato con successo sullo stesso SHA.
- Service worker: cache PWA v46.
- PR #70: collegamento diretto Classifica generale → Albo d'Oro.
- PR #71: validazione robusta payload API-Football, test Deno, documentazione aggiornata.
- PR #62 e #68 chiuse come superate: la documentazione è stata riallineata con PR #72 e l'icona Tornei distinta è già in main.
- Supabase production `jnxwcjzmfnqkscmlwebk`: ACTIVE_HEALTHY; Edge Function `derby-auth` v31.
- Supabase test `zpzoneiujrmffibwefwv`: ACTIVE_HEALTHY; `derby-auth` v74, `football-data` v3.

## Dati da preservare

Lettura read-only della stanza `derby-casa-2627` il 24/12:
- Classifica base: Valerio 121, Clarissa 134.
- Vittorie: 7 e 5.
- Giornate giocate: 12.
- Giornata corrente: 17.
- `updated_at`: 2026-12-23 09:48:14.568+00.
Non modificare questi valori per eseguire test. Non ricalcolare G16.

## Funzionalità approvate da non alterare

- Indicatore Cloud e sincronizzazione tramite Edge Function.
- Navigazione inferiore, con icone distinte Albo d'Oro/Tornei.
- Classifica generale apribile direttamente in Albo d'Oro (PR #70).
- Storico Albo e G16.
- Pronostico Volante.
- Schermata celebrativa Supercoppa Lazio e relativo flusso di chiusura.
- Layout mobile approvato. Il problema zoom su iPhone 12 mini è noto e accettato dall'utente; non introdurre workaround invasivi.

## Sicurezza Supabase

Migrazioni registrate in production e test:
- `20261224092512_restore_quota_rpc_public_service_role`
- `20261224092658_lock_derby_state_to_service_role`

Verifica grants read-only production/test:
- `public.derby_state`: grants applicativi presenti solo a `service_role` (SELECT/INSERT/UPDATE); nessun grant diretto a anon/authenticated.
- RLS attivo senza policy su `derby_state`, `football_api_cache`, `football_api_usage`: intenzionale, accesso solo dal server tramite service role.
- RPC quota in schema public, EXECUTE solo a service_role.
- Gli avvisi Supabase `rls_enabled_no_policy` sono informativi e coerenti con questa configurazione. Indice expires_at segnalato inutilizzato: non rimuoverlo senza misurazioni.

## API-Football — stato reale

- Codice Edge Function `supabase/functions/football-data` presente in main e deployato solo nel progetto test, versione 3.
- Deploy test v3 completato dopo CI verde PR #71. File distribuiti: `index.ts`, `logic.ts`, `test_helpers.ts`.
- La funzione richiede `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e service key server-side.
- I valori dei secrets non sono leggibili con gli strumenti disponibili: verificarne la presenza in Supabase Dashboard → Edge Functions → Secrets, senza copiarli in GitHub o chat.
- La quota interna sul progetto test riporta una sola richiesta il 23/12/2026; non sono emersi log `function_edge_logs` per il periodo consultato. Non è quindi dimostrato un test live autenticato riuscito.
- La quota production è vuota e la funzione non è installata in production.
- Cache 10 minuti, cooldown globale 10 minuti, massimo 80 richieste upstream/giorno, fallback stale.
- L'importazione UI importa solo risultati conclusi FT/AET/PEN, corrispondenti a data e squadre, e scrive solo se entrambi i campi risultato sono vuoti. I dati manuali/parziali sono preservati.
- PR #71 aggiunge validazione dell'envelope API-Football: una risposta HTTP 200 malformata non viene trasformata in cache valida vuota; JSON richiesta non valido restituisce 400.
- Dopo il deploy test v3: quota invariata (1 richiesta storica del 23/12) e cache ancora vuota. Nessuna chiamata live al provider è stata eseguita.

### Gate obbligatori per API-Football

1. Verificare nel Dashboard test che i secrets richiesti esistano (senza mostrarne o esportarne i valori).
2. Eseguire un test autenticato con token Derby valido, senza esporre token o API key.
3. Verificare risposta provider, cache hit, cooldown, quota giornaliera, reset UTC e fallback stale.
4. Verificare mappatura squadre/date e FT/AET/PEN.
5. Verificare che risultati manuali/parziali non vengano sovrascritti e che il salvataggio Cloud sia confermato.
6. Solo dopo esito positivo, promuovere funzione e secrets a production con PR/deploy separati e backup.
7. Non fare chiamate ripetute per prova: rispettare cooldown e limite quota.

## Test e rilascio

- PR #71: CI completa verde sullo SHA `935fd6cf9885f444171bb963e50c398efb74808e`; Node, browser Chromium, suite Node, Deno e type-check Edge Functions.
- Main dopo merge PR #71: CI verde e Pages deploy verde sullo SHA `e549d9afedaec4b288d1890fc295174aa33096c4`.
- Ogni modifica frontend: CI completa, Chromium browser test, Node suite, Deno test e type-check.
- Ogni modifica Edge Function: Deno test e type-check prima del deploy test.
- Ogni migrazione: prima test, poi audit grants/RLS e integrità dati.
- Ogni deploy: controllare CI, GitHub Pages, cache service worker e backup ZIP sullo SHA esatto.
- Mai committare API key, service key, codici Derby o token.
- Mai usare dati reali di production per test distruttivi.
- Il collaudo sui due iPhone (sync A→B e B→A) richiede dispositivi dell'utente; non dichiararlo eseguito da test automatici.


## Audit grafico e responsive — 24 dicembre 2026

- Rilevata duplicazione di tre generazioni di regole CSS sullo stesso `#sync-modal[open]`: centratura flex, centratura grid con viewport pieno e fallback fixed/transform. Regole concorrenti aumentavano la probabilità di comportamenti diversi tra Safari e Chromium.
- Consolidate in un unico set canonico di regole per dialog e pannello: centratura con grid, limiti viewport `vh/dvh`, safe-area, pannello interno scrollabile, overscroll contenuto e breakpoint per altezza ridotta.
- Aumentato lo spazio inferiore per la nav mobile tenendo conto della safe-area; la barra fissa non deve coprire l'ultima parte del contenuto.
- Aggiunti test automatici per unicità delle regole modal e vincoli nav/safe-area, oltre a un controllo browser desktop senza overflow orizzontale.
- Service worker incrementato a v47 per invalidare la cache CSS precedente.
- Nessun dato, codice di gioco, punteggio, Supabase o Edge Function modificato.
- Limite: Chromium desktop/mobile non equivale a Safari iOS reale. I test su iPhone 12 mini e sull'altro iPhone restano collaudo fisico da effettuare.

Baseline di partenza: main `764038e35b8ed78f990beac5f991a9a80131ac31`.
