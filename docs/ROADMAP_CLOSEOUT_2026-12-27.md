# Chiusura roadmap tecnica — 27 dicembre 2026

## Checkpoint operativo — 28 dicembre 2026, ore 10:05 CET

Questo checkpoint aggiorna lo stato operativo dopo le integrazioni Big Balls #138 e #139. Le note storiche successive restano conservate come audit trail e non descrivono più le versioni correnti.

- Main verificato: `b782aa51e2e50bd04c68164eaf39c783acc5530a`.
- PR #138 (indicizzazione dettagli match) e PR #139 (retry del cooldown interno 429) integrate.
- CI post-merge #702: success. GitHub Pages #148: success.
- Supabase TEST: `football-data` v13 ACTIVE; `derby-auth` v79 ACTIVE.
- Produzione: `football-data` v10 e `derby-auth` v34, invariate.
- Il retry frontend per il cooldown interno è in main; resta da verificare un round-trip autenticato che completi tutte le 10 partite richieste. Non dichiarare Big Balls chiuso finché il calendario TEST non mostra le partite.
- Sentry: nessuna issue unresolved trovata nella ricerca eseguita il 28/12; ciò non equivale a prova di assenza di errori.
- Supabase Security Advisor: quattro finding informativi `RLS Enabled No Policy` sulle tabelle server-side `derby_state`, `football_api_cache`, `football_api_usage`, `login_rate_limits`; nessun finding critico emerso nel controllo. Non aggiungere policy client senza una revisione del modello di accesso.
- Recovery: export JSON presente; import/restore UI non implementato. Restore reale da testare solo su dataset sintetico isolato; il record TEST corrente non è rappresentativo.
- PWA: il service worker principale passa da v58 a v59 e quello TEST da v1 a v2 per invalidare le cache precedenti e distribuire i bundle aggiornati. La verifica fisica su iOS/Android resta manuale.
- Nessuna modifica a dati storici, Albo d'Oro, Supercoppa o dati di produzione.

## Stato dei cantieri al checkpoint

| Cantiere | Stato verificabile | Residuo |
|---|---|---|
| Big Balls | Adapter dettagli e retry cooldown integrati; CI verde; funzione TEST v13 | Round-trip autenticato con 10/10 gare e verifica cache/quota |
| Autenticazione | Rate limiting, sessioni firmate e protezione backend coperte da test | Login e salvataggio end-to-end da due dispositivi |
| Sincronizzazione | Merge deterministico e conflitti coperti da test | Collaudo concorrente reale su due sessioni |
| Schedina | Test responsive e zoom automatizzati | Verifica visiva fisica su iPhone/Android |
| Supercoppa | Regole di chiusura e smoke browser coperti | Nessun residuo funzionale noto da CI; preservare dati |
| Albo d'Oro/storico | Test di integrità presenti | Verifica consultazione su ambiente reale senza scritture |
| PWA | Cache versioning e offline coperti da test browser | Installazione/aggiornamento offline su dispositivi fisici |
| Recovery | Runbook e protezioni export presenti | Restore controllato su dataset sintetico; niente import UI improvvisato |
| Osservabilità | Diagnostica minimizzata e ricerca Sentry eseguite | Verificare log della prossima invocazione autenticata |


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


## Correzione provider Big Balls — chiave campionato Serie A, 27 dicembre 2026

- Verifica della documentazione ufficiale Big Balls: la richiesta Serie A usa `league=seriea` per `GET /v1/matches?sport=football`. Riferimento: https://bigballsdata.com/serie-a-api (esempio API e FAQ).
- Il codice TEST v9 inviava invece `league=serie-a`. Il parametro non corrisponde alla chiave documentata e può restituire un elenco vuoto, che a valle viene interpretato come turno incompleto/zero partite.
- Correzione proposta nel branch `fix/bigballs-serie-a-league-key`: usare la chiave canonica documentata `seriea` e aggiornare il test di paginazione affinché verifichi esattamente il parametro inviato in entrambe le pagine.
- La correzione non modifica parsing round, soglia delle 10 partite, cache, quota, schema, dati applicativi o secrets.
- Il fix è proposto via PR e deve superare la CI prima di essere integrato. Nessun deploy Supabase eseguito; nessuna modifica a produzione.
- Il round-trip live autenticato resta necessario per certificare che la chiave TEST riceva effettivamente i dieci incontri e che cache/quota funzionino correttamente.


