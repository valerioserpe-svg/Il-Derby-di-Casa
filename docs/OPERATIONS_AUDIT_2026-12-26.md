# Audit operativo — 26 dicembre 2026

## Scopo e perimetro

Questa nota registra una ricognizione in sola lettura del repository GitHub e dei progetti Supabase collegati. Non sono state eseguite migrazioni, modifiche al database, aggiornamenti dei secrets, deploy di Edge Functions o modifiche ai dati applicativi.

Repository: `valerioserpe-svg/Il-Derby-di-Casa`  
Branch di riferimento: `main`  
Commit di riferimento: `2c4ca452d1e1e18397221bfa3edc002bdc43ace0`

## Stato GitHub

- La branch `main` punta al commit sopra indicato.
- Sono presenti branch storici di backup, stabilità, sicurezza, documentazione e design. Non sono stati eliminati o riscritti.
- Al momento della ricognizione risultano aperte le PR #104, #107 e #109.
- PR #107 e #109 riguardano entrambe il rendering sicuro delle card Schedina; PR #109 risulta in stato di merge `dirty` e non va unita senza prima risolvere la divergenza. Non unire entrambe le PR duplicate.
- PR #104 riguarda il filtraggio da Sentry degli errori generati nei test locali.
- Il check GitHub Actions `frontend-and-rules` della PR #104 è completato con esito `success`.
- Il check GitHub Actions `frontend-and-rules` della PR #109 è completato con esito `success`.
- Il check Supabase Preview delle PR #104 e #109 risulta `skipped`: la creazione automatica di preview branch è disabilitata nelle impostazioni di integrazione. Quindi i check verdi non attestano un database Supabase preview.
- Il commit corrente di `main` ha lo stato GitHub commit status `pending` senza status individuali restituiti in quella lettura; verificare i check della run più recente prima di ogni merge/deploy.

## Stato Supabase

Sono stati individuati due progetti, entrambi `ACTIVE_HEALTHY`:

| Ambiente | Project ref |
|---|---|
| Produzione | `jnxwcjzmfnqkscmlwebk` |
| Test | `zpzoneiujrmffibwefwv` |

### Produzione

- Edge Function `derby-auth`: ACTIVE, versione 34, `verify_jwt=false`.
- Edge Function `football-data`: ACTIVE, versione 10, `verify_jwt=false`.
- Le funzioni applicano autenticazione di sessione Derby lato server; non modificare `verify_jwt` senza un audit specifico del flusso di autenticazione.
- Tabelle pubbliche osservate: `derby_state` (1 riga), `football_api_cache` (0 righe), `football_api_usage` (1 riga). RLS risulta attivo sulle tre tabelle.
- Migrazioni registrate: `20261223000100`, `20261223000200`, `20261224092512`, `20261224092658`.
- Il controllo dei privilegi della RPC `claim_football_api_request(integer, integer)` conferma `EXECUTE` negato a `anon` e `authenticated`, consentito a `service_role` e `postgres`.
- Supabase Issues non segnala finding di sicurezza di severità warning/critical. I controlli completi riportano tre tabelle con RLS attivo e nessuna policy; è coerente con il modello di accesso esclusivamente server-side, ma va mantenuto documentato e non vanno aggiunte policy pubbliche.
- È segnalato un indice non usato su `football_api_cache.expires_at`. Non rimuoverlo: la mancata osservazione di utilizzo non è motivo sufficiente per un cambiamento in produzione.

### Test

Il progetto test è ACTIVE_HEALTHY. Il lint restituisce gli stessi finding informativi di RLS senza policy e indice non usato. Non è stato eseguito alcun reset, merge o deploy sul progetto test durante questa ricognizione.

## Autenticazione e sicurezza

