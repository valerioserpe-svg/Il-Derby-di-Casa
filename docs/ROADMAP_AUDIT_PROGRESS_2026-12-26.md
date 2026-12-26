# Roadmap — verifica operativa e stato al 26 dicembre 2026

Questo documento integra la roadmap senza sostituire o cancellare le note storiche già presenti. Riporta soltanto controlli effettivamente eseguiti durante la ricognizione del repository e dei servizi collegati.

## Stato GitHub

- Branch di rilascio: `main`.
- HEAD verificato: `2c4ca452d1e1e18397221bfa3edc002bdc43ace0` — “Restyling Schedina in stile Supercoppa”.
- GitHub Actions sul commit: run #583, workflow “Controlli di integrazione”, conclusione `success`.
- Il job ha completato i controlli previsti, inclusi smoke test Chromium, test Node, test Deno, type-check e creazione backup ZIP.
- Sono presenti PR aperte #109 e #107 per la costruzione DOM sicura delle card Schedina, entrambe con stato di merge `dirty`; non sono state unite. La PR #104 riguarda il filtraggio degli eventi Sentry generati su host locali ed è anch'essa aperta.
- Non eseguire merge automatici delle PR in conflitto. Prima confrontare i diff e mantenere una sola linea di intervento per ciascuna modifica.

## Stato Supabase

Progetti verificati tramite gli strumenti collegati:

- Produzione `jnxwcjzmfnqkscmlwebk`: `ACTIVE_HEALTHY`.
- Test `zpzoneiujrmffibwefwv`: `ACTIVE_HEALTHY`.

Nel progetto produzione sono presenti le tabelle `derby_state`, `football_api_cache` e `football_api_usage`, tutte con RLS attivo. Il controllo Supabase rileva RLS senza policy su queste tre tabelle; ciò è coerente con il modello di accesso server-side tramite service role. Non aggiungere policy pubbliche senza una revisione architetturale.

La funzione RPC `claim_football_api_request(integer, integer)` è eseguibile da `service_role` e `postgres`, ma non da `anon` o `authenticated`. Non modificare questi permessi.

È segnalato un indice non utilizzato su `football_api_cache.expires_at`. Non rimuoverlo: l'assenza di utilizzo osservato non giustifica una modifica distruttiva e il carico reale può cambiare.

Le Edge Functions di produzione risultano ACTIVE:
- `derby-auth`: versione 34.
- `football-data`: versione 10.

Non è stata eseguita alcuna migrazione o modifica ai dati di produzione durante questa ricognizione.

## Verifiche di sicurezza — autenticazione

Nel sorgente attivo di `derby-auth` è presente il confronto SHA-256 a tempo costante tramite `safeCodeEqual`. Il preflight `OPTIONS` viene gestito prima della lettura del body. Le risposte passano dalla funzione comune che aggiunge gli header CORS.

Nel percorso di login esaminato non è stata trovata una protezione esplicita contro tentativi ripetuti (rate limiting server-side). Questo è un punto da approfondire; la sola assenza di una chiamata visibile nel file principale non prova che non esistano controlli infrastrutturali esterni.

**Azione successiva:** progettare un rate limiter additivo e testarlo nell'ambiente di test. Non applicare modifiche al login live o migrazioni di produzione senza un piano verificabile, test di compatibilità e approvazione preventiva.

## Big Balls

Il sorgente operativo `football-data` usa Big Balls, una cache server-side e una quota interna con intervallo minimo di 60 secondi e limite di 80 aggiornamenti logici al giorno. Un aggiornamento può leggere fino a cinque pagine da 200 righe: il massimo teorico documentato è quindi 400 richieste al provider al giorno, a seconda della paginazione effettiva.

Il codice gestisce fallback stale e rifiuta di pubblicare un turno incompleto quando non sono presenti tutte le dieci partite. Resta necessario un collaudo live autenticato con il provider e la verifica della contabilizzazione delle richieste secondo il piano attivo. Non sono state effettuate chiamate di refresh né modifiche alla cache durante questo audit.

## Sentry

È stato individuato il progetto Sentry `il-derby-di-casa` nell'organizzazione `derby-di-casa`. Sono presenti due issue non risolte:
- `IL-DERBY-DI-CASA-2`: SyntaxError “Unexpected identifier 'updateDay'”, due occorrenze; l'evento esaminato proviene da HeadlessChrome su un URL localhost e risulta marcato environment production.
- `IL-DERBY-DI-CASA-1`: SyntaxError “Identifier 'DerbyRules' has already been declared”, una occorrenza; anche l'evento esaminato proviene da HeadlessChrome su localhost.

Questi eventi hanno caratteristiche compatibili con test browser locali erroneamente etichettati come produzione; non devono essere trattati come prova di un errore attualmente riprodotto dagli utenti. La PR #104 propone un filtro `beforeSend` per gli host locali, ma è ancora aperta e non va unita senza risolvere lo stato `dirty` e rieseguire la CI.

## PWA e dipendenze runtime

Il Service Worker presente su `main` usa cache `v57`, include gli asset locali e applica network-first alla navigazione e cache-first agli asset same-origin. L'installazione esegue `skipWaiting()` dopo il completamento della cache e l'attivazione reclama i client. Non è consigliata una riscrittura del Service Worker.

La documentazione precedente contiene una versione PWA v54 e riferimenti storici al provider API-Football. Tali note vanno conservate come storico, ma questo documento conferma che il provider operativo è Big Balls e che il Service Worker corrente su `main` è v57.

## Modifiche effettuate

Nessuna modifica a codice applicativo, dati, migrazioni, permessi, Edge Functions o deploy di produzione è stata eseguita durante questa ricognizione. Questo file è un'aggiunta documentale isolata, destinata a rendere più chiaro il punto di partenza e a prevenire interventi duplicati o rischiosi.

## Prossimi passi non distruttivi

1. Risolvere la duplicazione/conflitto delle PR #107 e #109 con un confronto dei diff; non effettuare merge finché GitHub segnala `dirty`.
2. Rieseguire la CI su un branch aggiornato e verificare la costruzione DOM sicura delle card Schedina.
3. Preparare test di rate limiting per i tre flussi di login nell'ambiente Supabase di test, senza distribuire la modifica in produzione.
4. Eseguire un collaudo Big Balls controllato e autenticato nell'ambiente test; registrare esito, cache, quota e stati delle partite.
5. Valutare la rimozione delle dipendenze CDN solo dopo aver verificato il CSS generato e il comportamento offline su preview.