### Verifica differenze TEST rispetto alla funzione Big Balls distribuita in produzione — 27 dicembre 2026

- Confronto diretto read-only dei sorgenti Edge Function `football-data` nei due progetti Supabase: produzione `jnxwcjzmfnqkscmlwebk` e TEST `zpzoneiujrmffibwefwv`.
- La funzione di produzione usa `league=seriea` e paginazione `page=1,2,...`. Il ramo TEST già inviava la chiave campionato `seriea` dopo il primo intervento, ma continuava a usare `offset=0,200,...`. La divergenza residua sulla paginazione è stata quindi corretta per replicare il comportamento effettivamente distribuito e funzionante.
- I test ora asseriscono il contratto di richiesta completo (`sport=football`, `league=seriea`, `season`, `limit=200`, `page`), verificano che `offset` non venga inviato e coprono HTTP 401/403/429/500/503, JSON non valido e propagazione timeout senza retry.
- Il parser flessibile dei turni in TEST è mantenuto: non altera la query provider e consente di gestire etichette equivalenti senza compromettere la selezione numerica.
- Sentry: progetto `il-derby-di-casa` accessibile, nessun issue unresolved trovato nella finestra di 30 giorni. Questo non sostituisce il test live della funzione.
- La modifica resta confinata al branch e alla PR #134. Nessun deploy Supabase, nessuna migration, nessuna scrittura DB, nessuna modifica a secrets o produzione.


### Allineamento Big Balls TEST alla funzione di produzione — 27 dicembre 2026, ore 18:16 CET

- Confronto diretto dei sorgenti distribuiti: produzione usa `league=seriea`, `page=1..N` e seleziona il turno confrontando l'etichetta `round` esatta. TEST viene riallineato allo stesso adapter, senza euristiche non presenti in produzione.
- Test Deno: contratto query completo, assenza di `offset`, paginazione sequenziale, selezione per etichetta esatta, HTTP 401/403/429/500/503, JSON e payload non validi, timeout senza retry, overflow paginazione e round completi/incompleti.
- Sentry progetto `il-derby-di-casa`: nessun issue unresolved trovato negli ultimi 30 giorni al controllo del 27 dicembre 2026; il risultato non prova l'assenza di errori non acquisiti da Sentry.
- Nessuna chiamata live Big Balls, nessun consumo quota, nessun deploy Supabase, nessuna migration, nessuna modifica DB o secrets. Produzione invariata.
- Merge subordinato a CI completa verde e verifica dei check sul commit finale.


- La prima esecuzione CI ha individuato un'asserzione statica obsoleta in `tests/api-football-ui.test.cjs`: il test continuava a richiedere `serie-a` e `offset` anche dopo l'allineamento al contratto di produzione. Aggiornata l'asserzione a `seriea` e `page`, aggiunto il controllo che `offset` non venga inviato. La suite va rieseguita integralmente; il merge resta sospeso fino a esito verde.


- La verifica Deno ha poi intercettato un errore di narrowing TypeScript nel nuovo test del contratto HTTP (assegnazione a variabile nullable dentro il mock fetch). Il test è stato corretto usando un array di cattura tipizzato e una lettura esplicita dopo la chiamata. La CI va rieseguita sul nuovo head; nessuna modifica alla logica runtime è stata necessaria per questo errore.


## Aggiornamento diagnostica Edge TEST — 27 dicembre 2026, ore 19:45 CET