- `derby-auth` gestisce login condiviso, login personale e login amministratore.
- Il confronto del codice utilizza `safeCodeEqual()`, con SHA-256 e confronto a tempo fisso sulla lunghezza dell'hash.
- Le richieste `OPTIONS` vengono gestite prima di leggere il body JSON.
- Le operazioni privilegiate vengono eseguite server-side tramite service role; il client non deve ricevere la chiave service role.
- Nel percorso di login esaminato non è stata individuata una protezione esplicita contro tentativi ripetuti (rate limiting per IP/identità o ritardo progressivo). Questo è un punto da progettare e testare, non una prova di compromissione.
- Non è stato possibile verificare i valori o la presenza dei secrets: non vanno stampati, esportati o condivisi. La loro presenza va verificata in Supabase Dashboard senza esporne i valori.
- Non è stata apportata alcuna modifica live ai permessi, ai secrets o all'autenticazione.

## Provider Big Balls

Il sorgente operativo `football-data` usa Big Balls Sports Data:

- cache con TTL di 60 secondi;
- limiter interno di un aggiornamento logico ogni 60 secondi e massimo 80 aggiornamenti logici al giorno;
- fino a cinque pagine da 200 righe per refresh;
- fallback a cache stale in caso di provider o quota non disponibili;
- rifiuto di round Serie A incompleti (10 partite) prima della pubblicazione/cache.

Il tetto teorico è fino a 400 chiamate upstream in una giornata di 80 refresh nel caso peggiore di cinque pagine ciascuno. La compatibilità con il piano effettivo Big Balls non è dimostrata dal solo codice. Non è stata eseguita una chiamata live al provider in questa ricognizione, né sono stati modificati cache, quota o risultati.

## PWA e documentazione

- Il Service Worker su `main` usa cache `v57`, strategia network-first per navigazione, cache-first per gli asset same-origin e fallback offline.
- Il README conserva riferimenti non allineati allo stato corrente (ad esempio PWA v54 e versioni Edge Function precedenti). Le sezioni che descrivono API-Football sono in parte marcate come storiche, ma alcuni passaggi storici restano facilmente confondibili con le istruzioni correnti.
- La correzione della documentazione va fatta in modo additivo, preservando la cronologia utile e distinguendo chiaramente stato attuale e storico. Nessun asset o comportamento del Service Worker è stato modificato.

## Sentry

Nel progetto Sentry `il-derby-di-casa` risultano due issue unresolved:

- `IL-DERBY-DI-CASA-2`: `SyntaxError: Unexpected identifier 'updateDay'`, due occorrenze.
- `IL-DERBY-DI-CASA-1`: `SyntaxError: Identifier 'DerbyRules' has already been declared`, una occorrenza.

Gli eventi esaminati provengono da HeadlessChrome su URL localhost/127.0.0.1 durante test automatizzati, ma sono etichettati `environment: production`. La PR #104 propone un filtro limitato agli host locali; il check frontend è verde. Non risolvere o ignorare le issue prima di verificare che la PR venga integrata e che gli eventi locali cessino. Non aggiungere identificativi personali o IP ai payload diagnostici.

## Prossime attività a basso rischio

1. Rivedere le PR #104, #107 e #109 evitando merge duplicati o branch in conflitto.
2. Progettare una protezione anti-brute-force per i login, con storage/limiter server-side e test; non deployare modifiche auth in produzione senza test dedicati e rollback.
3. Verificare Big Balls con una richiesta autenticata controllata nell'ambiente test e misurare paginazione/quota; non modificare dati reali.
4. Aggiornare la documentazione con una sezione di stato corrente e mantenere lo storico.
5. Valutare la rimozione delle dipendenze CDN solo dopo aver verificato il CSS generato e il comportamento offline; non rimuovere font o asset attualmente funzionanti.

## Vincoli di conservazione

Nessuna modifica ai dati applicativi, punteggi, storico, Albo d'Oro, Supercoppa, Pronostico Volante, sincronizzazione, permessi live o secrets è stata effettuata durante l'audit. Qualsiasi modifica a questi elementi richiede backup verificabile, test mirati e approvazione preventiva quando comporta rischio irreversibile.
