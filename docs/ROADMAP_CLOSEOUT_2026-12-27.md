# Chiusura roadmap tecnica — 27 dicembre 2026

## Stato generale

Questo documento sostituisce le precedenti note di avanzamento come checkpoint operativo. Non dichiara completati test live che non sono stati eseguiti.

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Main verificato: `a1fa0e81bba79e7fa7e9ee49b0b4ed612dad4ed3`
- Ultima CI verificata: run #631, esito `success`
- PR GitHub aperte: 0
- Issue GitHub aperte: 0
- Supabase TEST: `zpzoneiujrmffibwefwv`, `ACTIVE_HEALTHY`
- Produzione: nessun deploy, migrazione o aggiornamento dati effettuato durante questo checkpoint.

## I sei cantieri

| Cantiere | Stato | Evidenza / limite residuo |
|---|---|---|
| Big Balls | Codice e configurazione TEST predisposti; live test da completare | `football-data` TEST v7 contiene l'integrazione Big Balls. Il secret `BBS_API_KEY` è stato aggiunto alla Dashboard TEST il 27/12. Nessuna richiesta autenticata successiva è presente nei log consultati; la chiave non è stata validata contro il provider. |
| Autenticazione | Implementazione e test automatici completati; E2E positivo residuo | `derby-auth` TEST v78. I tre flussi condiviso, personale e admin sono coperti dai test automatici e dal rate limiter. `DERBY_ADMIN_CODE` è stato aggiunto alla Dashboard TEST il 27/12. Non è stato eseguito un login valido end-to-end con credenziali reali. I flussi personali restano intenzionalmente non configurati secondo la scelta del codice condiviso. |
| PWA | Completato | Tailwind CSS 3.4.17 compilato localmente, CDN Tailwind/Google Fonts rimosse dal runtime, font locali, Service Worker v58; CI compila e testa il bundle. |
| Schedina e zoom | Completato | Test browser responsive su dieci partite, più viewport mobile e zoom; CI verde. |
| Direzione visuale | Consolidata | `docs/UI_DIRECTION.md` descrive la direzione corrente; nessun redesign integrale non approvato. |
| Storico, Supercoppa, sync e recovery | Test automatici completati; recovery live non certificato | Test automatici per albo, Supercoppa, merge e conflitti sync; `docs/RECOVERY_RUNBOOK.md` e test di sicurezza export. TEST non contiene uno storico rappresentativo e non è stata eseguita una prova di restore reale. |

## Verifiche Supabase TEST

Edge Functions osservate il 27/12:

| Funzione | Versione | Stato |
|---|---:|---|
| `derby-auth` | 78 | ACTIVE |
| `football-data` | 7 | ACTIVE |

Secrets aggiunti dall'utente nella Dashboard del progetto TEST:
- `BBS_API_KEY`
- `DERBY_ADMIN_CODE`

I valori restano segreti e non sono stati letti, copiati nel repository o riportati in questo documento. La presenza nella Dashboard non equivale a validazione funzionale.

Snapshot read-only di `public.derby_state`:
- `updated_at = 2026-12-23 08:24:47 UTC`
- `md16`: 0 partite
- `albo`: 0 righe
- Supercoppa: nessun `closedAt`

Non è stato modificato alcun risultato, record storico, dato Supercoppa o contenuto di `derby_state`.

I log Edge Function disponibili non mostrano richieste di test successive all'aggiunta dei secrets. Le ultime richieste registrate prima dell'aggiornamento restituivano 503 e appartenevano alle vecchie versioni delle funzioni. Non usarle come prova dello stato attuale.

## CI e controlli automatici

Run #631: `success`.
- compilazione Tailwind locale: success
- smoke browser Supercoppa: success
- sintassi JS e moduli: success
- suite automatica Node: success
- test Deno rate limit, Supercoppa, Volante, Big Balls e sessioni: success
- type-check Edge Functions: success
- backup ZIP Actions: success
- diagnostica backend live: skipped (opt-in)

La diagnostica live è stata resa opt-in per non accumulare tentativi di login nel rate limiter a ogni PR. Il successo CI non certifica un round-trip del provider Big Balls.

## Sentry