- Dopo il deploy TEST `football-data` v10, l'utente ha rilevato ancora `1ª giornata · 0 partite`. La verifica dei log riferiti allo screenshot ha osservato un HTTP 502 (`EDGE_FUNCTION_ERROR`) alle 18:36:48 UTC, seguito da tre HTTP 429 tra 18:36:51 e 18:37:08 UTC. Le chiamate successive risultano fermate dal cooldown interno; non sono evidenza di ulteriori errori provider.
- `football_api_cache` risultava vuota quando osservata; `football_api_usage` aveva 7 richieste nel giorno e ultima richiesta alle 18:36:46 UTC. Questi contatori non sono stati modificati.
- La PR diagnostica aggiunge log minimizzati per fase (`cache_read`, `quota_claim`, `provider_fetch`, `provider_normalize`, `round_select`, `cache_write`, `complete`) con classe/codice errore, durata e conteggi. Non registra token, chiavi, headers, payload o dati partita. Il percorso client e il contratto API restano invariati.
- I test statici verificano che le fasi siano loggate e che i log non includano variabili sensibili o payload.
- L'errore runtime originario non è ancora attribuito a provider, quota, cache o normalizzazione. Il deploy della diagnostica in TEST e una successiva richiesta autenticata autorizzata consentiranno di discriminare la fase senza chiamate artificiali.
- Nessuna modifica alla produzione, nessun accesso o modifica allo storico/Albo d'Oro/Supercoppa, nessuna migration e nessuna rotazione secrets.

## Stato generale dopo integrazione PR #134

- PR #134 integrata in `main` con commit squash `0b43caf746e18e1c049955357346b3c393d854c6`; CI post-merge #675 e GitHub Pages #144 risultano success.
- Adapter Big Balls TEST `football-data` v10 allineato al sorgente in main; produzione `football-data` v10 non modificata.
- La chiusura integrale della roadmap resta subordinata a: diagnosi del 502; una singola sincronizzazione TEST che restituisca dieci partite; verifica cache/quota; recovery su dataset sintetico isolato; prova PWA fisica/offline e sincronizzazione due dispositivi.


## Diagnosi selezione turno Serie A — 27 dicembre 2026, ore 21:52 CET

- Dopo il deploy TEST `football-data` v11, una richiesta autenticata ha raggiunto Big Balls e normalizzato 220 partite in 744 ms. La selezione del turno richiesto (`Regular Season - 1`) ha però restituito zero partite (`round_select`, `incomplete_round`). Questo esclude un errore di trasporto/provider fetch per quella richiesta; non dimostra ancora il formato dei valori `round` restituiti dal provider.
- Nuova diagnostica proposta: registrare il turno richiesto e una distribuzione minimizzata delle etichette turno (max 12 etichette, ciascuna troncata a 80 caratteri, con conteggi), senza squadre, ID, date o payload.
- La selezione resta esatta e non viene indebolita con euristiche prima di osservare le etichette reali. Nessun fallback a una giornata diversa, nessuna scrittura dati e nessuna chiamata provider aggiuntiva in questa fase.
- PR #136 subordinata a CI verde. Dopo merge e deploy TEST, una sola richiesta utente consentirà di identificare la forma delle etichette e implementare una normalizzazione deterministica coperta da test.


## Correzione strutturale giornata Serie A — 27 dicembre 2026

- Root cause verificata tramite log TEST v12: 220/220 record della lista `/v1/matches` non contengono `round`. La documentazione Big Balls Quickstart mostra che il list payload non espone il campo `round` nel record d'esempio; la pagina Serie A mostra invece `round` nel dettaglio match `/v1/matches/{id}` (esempio Atalanta–Napoli). Riferimenti: https://bigballsdata.com/docs/quickstart e https://bigballsdata.com/serie-a-api.
- Nuovo ramo `fix/bigballs-round-detail-index`: recupero `round` dall'endpoint ufficiale di dettaglio usando il canonical match UUID, mai da date o posizione nella lista.
- L'indice `source_id -> round` viene persistito nella tabella cache esistente per 30 giorni. L'arricchimento è limitato a 60 dettagli per refresh e 600 dettagli al giorno; la lista stessa continua a usare il limite logico interno esistente. Il limite lascia margine rispetto al piano provider Free documentato (100 richieste/minuto, 1.000/giorno).
- La prima indicizzazione di 220 record richiede più richieste distanziate dal cooldown già esistente. La UI riprova automaticamente fino a cinque volte, rispettando `retry_after_seconds`; timeout client portato a 70 secondi per la batch bounded.
- I dettagli con `round` assente vengono marcati null e non classificati per supposizione; errori temporanei restano ritentabili. Se i dettagli ufficiali non contengono round, il servizio fallisce in modo esplicito senza mostrare giornate inventate.
- Test Deno aggiunti per parsing dettaglio, errori temporanei, round null e cap batch; test statici per cache index, budget giornaliero e retry UI.
- Nessun deploy o chiamata provider eseguiti da questa PR; nessuna modifica a produzione, DB schema, secrets o dati storici. CI richiesta prima del deploy TEST.


