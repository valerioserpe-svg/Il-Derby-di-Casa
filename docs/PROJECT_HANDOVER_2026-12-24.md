# Il Derby di Casa — handover operativo
Aggiornato: 24 dicembre 2026, dopo PR #70

## Stato di produzione verificato

- Repository: https://github.com/valerioserpe-svg/Il-Derby-di-Casa
- Main: `00824344dd704cbeda2cb55ea0bf2a179cafc0d9`
- GitHub Pages: deploy completato con successo sullo stesso SHA.
- CI integrazione: completata con successo sullo stesso SHA.
- Service worker: cache PWA v46.
- PR #70: collegamento diretto Classifica generale → Albo d'Oro, test browser inclusi.
- Supabase produzione `jnxwcjzmfnqkscmlwebk`: ACTIVE_HEALTHY.
- Supabase test `zpzoneiujrmffibwefwv`: ACTIVE_HEALTHY.
- Edge Function production `derby-auth`: ACTIVE v31.
- Edge Function test `derby-auth`: ACTIVE v74.
- Edge Function test `football-data`: ACTIVE v2; non presente in production.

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

## API-Football — stato reale, non assumere completamento

- Codice Edge Function `supabase/functions/football-data` presente in main e deployato solo nel progetto test, versione 2.
- La funzione richiede `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e service key server-side.
- I valori dei secrets non sono leggibili con gli strumenti attualmente disponibili: la presenza va verificata in Supabase Dashboard → Edge Functions → Secrets, senza copiare i valori in GitHub o chat.
- La quota interna sul progetto test riporta una sola richiesta il 23/12/2026. Non sono emersi log `function_edge_logs` per il periodo consultato. Non è quindi dimostrato un test live autenticato riuscito.
- La quota production è vuota e la funzione non è installata in production.
- Cache 10 minuti, cooldown globale 10 minuti, massimo 80 richieste upstream/giorno, fallback stale.
- L'interfaccia importa solo risultati conclusi FT/AET/PEN, corrispondenti a data e squadre, e scrive solo se entrambi i campi risultato sono vuoti. I dati manuali/parziali sono preservati.
- Aggiunta validazione dell'envelope API-Football: una risposta HTTP 200 malformata non viene trasformata in una cache valida vuota.

### Gate obbligatori per API-Football

1. Verificare nel Dashboard test che i secrets richiesti esistano (senza mostrarne o esportarne i valori).
2. Eseguire un test autenticato con token Derby valido, senza esporre token o API key.
3. Verificare risposta provider, cache hit, cooldown, quota giornaliera, reset UTC e fallback stale.
4. Verificare mappatura squadre/date e FT/AET/PEN.
5. Verificare che risultati manuali/parziali non vengano sovrascritti e che il salvataggio Cloud sia confermato.
6. Solo dopo esito positivo, promuovere funzione e secrets a production con PR/deploy separati e backup.
7. Non fare chiamate ripetute per prova: rispettare cooldown e limite quota.

## PR pendenti note

- PR #68 (icona Tornei): branch obsoleto; main ha già un glifo Tornei distinto dall'Albo. Da chiudere come superseded.
- PR #62 (handover): base obsoleta; sostituire con documentazione aggiornata e chiudere la PR vecchia.

## Test e rilascio

- Ogni modifica frontend: CI completa, Chromium browser test, Node suite, Deno test e type-check.
- Ogni modifica Edge Function: Deno test e type-check prima del deploy test.
- Ogni migrazione: prima test, poi audit grants/RLS e integrità dati.
- Ogni deploy: controllare CI, GitHub Pages, cache service worker e backup ZIP sullo SHA esatto.
- Mai committare API key, service key, codici Derby o token.
- Mai usare dati reali di production per test distruttivi.
- Il collaudo sui due iPhone (sync A→B e B→A) richiede dispositivi dell'utente; non dichiararlo eseguito da test automatici.