La ricerca corrente delle issue unresolved nel progetto `il-derby-di-casa` non ha restituito issue aperte. Continuare a monitorare gli eventi sul dominio pubblicato; non riaprire o modificare filtri senza nuove evidenze.

## Chiusura e criteri di accettazione residui

La parte di codice, CI, sicurezza di base, PWA, responsive UI e test automatici è consolidata. La roadmap non può essere dichiarata integralmente chiusa finché non sono verificati:

1. Login amministratore positivo nell'app TEST.
2. Richiesta fixtures autenticata a Big Balls con risposta completa e dieci partite del round.
3. Verifica cache/quota e invarianza di `derby_state.updated_at` dopo la richiesta.
4. Prova di restore su un dataset sintetico rappresentativo e isolato, senza copiare dati produzione.

Questi quattro punti richiedono un flusso autenticato reale o un dataset TEST adeguato; non vanno sostituiti da chiamate anonime, test unitari o seed di dati di produzione.

## MagicPath

Il tentativo di aggiornare/chiudere la roadmap nel canvas MagicPath è stato bloccato dal limite quota dell'account (50/50 chiamate esterne utilizzate). Nessuna modifica al canvas è stata effettuata. Questo documento GitHub conserva il closeout tecnico e lo stato verificabile fino al ripristino della quota MagicPath.


## Aggiornamento finale — 27 dicembre 2026, 12:15 UTC

Questo addendum prevale sui valori di branch/PR/CI riportati sopra quando sono in conflitto.

### Correzione ambiente TEST e telemetria

- PR #126 **merged** in `main` (squash commit `6093ef5fbac7b8ce6463a7f8ad502a1bbe212398`).
- Il namespace delle chiavi `sessionStorage` della schermata celebrativa è ora distinto in `/test/`: lo stato della celebrazione TEST non può più sopprimere quello produzione sullo stesso origin.
- Sentry della copia TEST è etichettato `environment: test`, non `production`.
- Workflow `Controlli di integrazione`, run #640 sulla PR #126: **success**.
- Modifica circoscritta a `test/app.js` e `test/index.html`; nessuna modifica al frontend root, ai dati Supabase o alle Edge Functions di produzione.

### Stato aggiornato dei sei cantieri

| Cantiere | Implementazione | Collaudo residuo |
|---|---|---|
| Big Balls | Codice provider, paginazione, validazione round completo, cache/quota e test automatici presenti; funzione TEST attiva v7 | Una richiesta autenticata live con chiave TEST valida e risposta completa di 10 partite |
| Autenticazione | Login condiviso/admin, sessioni e rate limiting implementati e testati; funzione TEST attiva v78 | Login amministratore positivo con codice TEST reale; i login personali restano disabilitati per scelta progettuale |
| PWA | Asset locali, CSS compilato, offline e Service Worker verificati | Nessun blocco tecnico noto |
| Schedina e zoom | Layout responsive e test browser per 10 partite superati | Nessun blocco tecnico noto |
| Direzione visuale | Direzione UI documentata e consolidata | Eventuali ulteriori modifiche sono evolutive, non necessarie alla chiusura tecnica |
| Storico, Supercoppa, sync e recovery | Test automatici su albo, competizioni, merge/conflitti e procedure recovery superati | Restore end-to-end su dataset sintetico isolato; non usare dati produzione |

### Criteri non certificati (non dichiarare completati)

1. Login amministratore positivo nel sito TEST.
2. Round-trip Big Balls autenticato, con 10 partite e verifica cache/quota.
3. Verifica post-chiamata che `derby_state.updated_at` resti invariato.
4. Restore su dataset sintetico rappresentativo e isolato.

I punti 1–3 richiedono credenziali/chiavi già presenti nel progetto TEST e un flusso autenticato reale. Il solo esito CI non è una prova di integrazione provider. Il punto 4 richiede un ambiente dati isolato. Non sono stati modificati risultati, storico, Albo d'Oro o Supercoppa.

### Chiusura roadmap e MagicPath

La parte implementativa dei sei cantieri è consolidata; la chiusura operativa complessiva resta **condizionata** ai quattro criteri sopra. Il canvas MagicPath non è stato aggiornato perché il precedente tentativo ha restituito il limite quota 50/50. La roadmap GitHub è il registro tecnico verificabile fino al ripristino della quota MagicPath.