## Worker Big Balls in background — checkpoint 28 dicembre 2026

- Branch tecnico aggiornato su `main` corrente, con modifiche alla sola logica di calendario e ai relativi test; nessun restyling o variazione di layout.
- Big Balls usa prima il campo ufficiale `round` già presente nella risposta della lista. Il dettaglio singolo è fallback soltanto per i record in cui la lista non restituisce un turno canonico. Il worker fallback usa batch da 50, concorrenza 20, pausa minima di 61 secondi dopo il completamento del batch, massimo due batch per attivazione e budget giornaliero di 240 richieste dettaglio. Le chiamate fallite vengono conteggiate nel budget.
- Il task usa `EdgeRuntime.waitUntil` e salva checkpoint nella cache esistente dopo ogni batch; il lease impedisce richieste duplicate e scade dopo il limite del runtime. La cache dell'indice resta valida per 30 giorni.
- I fallimenti temporanei sono ritentabili dopo backoff e non vengono convertiti in metadati null permanenti. Le giornate vengono pubblicate soltanto se risultano esattamente dieci partite con round ufficiale.
- Frontend: prossimo controllo persistito con timestamp, ripresa all'apertura e al ritorno in foreground. La navigazione delegata già presente in main è stata preservata.
- Service worker principale aggiornato a v65; TEST a v7. Test PWA allineati alla transizione v65 -> v66.
- L'audit SQL TEST ha trovato 120 chiavi `round-index` su 220, ma tutte le 120 avevano valore `null` (zero round canonici) e il contatore registrava 60 richieste dettaglio il 28/12/2026. La correzione deve sovrascrivere questi `null` usando il `round` top-level della lista, senza azzerare cache o budget.
- Il runtime Edge Free supporta background tasks fino a 150 secondi per invocazione: il worker fallback è dimensionato con due batch da 50 e checkpoint persistente; la lista ufficiale dovrebbe risolvere direttamente le righe che includono già il round.
- Nessun deploy TEST o produzione eseguito da questo branch; nessuna migration, nuova estensione o secret; nessuna modifica a dati storici, Albo d'Oro o Supercoppa.
- Stato: implementazione e test aggiunti, integrazione e deploy TEST subordinati a CI completamente verde. La chiusura Big Balls richiede successivamente verifica autenticata 10/10 in TEST.


## Diagnostica list-contract Big Balls — 28 dicembre 2026, 14:45 CET

- La v14 TEST ha avviato il worker detail; dai log v14 il worker ha eseguito 100 richieste in due batch ma ha completato 0 associazioni `round`. Il checkpoint risultava 120 valori null, 0 round canonici, 100 retry entries e nessun lease attivo.
- La documentazione Serie A mostra il campo canonico `round` sul record `GET /v1/matches?sport=football&league=seriea`. La documentazione generale dettaglio descrive il match singolo ma non stabilisce che il campo `round` sia disponibile in ogni risposta detail. Non è quindi corretto presumere che il dettaglio possa ricostruire il turno.
- La documentazione Big Balls specifica che ogni key REST è pinned a una versione e che `Bbs-Version` può fissare la versione della risposta. Il nuovo codice chiede esplicitamente `2026-11-09` e logga il valore effettivo restituito.
- Il branch `fix/bigballs-list-contract-diagnostics` aggiunge diagnostica minimizzata per ogni pagina lista: numero pagina, righe, round presenti, round stringa, altri tipi, versione API e meta.source/meta.cached. Non registra chiavi, ID partita, nomi squadre o payload.
- Se la lista non contiene turni validi per tutte le partite richieste, l'Edge Function aggiorna soltanto le associazioni canoniche disponibili e risponde con `round_list_metadata_missing`; il worker detail non viene avviato. L'interfaccia spiega che le richieste di dettaglio sono sospese per proteggere la quota.
- Test Deno aggiunto per l'header di versione e le metriche minimizzate. Test Node aggiornati per garantire che la funzione non consumi quota detail alla cieca quando manca il campo round della lista.
- Nessuna chiamata Big Balls reale, nessuna modifica a cache/contatori, nessun DB write, migration, secret o deploy effettuato da questo branch.
- Stato: implementazione e test in PR; deploy esclusivamente TEST solo dopo CI verde. La verifica live dipende dalla successiva richiesta autenticata dall'app TEST, che mostrerà i conteggi della lista nei log.


