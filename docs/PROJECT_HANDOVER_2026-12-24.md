# Il Derby di Casa — handover e roadmap
Aggiornato: 24 dicembre 2026 — post PR #65

## Stato verificato
- Repository: https://github.com/valerioserpe-svg/Il-Derby-di-Casa
- Main: `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`
- PR #60 integrata: test di regressione per merge concorrenti, conflitti (409), giornata e Supercoppa.
- PR #65 integrata: service worker cache v45 per aggiornare gli asset PWA.
- CI PR #60: run `51552595062`, success.
- CI main: run `51554049420`, success.
- GitHub Pages: run `51554048125`, success.
- Supabase produzione: `jnxwcjzmfnqkscmlwebk`, ACTIVE_HEALTHY.
- Supabase test: `zpzoneiujrmffibwefwv`, ACTIVE_HEALTHY.
- PR attualmente in preparazione: `security/harden-derby-state-and-football-quota`.

## Versione prodotto da preservare
- Cloud verde quando sync è confermata.
- Barra inferiore con la scheda attiva evidenziata.
- Classifica: 121 Valerio, 134 Clarissa, 12 giornate (snapshot del 24/12/2026); non ricalcolare G16.
- Sezione Tornei, Albo consultabile, Pronostico Volante presente.
- Schermata celebrativa Supercoppa Lazio e design iPhone devono rimanere invariati salvo regressioni specificamente testate.

## PR #60: completata
Test file: `tests/sync-merge.test.cjs`.
Copre:
1. Merge di modifiche indipendenti.
2. Conflitto stesso campo -> errore 409.
3. Modifica strutturale concorrente -> 409.
4. Supercoppa indipendente.
5. Conflitto Supercoppa stesso campo -> 409.
6. Nessuna mutazione degli snapshot.
La PR è stata unita con commit `4c7d27e...`.

## Audit Supabase
### Produzione
- Edge Function `derby-auth` ACTIVE versione 31.
- `derby_state` aveva RLS attivo ma policy permissiva `derby_state_all` e accesso anon/auth per SELECT/INSERT/UPDATE.
- Il frontend usa `/functions/v1/derby-auth`; il controllo sorgente non ha trovato chiamate browser a PostgREST/`derby_state`.
- Migrazioni di hardening applicate in produzione; verifica ACL read-only del 24/12: solo service_role ha SELECT/INSERT/UPDATE su derby_state; anon/authenticated senza privilegi diretti.
### Test
- Edge Function `derby-auth` ACTIVE versione 74.
- `football-data` deployata, versione 1, solo sul progetto test.
- Nessuna richiesta API-Football live effettuata durante il deploy.
- Migrazione quota: `20261224092512_restore_quota_rpc_public_service_role`.
- Migrazione stato stanza: `20261224092658_lock_derby_state_to_service_role`.
- Verifica ACL test: anon/authenticated senza alcun privilegio su `derby_state`; service_role SELECT/INSERT/UPDATE; nessuna policy aperta.
- RPC quota spostata da `private` a `public` perché il client server fa `db.rpc('claim_football_api_request')`; EXECUTE è concesso solo a service_role.

## Attività correnti
1. PR in lavorazione contiene:
   - migration quota RPC service-role only;
   - migration `derby_state` edge-only;
   - test Node statici su migration e assenza di accesso client diretto.
2. Attendere CI completa.
3. Mergiare dopo verifica SHA e CI verde.
4. Applicare in produzione solo la migration `lock_derby_state_to_service_role`, dopo il controllo che `derby-auth` usa il service key. Non portare in produzione `football-data` prima del collaudo live test.
5. Verificare ACL produzione: anon/authenticated false; service_role SELECT/INSERT/UPDATE.
6. Eseguire smoke check Cloud e punteggi senza alterare dati.
7. Scaricare il backup artifact del commit main aggiornato.

## API-Football: stato e limite
Il repository contiene `supabase/functions/football-data` e test Deno. È deployata sul progetto test v1.
Richiede `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e service key server-side. I valori dei secret non sono leggibili: non assumere che siano presenti solo perché la funzione è deployata.
Il test live autenticato non è stato eseguito perché non è disponibile in questa sessione un'azione sicura per invocare la funzione con un token di sessione valido. Non chiamare il provider senza test e controllo quota.

## Roadmap successiva
### P0 sicurezza
- PR security merge dopo CI verde.
- Applicare RLS/grants server-only a produzione.
- Backup dopo merge e migration.
### P1 sincronizzazione
- Test manuale A->B e B->A sui due iPhone.
- Test conflitti e ripristino bozza.
### P2 sessioni
- Verificare token 12h, logout, revoca, ruoli shared/player/admin e rate limit login.
### P3 Pronostico Volante e audit
- Test due utilizzi, kickoff, segno 1X2 e bonus.
- Test audit correzioni admin, vecchio/nuovo valore, motivo, timestamp.
### P4 API-Football
- Live smoke test autenticato su test.
- Cache 10 min, cooldown, 80/day, fallback stale, reset UTC.
- Mappatura fixture e stati FT/AET/PEN; idempotenza.
- Solo dopo, promuovere backend e secrets a produzione.
### P5 Distribuzione
- Due iPhone, backup restore, rollback, accessibilità e documentazione.

## Non fare
- Non committare segreti/token.
- Non fare deploy di football-data in produzione senza test autenticato.
- Non cambiare i dati del Derby per "verificare".
- Non rimuovere o cambiare i punteggi e lo storico G16.
- Non cambiare layout approvato senza test di regressione.


## Ultimo rilascio verificato — PR #65

- Main commit: `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- Service worker cache: `v45`.
- PR #65: merge squash riuscito, commit di merge `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- CI main run `51589316343`: success.
- GitHub Pages run `51589314295`: success.
- Backup artifact Actions `17769895485`: ZIP completo sorgenti main, SHA-256 `bae8f6d3532581a4c8d956f9c5fabc5836d4a27c50a48d53500f83db78e1999c`, scadenza 7 gennaio 2027.
- La cache v45 è stata introdotta perché CSS aggiornato del popup Sync poteva non propagarsi sulle PWA con cache v44.
- Test browser e suite CI superati; il collaudo popup e aggiornamento cache su entrambi gli iPhone resta da fare.

## Rilievi aggiornati da non perdere

1. README e handover precedenti erano obsoleti rispetto a main e alle migrazioni Supabase. Questo aggiornamento riallinea il checkpoint.
2. Production `derby-auth` v31 e test v74 sono materialmente differenti. La v74 contiene i controlli condivisi `volante.ts`; non promuovere senza audit dei secrets e test di regressione.
3. `football-data` è attiva solo nel progetto test (v2), non in production. Il frontend production punta al progetto Supabase production: il pulsante risultati esterni non è quindi completo in produzione.
4. Sul progetto test Advisor segnala `public.rls_auto_enable()` SECURITY DEFINER eseguibile da anon/authenticated. Valutare revoca EXECUTE o spostamento in schema non esposto dopo aver verificato le esigenze del trigger.
5. Prima della riapertura: due iPhone reali, cloud verde, nav attiva, sync bidirezionale, chiusura giornata, session expiration, Volante, backup/restore e aggiornamento PWA.