## Aggiornamento operativo — 27 dicembre 2026, dopo PR #127

### Big Balls — correzione integrata e deploy TEST

- PR #127, `Fix mapping and pagination for Big Balls Serie A fixtures`, **merged** in `main` con squash.
- Commit di merge: `92bd5cd3daff3c7aa2a0ce3cf5f95f553dba40d8`.
- CI sulla revisione finale della PR: run #647, **success**. Smoke browser, sintassi, suite Node, test Deno e type-check Edge Function completati con successo; la diagnostica backend live è rimasta `skipped` perché opt-in.
- Correzioni: identificativo campionato `serie-a`, paginazione con `offset` e normalizzazione delle etichette di giornata prima della selezione.
- Edge Function `football-data` distribuita esclusivamente su Supabase TEST `zpzoneiujrmffibwefwv`, versione 9, stato `ACTIVE`.
- `derby-auth` TEST resta alla versione 79. Nessun deploy su produzione.

### Evidenze e limiti aggiornati

- Il progetto Supabase TEST risulta `ACTIVE_HEALTHY`.
- La tabella `football_api_cache` risulta vuota al controllo successivo al deploy; non è stata simulata una risposta provider.
- Non è stata ancora eseguita una richiesta autenticata live al provider Big Balls. Chiave e segreti non sono stati letti né riportati.
- Il controllo tentato sui log ha usato un nome tabella non disponibile; non viene considerato evidenza di assenza di errori.
- Restano da certificare: login amministratore positivo, round-trip Big Balls autenticato con 10 fixtures, verifica cache/quota e invarianza di `derby_state.updated_at`, restore su dataset sintetico isolato.

**Stato della roadmap:** implementazione Big Balls aggiornata, test automatici verdi e deploy TEST effettuato; collaudo provider live ancora aperto. Gli altri criteri non vengono marcati come completati senza evidenze.


## Audit comparativo finale — 27 dicembre 2026, post-PR #127

### Giudizio di allineamento

Il progetto è **in linea con l'impostazione della roadmap del 26/12**: consolidamento incrementale, nessuna riscrittura, protezione dello storico e verifica prima del rilascio. Non risultano merge di redesign o refactoring fuori perimetro. La correzione Big Balls (PR #127) è coerente con la Fase 2 e non altera il frontend di produzione né i dati di gioco.

La roadmap non è però chiudibile: i test automatici verdi non sostituiscono i collaudi autenticati reali né il recovery rappresentativo.

### Stato per fase della roadmap originaria

| Fase | Stato | Evidenza | Residuo |
|---|---|---|---|
| 1. Sicurezza e accessi | **Parziale** | Test Deno rate limit/sessione; ACL RPC e tabelle TEST verificati read-only; CI verde | Login admin valido, audit log/Sentry e verifica end-to-end ruoli/azioni privilegiate |
| 2. Dati calcistici Big Balls | **Parziale** | PR #127 merged; provider slug, offset, mapping round testati; function TEST v9 | Round-trip autenticato, 10 fixture, cache, 429/fallback/concorrenza e quota effettiva chiave |
| 3. Stabilità PWA | **Completata lato codice/CI** | Tailwind locale, font locali, SW v58; smoke browser CI verde | Prova installata e offline su dispositivi fisici iOS/Android |
| 4. Restyling grafico | **Direzione approvata / consolidamento parziale** | Direzione visuale documentata e implementazioni circoscritte già presenti | Restyling complessivo non da anticipare; mantenere interventi per componenti e previa verifica visuale |
| 5. Collaudo e rilascio | **Aperta** | CI run #648 e #649 success | Multi-device reale, login reale, provider live, recovery test rappresentativo, backup/rollback verificati |

### Confronto con l'analisi tecnica del 26/12