## Checkpoint post-rilascio v15 — 28 dicembre 2026, 14:10 UTC

Questo checkpoint è lo stato corrente; le note precedenti (v14, worker detail, roadmap iniziale) sono conservate come storico delle decisioni e non vanno interpretate come configurazione attuale.

### GitHub e pubblicazione
- `main`: `aa16ed12b7f6af41a367fb3628e7f751d300f748`.
- PR #145: integrata con squash. PR #144 e PR #143 chiuse come superate.
- CI PR #145 #779: success.
- CI post-merge #780: success.
- GitHub Pages #185: success.
- Nessuna modifica grafica o di layout in PR #145.

### Supabase deploy
- TEST `football-data`: **v15 ACTIVE**; file distribuiti `index.ts`, `bigballs.ts`, `logic.ts`, `test_helpers.ts` verificati identici a main.
- TEST `derby-auth`: v79 ACTIVE, invariata.
- Produzione `football-data`: v10 ACTIVE, invariata.
- Produzione `derby-auth`: v34 ACTIVE, invariata.
- Nessuna migration, tabella, extension, secret o scheduler creati.

### Comportamento v15
- Lista Big Balls fissata alla versione risposta documentata tramite `Bbs-Version: 2026-11-09`.
- Per ogni pagina logga esclusivamente conteggi del contratto lista: numero righe, round presenti, round stringa, round di altro tipo, versione risposta e metadati safe `meta.source/meta.cached`.
- Non logga API key, authorization, ID partita, nomi squadre o payload.
- Se la lista non restituisce round canonici sufficienti, risponde con `round_list_metadata_missing`; il worker detail è disattivato nel percorso Edge e non consuma altre richieste provider alla cieca.
- La UI interrompe il vecchio retry automatico e comunica che il turno ufficiale non è arrivato dalla lista.

### Verifica live dopo v15: non ancora esercitata
- Deploy v15 confermato alle `2026-12-28T14:05:10Z`.
- Nella finestra log esaminata dopo il deploy non risultano invocazioni di `football-data` v15. L'ultima richiesta osservata è ancora v14 alle `2026-12-28T13:38:28Z` e `13:38:34Z`, entrambe HTTP 503 durante il worker detail.
- La cache TEST è stata riletta in sola lettura dopo il deploy e resta: 120 ID, 120 null, 0 round canonici, 100 retry entries; `detail_calls_today=160`.
- `football_api_usage` resta a 2 refresh logici nel giorno 28/12/2026.
- Nessuna richiesta Big Balls aggiuntiva, cache reset o quota reset effettuata durante il rilascio v15.
- La diagnostica v15 sarà prodotta dalla prossima normale richiesta autenticata dell'app TEST. Non si simula né si aggira la sessione Derby.

### Stato dei cantieri funzionali
| Cantiere | Stato |
|---|---|
| Big Balls code/CI/deploy TEST | Completato fino a v15; in attesa di prova live autenticata |
| Calendario Serie A 10/10 | Non verificato; nessun round canonico nel checkpoint osservato |
| Auth e sessione | Test automatici verdi; login E2E live non verificato |
| Sincronizzazione dati | Test automatici verdi; due sessioni simultanee non verificate live |
| Schedina | Test automatici responsive superati; prova fisica iOS/Android non eseguita |
| Supercoppa | Regole e smoke browser verdi; dati storici non modificati |
| Albo d'Oro e storico | Test integrità verdi; verifica live in sola lettura residua |
| PWA | CI e Pages verdi; prova installazione/offline su dispositivi fisici residua |
| Recovery | Export/read-only e runbook; restore reale non eseguito perché manca un dataset sintetico dedicato |

### Vincoli preservati
- Produzione non modificata.
- Risultati storici, Albo d'Oro e Supercoppa non modificati.
- Nessuna spesa, estensione o servizio aggiuntivo.
- Nessun secret letto o stampato.
- Nessun dato di cache o quota azzerato.

