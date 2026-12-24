# Il Derby di Casa — handover e roadmap
Aggiornato: 24 dicembre 2026

## Stato corrente verificato

- Repository: https://github.com/valerioserpe-svg/Il-Derby-di-Casa
- Branch di produzione: `main`
- Commit main: `9b720ec2108f181a1c7fffd91e980ae9d9280ecd`
- PR #60: integrata (test di sincronizzazione bidirezionale e conflitti).
- PR #61: integrata (hardening sicurezza Supabase e documentazione).
- CI main `51557674717`: success.
- GitHub Pages `51557672893`: success.
- Backup ZIP main creato dalla CI: `derby-backup-9b720ec2108f181a1c7fffd91e980ae9d9280ecd`, artifact ID `17756980848`, 612,341 byte.

## UI e dati da preservare

- Indicatore Cloud verde quando il salvataggio/sincronizzazione è confermato.
- Navigazione inferiore con sei schede evidenziate correttamente.
- Sezione **Tornei**.
- Classifica Cloud verificata: Valerio 121, Clarissa 134, 12 giornate; G16 già inclusa.
- Pronostico Volante presente e apprezzato: non modificarne logica o layout senza test.
- Albo consultabile, G16 conservata.
- Schermata celebrativa Supercoppa Lazio, stemma, fuochi d'artificio e visuali stadio: preservare.
- Non ricalcolare né correggere punteggi sulla base di PDF: il PDF è storico, Supabase è la fonte della classifica corrente.

## Sincronizzazione — PR #60 completata

Test aggiunti in `tests/sync-merge.test.cjs`:
1. Merge di modifiche indipendenti tra dispositivi.
2. Conflitto stesso campo -> HTTP 409.
3. Modifica strutturale concorrente -> 409.
4. Supercoppa indipendente.
5. Conflitto stesso campo Supercoppa -> 409.
6. Immutabilità degli snapshot base/locale/remoto.

Suite Node dichiarata al momento della PR: 68/68 test superati. Workflow PR #60 `51552595062` success.

## Supabase produzione — hardening completato

Progetto: `jnxwcjzmfnqkscmlwebk`, ACTIVE_HEALTHY.
Edge Function `derby-auth`: ACTIVE, versione 31.

Migrations registrate:
- `20261224092512_restore_quota_rpc_public_service_role`
- `20261224092658_lock_derby_state_to_service_role`

ACL `public.derby_state` verificati dopo migrazione:
- anon: SELECT/INSERT/UPDATE/DELETE = false;
- authenticated: SELECT/INSERT/UPDATE/DELETE = false;
- service_role: SELECT/INSERT/UPDATE = true, DELETE = false.
- Nessuna policy RLS residua su derby_state; RLS resta attivo.

RPC quota:
- `public.claim_football_api_request(integer, integer)` resta nello schema chiamato da `db.rpc()`.
- EXECUTE anon=false, authenticated=false, service_role=true.

I dati della stanza non sono stati modificati:
- room `derby-casa-2627`;
- `baseStandings`: 121 Valerio, 134 Clarissa, 7/5 vittorie, 12 giornate;
- giornata corrente 17, 0 partite live, 12 giornate in albo;
- `updated_at` invariato.

Il linter Supabase segnala `RLS enabled no policy` su derby_state, football_api_cache e football_api_usage. Per derby_state e tabelle API questa è una scelta intenzionale: non sono esposte a anon/authenticated e l'accesso è solo server-side. Rimane l'avviso informativo di indice cache expires_at non usato; non rimuoverlo senza misurazioni.

## API-Football — stato

- Edge Function `football-data` deployata solo sul progetto test `zpzoneiujrmffibwefwv`, versione 1.
- Non è deployata sul progetto Supabase di produzione.
- Non è stata eseguita alcuna chiamata live al provider durante il deploy; nessuna quota provider consumata.
- Richiede secrets server-side: `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL`, service key server-side.
- I valori dei secret non sono leggibili; non assumere che esistano solo perché la funzione è deployata.
- Backend usa cache condivisa TTL 10 minuti, cooldown globale 10 minuti, tetto 80 richieste/giorno, fallback stale.
- Il test end-to-end autenticato con token Derby valido resta da eseguire.

## Roadmap — prossimo lavoro

### P0 — Collaudo reale sincronizzazione
- Su iPhone A modificare un pronostico non bloccato; verificare che arrivi su B.
- Su iPhone B modificare un altro campo; verificare che arrivi su A.
- Testare due edit indipendenti e due edit concorrenti sullo stesso campo.
- Verificare che in caso di 409 la bozza venga conservata ed esportabile.
- Non cancellare localStorage/sessionStorage per risolvere problemi.

### P1 — Sessioni e sicurezza
- Audit scadenza sessioni 12h, logout, token persistenti, rotazione HMAC e invalidazione.
- Distinguere sessione condivisa, personale, amministratore.
- Rate-limit login e tracciare eventi admin.
- Non usare metadata modificabili dal client per decisioni privilegiate.

### P2 — Pronostico Volante e audit amministrativo
- Test due utilizzi per partecipante/giornata, blocco dopo kickoff, +1 se segno 1X2 corretto.
- Test audit correzioni: valore precedente, nuovo valore, motivazione, timestamp.
- Non sovrascrivere pronostici o punteggi storici.

### P3 — API-Football
1. Verificare la presenza dei secrets nel progetto test senza leggere/esporre i valori.
2. Eseguire un test autenticato della Edge Function con sessione Derby valida.
3. Verificare cache, cooldown, 80/giorno, fallback stale, reset UTC e risposte provider.
4. Mappare ID squadre/competizioni e stati conclusi FT/AET/PEN.
5. Garantire import idempotente e nessuna modifica automatica ai pronostici.
6. Solo dopo, pianificare PR e deploy separato in produzione.

### P4 — Distribuzione pubblica
- Collaudo responsive e accessibilità sui due iPhone.
- Test backup/restore e rollback.
- Documentare privacy, sicurezza, hosting, monitoraggio e gestione incidenti.

## Regole di continuità

- Mai inserire API key, service key, codici Derby o token nel repository, nei documenti, nei backup pubblici o nei log.
- Non modificare dati applicativi di produzione durante migrazioni di sicurezza.
- Non fare merge con test rossi.
- Distinguere sempre codice, migration applicata, funzione deployata, Pages pubblicato e test su dispositivo.
- Ripartire da questa roadmap e dal commit main indicato; non ricreare PR già integrate.