| Criticità dell'analisi | Valutazione corrente |
|---|---|
| Tailwind CDN/runtime | Risolta nel codice corrente: CSS locale generato e controllato in CI |
| Login/rate limiting | Implementato e unit-tested; manca collaudo con credenziali valide e controllo operativo dei log |
| Paginazione/provider | Corretto su serie-a e offset; test automatici verdi; live provider ancora non certificato |
| Cache provider | Il codice attuale usa TTL 60 secondi; runbook allineato al comportamento del codice. Il TTL non va confuso con il cooldown upstream, anch'esso 60 secondi |
| Frontend concentrato/handler inline | Debito tecnico ancora presente (10 handler inline rilevati nell'archivio caricato il 26/12). Non è un blocco P0; refactoring modulare incrementale P2, senza riscrittura |
| Stato in singolo JSON | Scelta ancora accettabile per la scala dichiarata; non normalizzare ora. Preservare compare-and-swap e rollback |
| Riproducibilità | Pipeline CI usa Node 24, Tailwind 3.4.17, Playwright 1.62.1 e Deno v2; mantenere manifest e lockfile correnti e aggiornare l'archivio baseline |
| Osservabilità/privacy | sendDefaultPii: false e separazione environment TEST risultano documentate; audit dei payload eventi effettivi non eseguito |

### Compatibilità delle quote Big Balls

La documentazione ufficiale Big Balls consultata il 27/12 riporta per il piano Free 1.000 richieste/giorno e 100 richieste/minuto. L'Edge Function può effettuare fino a cinque chiamate upstream per refresh; con 80 refresh logici/giorno il tetto teorico è 400 richieste/giorno, quindi sotto il tetto Free pubblicato. Il piano effettivo della chiave TEST e gli header quota reali restano da verificare. Riferimenti: https://bigballsdata.com/docs/rate-limits e https://bigballsdata.com/openapi.json.

### Verifiche ambiente aggiornate

- TEST Supabase ACTIVE_HEALTHY; derby-auth v79, football-data v9.
- Produzione Supabase ACTIVE_HEALTHY; derby-auth v34, football-data v10; nessun deploy eseguito durante questo audit.
- CI run #648 (merge PR #127) e #649 (documentazione): success. La diagnostica backend opt-in è rimasta skipped.
- derby_state.updated_at TEST resta 2026-12-27 10:07:28.931+00; tabella cache provider vuota; contatore quota interno 3. Non abbiamo attribuito i claim a una specifica chiamata provider.
- ACL RPC e tabelle TEST coerenti con accesso server-side; i finding RLS no-policy sono informativi e attesi con questo modello.
- Il drift migration TEST/main resta aperto; nessuna migration è stata applicata.

### Azioni residue ordinate per priorità

1. **P0 — Collaudo auth TEST:** invalid credentials devono essere respinti con 401, admin configurato; completare poi un login valido con codice TEST nel browser.
2. **P0/P1 — Big Balls live TEST:** sessione valida, 10 fixtures, confronto dati sorgente, cache, cooldown, header quota, fallback e invarianza fingerprint derby_state.
3. **P1 — Recovery sandbox:** costruire un dataset interamente sintetico e isolato; provare restore, rollback e verifica Albo/Supercoppa senza dati personali o di produzione.
4. **P1 — Migration drift:** ricostruire la migration mancante dal DB/registro e dai commit storici, senza riapplicare schema o alterare permessi finché il diff non è verificato.
5. **P2 — Refactoring incrementale frontend:** ridurre handler inline e script incorporati con test visuali/regressione; non anticipare un redesign complessivo.

**Sicurezza operativa:** nessun dato applicativo è stato scritto durante questo audit. Non sono stati modificati punteggi, storico, Albo d'Oro, Supercoppa o dati Supabase di produzione. La chiusura resta subordinata alle prove live e recovery sopra elencate.

## Aggiornamento audit — migration history e test smoke, 27 dicembre 2026

- PR #129 è stata integrata con squash nel commit `e2e99770f331f4562a059372ad84ef16c6d0288b`. La CI della PR #129 e la CI post-merge #653 hanno superato compilazione, smoke browser, suite Node, test Deno, type-check e backup ZIP. Il solo backend live smoke è rimasto `skipped` perché opt-in.
- Il test backend ora distingue la sessione Derby non valida (401) dalla configurazione server mancante (503); nessun login positivo o chiamata provider è stata eseguita da questa correzione.
- I log Big Balls precedentemente disponibili (12:19–12:22 UTC) appartengono alla versione TEST v8, non alla v9. Non sono prova di errore della versione v9. Non risulta una richiesta live completata con v9.
- Il fingerprint read-only della stanza TEST resta invariato: `updated_at = 2026-12-27 10:07:28.931+00`, MD5 `faf590937aa8d7e84b90059fbe701cc0`, 440 byte. La cache provider è vuota; il contatore giornaliero interno era 3.
- La migration `20261224130511 restrict_rls_auto_enable_rpc_execution` è stata recuperata dal ledger Supabase TEST e ricostruita esattamente nel repository. La funzione `public.rls_auto_enable()` risulta eseguibile soltanto dal proprietario postgres, con event trigger `ensure_rls` attivo. È stato aggiunto un test statico per preservare il contratto. Nessuna migration è stata applicata al database.
- Restano da certificare login amministratore positivo, round-trip Big Balls autenticato su v9 con 10 fixtures e recovery rappresentativo. La creazione di una branch Supabase isolata richiede conferma esplicita di costo; non è stata creata alcuna risorsa fatturabile.


## Aggiornamento continuo — 27 dicembre 2026, ore 14:xx

- CI post-merge #655 verde sul commit `e78dcc321242ef96a1dbb337bad8faeaaf6debd0`; GitHub Pages #139 deploy riuscito.
- PR #129 e #130 integrate. Migration ledger TEST: sei versioni; repository: sei file. Stato RLS auto-enable confermato read-only, nessuna migrazione applicata.
- TEST functions: `derby-auth` v79, `football-data` v9; produzione: v34 e v10. Nessun deploy effettuato.
- Round-trip JSONB sintetico (partita, Albo, Supercoppa, classifica e Volante) eseguito in sola lettura e risultato identico dopo serialize/deserialize. Non è un restore end-to-end.
- Big Balls v9: codice e suite mock coprono paginazione, normalizzazione, dieci fixture, cache 60s, cooldown 60s, quota 80/day e fallback. Cache live vuota, quota attuale 3; nessun log diagnostico v9 negli intervalli recenti. I vecchi errori v8 non vengono attribuiti a v9. Live round 10 fixture bloccato dall'assenza di sessione Derby autorizzata.
- PR #131 rende il backend smoke indipendente da una publishable key hardcoded, usando una secret GitHub TEST-only opzionale per il workflow opt-in. Non contiene access code o session secret.
- Refactoring P2 avviato in un ramo separato: dieci handler HTML inline sostituiti con action markers e delega eventi; test aggiunto per prevenire regressioni. Non è ancora integrato.
- Restano da certificare login positivo, Big Balls end-to-end con sessione valida, restore/rollback su database isolato e device fisici iOS/Android. Non è stata creata alcuna risorsa Supabase a pagamento.


## Aggiornamento verificato — 27 dicembre 2026, post-PR #132

Questo addendum prevale sui precedenti riferimenti a branch, versioni e CI quando non sono più attuali.

### Repository, refactoring e pubblicazione

- PR #129 **merged**: `e2e99770f331f4562a059372ad84ef16c6d0288b`.
- PR #130 **merged**: `e78dcc321242ef96a1dbb337bad8faeaaf6debd0`.
- PR #131 **merged**: `95f979d5ef0d4697fdaf40234261de04ffe9ea62`.
- PR #132 **merged** con squash: `db187d796ae421bae5d985d00d8cf83cf6cae0ef`. La PR rimuove i dieci handler HTML inline rilevati, introduce `data-derby-action` e un listener delegato in `app.js`, aggiunge il test statico dedicato e aggiorna lo smoke browser affinché apra prima la sezione Tornei.
- La scansione statica del branch PR #132 ha rilevato zero attributi handler inline residui negli elementi esaminati.
- CI PR #132 run #661 (ID `52114664866`) **success** sul commit head `5afd8967de38663385f2473e6f749813e6beae33`. Lo smoke browser Supercoppa, sintassi JS, suite Node, test Deno, type-check Edge Functions e creazione/pubblicazione ZIP sono riusciti. La diagnostica backend live è rimasta `skipped` per configurazione opt-in.
- CI post-merge run #662 (ID `52114873702`) **success** sul commit `db187d796ae421bae5d985d00d8cf83cf6cae0ef`.
- GitHub Pages deployment run #141 (ID `52114872188`) **success** sullo stesso commit. La pubblicazione Pages è quindi confermata.
- PR #132 ha avuto tre esecuzioni CI fallite (#658–#660) prima della correzione: i test browser usavano prima un selettore inline ormai rimosso e poi cercavano la card Supercoppa mentre il relativo hub Tornei era nascosto. Il test è stato corretto aprendo l'hub tramite navigazione prima di selezionare la card. La run #661 finale ha superato lo smoke browser.

### Stato aggiornato delle sei aree

| Area | Stato verificato | Residuo non certificato |
|---|---|---|
| Big Balls | Implementazione TEST e test automatici di mapping, selezione e paginazione superati; `football-data` TEST v9 ACTIVE nell'ultimo audit disponibile | Nessun round-trip live autenticato con 10 fixtures verificato; nessun controllo completo di quota upstream/cache dopo una risposta live |
| Autenticazione | Implementazione e test automatici rate-limit/sessioni superati; `derby-auth` TEST v79 ACTIVE nell'ultimo audit disponibile | Login amministratore positivo con credenziali reali non eseguito |
| PWA | Test automatici offline/service worker e build CI verdi | Installazione/offline su dispositivi fisici non attestata da questo ciclo |
| Schedina, responsive e zoom | Smoke browser e suite automatica CI verdi; test responsive/zoom esistenti inclusi nella suite | Collaudo manuale su telefoni fisici non eseguito |
| Direzione visuale | Direzione UI documentata e mantenuta; nessun redesign non approvato introdotto | Ulteriori ritocchi visuali restano evolutivi e soggetti a verifica dedicata |
| Storico, Supercoppa, sync e recovery | Smoke browser Supercoppa, suite automatica Node/Deno, test sync e storico verdi | Restore reale non provato; restore end-to-end richiede dataset TEST rappresentativo e isolato |

### Ambiente e sicurezza

- Il refactoring #132 è frontend-only. Non ha modificato Edge Functions, schema, migration, secrets o righe Supabase.
- Nessun deploy Supabase o migration è stato eseguito in questo ciclo.
- L'ultimo audit Supabase read-only disponibile indica TEST `zpzoneiujrmffibwefwv` con `derby-auth` v79 e `football-data` v9 attive, produzione `jnxwcjzmfnqkscmlwebk` con v34/v10 attive. Queste versioni non sono state modificate da PR #129–#132.
- Le verifiche ACL/RLS/RPC TEST riportate negli addendum precedenti restano il riferimento osservato. Non è stato eseguito alcun test che richieda accesso a credenziali segrete.
- La CI usa l'infrastruttura GitHub Actions e il workflow genera/pubblica un archivio ZIP dei sorgenti tracciati. Non è stato richiesto alcun upgrade o servizio a pagamento.

### Limiti e prossime attività gratuite

1. Eseguire il login amministratore positivo nell'ambiente TEST tramite un browser autorizzato e il codice inserito direttamente nell'interfaccia, senza trasmetterlo in chat.
2. Eseguire un round-trip Big Balls autenticato nel solo ambiente TEST, verificando 10 fixtures, mapping del turno, cache, quota e invarianza di `derby_state.updated_at`.
3. Preparare una strategia di recovery su dataset sintetico locale o su risorsa già disponibile e gratuita. Non creare un progetto/branch Supabase che richieda conferma di costo; non copiare dati produzione.
4. Migliorare il runbook per documentare esportazione, conservazione e verifica manuale del backup. L'app non offre ancora import JSON e non è stata provata una restore completa.
5. Eseguire, quando possibile senza costi, un collaudo fisico PWA/offline e sincronizzazione da due dispositivi.

La roadmap resta **parzialmente aperta** sui test live autenticati e sul recovery reale. La build, il refactoring handler, i test CI e la pubblicazione GitHub Pages sono completati. Nessun dato di gioco, storico, Albo d'Oro o Supercoppa è stato modificato da questo aggiornamento.


## Audit autonomo supplementare — 27 dicembre 2026, ore 16:15 CET

### Stato GitHub e pipeline
- Il commit principale verificato resta `2d07f20cca31c8bc75159e9b96ef1dbd244a59fe`.
- La run di integrazione #663 (ID `52115070391`) risulta completata con esito **success**. Tailwind locale, smoke browser Chromium Supercoppa, sintassi JavaScript, suite Node, test Deno, type-check Edge Functions e generazione/pubblicazione ZIP risultano superati.
- La diagnostica backend opt-in è esplicitamente **skipped**: la CI verde non dimostra un login reale né una chiamata Big Balls autenticata.

### Audit Supabase read-only
- TEST `zpzoneiujrmffibwefwv`: `ACTIVE_HEALTHY`; produzione `jnxwcjzmfnqkscmlwebk`: `ACTIVE_HEALTHY`. Nessun deploy o intervento sulla produzione.
- TEST Edge Functions: `derby-auth` v79 e `football-data` v9, entrambe ACTIVE.
- Le sei migration version registrate in TEST corrispondono alle sei migration presenti nel repository; non è stata applicata alcuna migration.
- Le quattro tabelle pubbliche esaminate hanno RLS attivo. Gli advisor riportano quattro finding informativi `RLS Enabled No Policy`, coerenti con il modello server-side/service-role documentato; non sono stati rilevati finding warning/critical nell'output di questo audit.
- Advisor performance: un indice `football_api_cache_expires_at_idx` risulta inutilizzato nel campione osservato. È un'indicazione informativa, non una ragione sufficiente per rimuoverlo senza misurazioni e revisione del carico.
- Snapshot read-only: una riga `derby_state`; `updated_at = 2026-12-27 10:07:28.931+00`; payload 560 byte secondo `pg_column_size(data)`; cache Big Balls 0 righe; contatore quota interno 3; 59 righe nel rate-limit. Non sono stati letti o esportati fingerprint, codici o secrets e non è stata modificata alcuna riga.

### Analisi accesso e limiti diagnostici
- L'utente segnala di non riuscire ad accedere. Il percorso `derby-auth` richiede la configurazione server `DERBY_SESSION_SECRET`, URL Supabase e service key; per il login condiviso richiede inoltre `DERBY_ACCESS_CODE`. Il login amministratore richiede `DERBY_ADMIN_CODE`. I secrets non sono stati letti, quindi non è possibile certificare che siano presenti o corretti.
- Il rate limiter è applicato prima dei tre flussi login e può restituire 503 se la protezione non è disponibile; credenziali errate restituiscono 401. Non è stato eseguito alcun tentativo con codici reali.
- La telemetria Edge disponibile termina alle 12:22 UTC e non fornisce evidenza di un tentativo di accesso successivo. Un tentativo di interrogazione dei log con un campo non supportato è stato scartato e non viene usato come evidenza.
- La revisione statica conferma che le Edge Functions ammettono l'origine GitHub Pages `https://valerioserpe-svg.github.io`. Non si modifica la allow-list senza verificare l'URL effettivo da cui viene aperta l'app.
- Non è possibile attribuire il blocco a un secret mancante, CORS, codice errato o rate limit senza un evento di login osservabile. Non si azzerano i rate limit e non si ruotano secrets alla cieca.

### Decisioni e residui
1. Login valido: **bloccato** dall'impossibilità attuale di accedere; non certificato.
2. Big Balls live con 10 fixtures: **bloccato** perché richiede una sessione Derby valida; nessuna richiesta provider artificiale.
3. Recovery reale: **non eseguito**. Il TEST attuale non contiene un archivio storico rappresentativo; il round-trip JSONB sintetico precedente non equivale a restore.
4. PWA fisica e sincronizzazione due dispositivi: **non certificate**; CI browser non sostituisce i dispositivi reali.
5. Restyling/Figma: nessun cambiamento grafico introdotto senza brief o destinazione Figma verificabile; la priorità rimane ripristinare l'accesso e chiudere i test d'integrazione.

**Garanzie di questo ciclo:** nessuna scrittura DB, nessun deploy Edge Function, nessuna migration, nessuna modifica a secrets, nessun accesso o modifica ai dati Supabase di produzione. Nessuna risorsa a pagamento creata.


## Aggiornamento di audit — 27 dicembre 2026, verifica screenshot e codice Serie A

### Evidenza utente
- Screenshot della web app in ambiente TEST: accesso all'interfaccia riuscito; schermata Serie A mostra **1ª giornata · 0 partite**, sorgente Big Balls e messaggio che il calendario non è disponibile. È una prova concreta del malfunzionamento percepito lato utente, non una prova della causa backend.

### Verifica statica del codice attuale su main
- football-data/index.ts usa sessione Derby firmata, cache condivisa, quota interna (60 secondi / 80 refresh logici al giorno), quindi recupero provider fino a cinque pagine da 200 e validazione del round completo a 10 partite.
- bigballs.ts richiede https://api.bigballsdata.com/v1/matches con sport=football, league=serie-a, stagione 2026, limit 200 e offset progressivo; normalizza kickoff_utc, squadre, score e round.
- La selezione di una giornata dipende da bigBallsRoundNumber(fixture.league.round); un formato round diverso dai pattern gestiti porta a zero partite anche se la risposta provider contiene fixtures. Non è stato possibile confermare il formato effettivo perché non è stata eseguita una richiesta autenticata live e non sono disponibili i payload del provider.
- In caso di errore provider la funzione converte la risposta in 502/429 generici; i log correnti non espongono dettagli del body provider né la durata per fase. Il frontend riceve retry_after_seconds e diagnostic_code dal servizio, ma il messaggio mostrato non visualizza il tempo di attesa.
- Il timeout del fetch upstream è 10 secondi per pagina; non è una prova che la causa sia il timeout. Il 502 riportato in precedenza non basta per distinguere timeout, risposta provider non-2xx, payload non valido o interruzione runtime.
- Il client sync.js usa un timeout di 15 secondi per la chiamata alla Edge Function; il backend chiama in sequenza fino a cinque pagine. Non va aumentato il numero di richieste né aggirato il cooldown per forzare una risposta.

### Stato aggiornato e limiti
- **Big Balls: BLOCCATO / NON CERTIFICATO LIVE.** Lo screenshot conferma 0 fixtures in UI. La causa esatta resta da determinare con una chiamata TEST autenticata e diagnostica redatta (status, durata, page count, shape/round metadata, mai token/header/body sensibile).
- **Autenticazione: PARZIALE.** Lo screenshot prova che una sessione permette di raggiungere la UI TEST, ma non prova il flusso admin né l'autorizzazione della funzione football-data.
- **PWA, responsive, refactoring handler e CI: completati lato codice/test automatici**, con i limiti già indicati per dispositivi fisici.
- **Recovery: PARZIALE.** Serializzazione JSONB sintetica e runbook non equivalgono a restore reale; non esiste ancora un collaudo restore/rollback completo.
- **Produzione: invariata.** Nessun deploy, migration, modifica secrets o scrittura dati effettuata in questo audit.

### Prossimi interventi autorizzati
1. Aggiungere diagnostica strutturata e minimizzata in TEST per distinguere errori upstream (HTTP status, elapsed time, pagina), payload non valido, round non riconosciuto e incomplete round; non registrare chiavi, authorization, sessioni o dati personali.
2. Aggiungere test deterministici per risposte provider 401/403/429/5xx, timeout, JSON malformato, paginazione, round label non canonica e round completo da dieci partite; testare che payload vuoti/parziali non sovrascrivano dati validi.
3. Migliorare la UI del cooldown usando il Retry-After restituito dal server e spiegando l'errore senza ripetere chiamate automatiche che consumino quota.
4. Eseguire il collaudo live solo dopo che è disponibile una sessione TEST autorizzata già presente nell'app e nel rispetto delle quote; non richiedere o copiare codici/secrets in chat.
5. Distribuire eventuali correzioni solo a TEST tramite workflow/PR, verificare CI e dati read-only; produzione resta sospesa finché il round-trip TEST completo non è riuscito.

La schermata 0 partite è pertanto un **bug riprodotto dall'utente ma non ancora risolto**. Non dichiarare conclusa la Fase 2 finché non viene verificato un round reale completo.