### Criterio di chiusura residuo
Per certificare Big Balls occorre osservare nei log una richiesta v15 autenticata, verificare i conteggi list-contract e ottenere una giornata ufficiale completa di 10/10 partite. Finché questa evidenza non esiste, il cantiere resta "rilasciato in TEST, verifica live pendente", non "completato".


## Decisione onboarding — 28 dicembre 2026

- Approvata la variante leggera: onboarding permanente e sempre consultabile, senza memorizzare l'identità dell'utente, senza cookie/localStorage e senza introdurre una logica di riconoscimento del primo accesso.
- Flusso di prodotto mantenuto: onboarding → schermata celebrativa → Derby di Casa.
- L'onboarding deve essere raggiungibile anche successivamente tramite una voce esplicita “Come si gioca”.
- Non introdurre nuove tabelle, colonne, RPC o modifiche Supabase per questa funzione.
- Non ricostruire né sostituire schermate UIX già curate dal reparto grafico. Integrare solo il collegamento funzionale e i controlli di navigazione (avanti, indietro, salta/chiudi) se il reparto grafico ha già consegnato i componenti.
- Se il markup/componente grafico non è disponibile o l'integrazione richiede modifiche strutturali al layout, rinviare l'onboarding a un rilascio successivo senza bloccare i collaudi e la pubblicazione degli altri cantieri.
- Test richiesti: accesso all'onboarding da “Come si gioca”, navigazione avanti/indietro, chiusura/skip, ritorno al Derby e nessun impatto su sessione, risultati, dati storici, Albo d'Oro o Supercoppa.


## Checkpoint post-merge v16 — 28 dicembre 2026, 21:xx UTC

### GitHub / Big Balls
- PR #151 integrata con squash dopo CI verde.
- Commit main risultante: 31f9a04cbfe920111e774090a5f770083a500365.
- Head verificato prima del merge: 43e731eb21f584c8bb6e3fd1c1ad1326f2e147d4.
- Workflow frontend-and-rules: success; check Supabase Preview skipped perché il preview branching non è abilitato. PR mergeable/clean.
- La modifica introduce lookup dei dettagli Big Balls limitato a 10 ID per ciclo e concorrenza 2, retry/backoff per ID, persistenza progressiva dell'indice round e diagnostica aggregata HTTP/failure class.
- TEST Supabase football-data deployata come v16 ACTIVE, con i file da main: index.ts, bigballs.ts, logic.ts, test_helpers.ts.
- TEST derby-auth resta v79. Produzione non modificata.
- Dopo il deploy, la lista Edge Functions conferma v16 ACTIVE. Nessuna invocazione post-deploy è ancora comparsa nella finestra log consultata: il collaudo funzionale richiede la normale richiesta autenticata dall'app TEST.
- Nessuna migration, modifica schema, cache reset, quota reset, secret o dato storico modificato.

### Gate Big Balls ancora aperto
- Il merge e il deploy sono riusciti, ma non certificano la disponibilità dei turni Big Balls.
- Criterio di chiusura: richiesta autenticata su TEST, log della versione v16, recupero indice round e giornata ufficiale completa 10/10.
- Non dichiarare il calendario risolto prima dell'evidenza live. Nessun deploy produzione.

### Audit UIX ricevuti — nessuna modifica visuale effettuata
- Audit globale: microtesti .sc-choice (≤390px), label navigazione (≤360px), descrizioni Regole e micro-etichette Supercoppa richiedono preview reale; non confondere questi testi con i controlli editabili che devono essere ≥16px.
- Audit navigazione/Regolamento: mantenere sei voci e target touch ≥44px; provare 320/360/390/430px, zoom 200%, tastiera e VoiceOver. Non cambiare destinazioni, punteggi o logica.
- Audit Classifica: preview necessaria per leggibilità tile, CTA Schedina primaria, barra comparativa, affordance Albo d'Oro e spaziature. Nessun dato/calcolo/destinazione da modificare.
- Audit Supercoppa: preservare artwork, stemma, fuochi e chiusura a due passaggi; verificare fallback locale stemma, schermi bassi/landscape, contrasto, reduced motion e accessibilità.
- Audit PWA: icona 512 esistente ma non referenziata; non aggiungerla finché il marchio non è confermato. Verificare precache/versione service worker e differenze root/test. Non sincronizzare file automaticamente.
- Differenze root/test osservate per index.html confermano che i due ambienti non sono identici; classificare le differenze prima di replicare modifiche. style.css e SVG celebrativo risultano identici secondo audit.
- Tutte le modifiche UI restano al reparto grafico; sviluppo deve fornire preview e test responsive senza cambiare identità, microcopy approvato o logiche.

### Supabase health
- TEST progetto ACTIVE_HEALTHY; Edge Function v16 ACTIVE.
- Issues Supabase warning/critical: nessun finding; security, performance e health checks completi.
- Nessuna richiesta post-deploy osservata nel log consultato, quindi non è stato eseguito alcun test live Big Balls né consumata quota provider in questa verifica.


## Audit UIX aggiuntivi — 28 dicembre 2026, sera

### Onboarding: checklist di collaudo
- I quattro step e i testi approvati sono: Benvenuto, Pronostici, Classifica, Lega. Indicatori 01/04, Avanti, Indietro, Salta e CTA finale; visual di supporto non sostitutivi dei testi.
- Collaudo richiesto su 320/360/390/430px, landscape/schermi bassi, zoom 200%, tastiera, VoiceOver e reduced motion.
- Il documento definisce un comportamento first-run: profilo non completato → onboarding; profilo completato → non riproporre; Come si gioca → riapertura volontaria senza alterare lo stato.
- **Dipendenza bloccante:** completamento associato al profilo autenticato. Prima di implementare va verificata l'esistenza di un campo/metadato adatto. Se assente, stop e decisione tecnica; niente localStorage/cookie come unica fonte di verità e nessuna modifica autonoma a DB, Auth, sessioni o policy.
- La checklist dichiara esplicitamente che l'onboarding non è attestato come implementato; serve build e preview completa.
- Questo requisito first-run è più specifico della precedente decisione di onboarding sempre consultabile e senza riconoscimento del primo accesso. Non introdurre persistenza finché non viene chiarita/approvata la scelta di prodotto e il meccanismo sicuro.

### Flusso ingresso e celebrazione
- Login conserva CTA «Entra nel Derby» come azione di autenticazione; la CTA omonima della celebrazione resta il passaggio alla Home, distinta per contesto/gerarchia.
- Flusso target: nuovo profilo non completato → onboarding → eventuale celebrazione pendente → Home; profilo completato → eventuale celebrazione pendente → Home; senza celebrazione, non forzarla a ogni login.
- Non mostrare onboarding e celebrazione contemporaneamente; non perdere celebrazioni pendenti durante skip/completamento; non ripetere una celebrazione già chiusa salvo nuovo evento.
- La microcopy «Albo dei vincitori» è candidata a «Albo d'Oro» solo previa conferma editoriale. Eliminare la frase ridondante «Una celebrazione firmata Il Derby di Casa» nella versione alleggerita, mantenendo il messaggio principale e la CTA.
- Richiedere preview per nuovo utente, utente di ritorno e profilo con celebrazione pendente. Nessuna modifica al flusso finché il requisito di persistenza non è risolto.

### Icone PWA
- Audit visivo: icon.svg, icon-192.png e apple-touch-icon condividono il simbolo minimale casa/pallone; icon-512.png è invece uno stemma araldico distinto.
- icon-512.png non è referenziata dal manifest e non è nel precache. Non aggiungerla e non modificare manifest/service worker finché il titolare non approva un marchio unico.
- Dopo approvazione, generare SVG, 192, 512 e Apple Touch dalla stessa matrice e verificare safe area, leggibilità 48–64px, maschera adaptive, contrasto, manifest, precache e test PWA.

### Verifiche repository / CI
- I workflow sul commit documentale 4ac3b44f6067e3100851e6cf6a8c4d3b5d41bc19 sono terminati entrambi con success: Controlli di integrazione e GitHub Pages.
- main index.html e test/index.html hanno contenuti e SHA differenti; non sincronizzare automaticamente. Classificare le differenze prima di trasferire modifiche.
- Nessun asset grafico, manifest, service worker, schema DB o codice onboarding modificato da questi audit.
