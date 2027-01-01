# Il Derby di Casa

## Checkpoint di accettazione — 1 gennaio 2027

- **Main verificata:** `5dcd8424f6f36202b3270016afeb06511fc29814` ([CI #1089](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/actions/runs/53160972596), 227/227). Include bonifica CSS #221. Sorgente web v81 / TEST v20; non è una verifica delle cache dei dispositivi.
- **Candidata P0:** [#216](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/pull/216), checkpoint head `7ff4a87284939cad61965cb0f470e43c485c27ff`, merge collaudato `30f7b429dc81435041c6aa7c94ee03027029875b` ([CI #1087](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/actions/runs/53160641790), 256/256). Web v82 / TEST v21, offline e aggiornamento cache PASS. Backup artifact 18410251412 (scadenza 15/01/2027). Il presente checkpoint richiede nuova CI sulla combinazione con la main aggiornata.
- **Backend:** ultima lettura TEST derby-auth v82 (guard precedente, identico alla main, non candidata), football-data v23; produzione derby-auth v34/football-data v10 ACTIVE. TEST: una stanza, nessuna fixture attiva e nessuno snapshot undo; non equivale a stanza vuota o a persistenza verificata.
- **Gate P0:** [#197](https://github.com/valerioserpe-svg/Il-Derby-di-Casa/issues/197). Diagnostica live opt-in saltata; mancano sessione autenticata, percorso isolato e revisione indipendente. Non sovrascrivere la stanza esistente né usare SQL come prova end-to-end.
- **Big Balls:** #196/#208 sospesi; percorso manuale prioritario. Nessun probe, cambio provider o deploy sperimentale.
- **Bonifica:** asset storici esclusi dalla cache ma conservati per compatibilità; backup, migrazioni e dati preservati.
- **Decisione:** NO-GO per il deploy produzione della candidata fino al superamento dei gate; congelate nuove funzionalità e restyling.
- **Revisione Direzione:** casi compatibilità legacy riprodotti su 086d31e e b651022; aggiornamento mirato nella candidata: 7 regressioni RED → GREEN, due casi anti-manomissione mantenuti. La CI completa deve essere rieseguita sul nuovo head; TEST autenticato non eseguito.

### Protocollo di accettazione residuo

Su ambiente TEST isolato, con candidato esatto e accesso condiviso configurato senza esporre credenziali:
1. Registrare SHA, versioni frontend/Edge, identificativo dell'artefatto e snapshot di ripristino; verificare isolamento da produzione e dalla stanza esistente.
2. Inserire risultato ufficiale 0–0 su fixture sintetica; salvare, ricaricare e verificare da nuova sessione. Correggere il risultato; verificare punteggi e Classifica.
3. Su due sessioni, provare scritture concorrenti e revisione obsoleta: HTTP 409, bozza conservata, nessuna perdita di aggiornamenti. Provare lock post-kickoff e partita terminata: HTTP 423 su pronostico, risultato ufficiale consentito. Client legacy: revisione facoltativa durante transizione; non dichiarare protezione universale.
4. Verificare i cinque badge (En Plein, Re dei Marcatori, Volante d'Oro, Rimontone, Derby King), casi positivi/negativi, destinatari, assenza duplicati, ricalcolo dopo correzione e nuova sessione; chiusura e annullamento giornata secondo regole correnti.
5. Registrare esiti e richieste senza token, dati personali o segreti; audit indipendente. Solo con tutti i gate PASS, nuova CI sul commit finale, backup e piano rollback, autorizzare merge/deploy. In caso contrario mantenere baseline stabile e #197 aperta.

Riferimenti correnti: [TEST](test/README.md), [ambiente TEST](test/ENVIRONMENT.md), [contratto Big Balls](supabase/functions/football-data/README.md), [brand B/D](docs/brand/BRAND_B_D_2026-12-31.md), [registro manutenzione](docs/MAINTENANCE_2026-12-31.md). Le sezioni sotto sono riferimenti tecnici e storico, non stati live correnti.

## Roadmap UIX Schedina — checkpoint storico del 31 dicembre

- Direttiva originaria conservata: [archivio UIX #202](docs/archive/SCHEDINA_UIX_DIRECTIVE_2026-12-31.md); la presentazione è stata superata dalla #209.
- PR #201 integrata in `main` tramite merge commit `dfcd6f9c23d4c22322168f28607851522fff69c7`.
- CI post-merge run `52949332533`: `success`; diagnostica live opt-in login/Big Balls: `skipped`.
- Service Worker: v77/v17 pubblicati con #210; la manutenzione propone v78/v18. Incrementare la cache quando cambiano gli asset pubblicati.
- Schedina: stepper, validazione non-negativa, lock al kickoff lato client e protezione server parziale, separazione dei campi pronostico/risultato e sincronizzazione Cloud sono già implementati in `app.js`, `rules.js` e `sync.js`.
- La sincronizzazione ordinaria usa un archivio condiviso `derby_state`. Le sessioni personali non sono proprietarie di singole righe pronostico: la direttiva che richiede ownership individuale non è quindi certificata dall'architettura attuale. Non introdurre migrazioni DB/RLS/Auth senza decisione e approvazione del Product Owner.
- Il test PR #201 copre la preservazione di risultato manuale parziale con Cloud/Edge simulati; non equivale a round-trip autenticato Supabase TEST.
- Big Balls è una priorità di progetto per i risultati automatici, separata dal percorso manuale. Produzione `football-data` v10 e TEST v23 restano disallineate: nessun deploy automatico senza i gate dedicati.

## Mappa tecnica per Grafica/UIX

| Esigenza | Implementazione esistente | Vincolo d'integrazione |
|---|---|---|
| Card partita | `renderDay()` in `app.js` | Riutilizzare `#matches-list`, `.match` e ID `m-${id}` |
| Stepper gol | `buildGoalStepper()` in `app.js` | Conservare `data-goal-step-for`, `data-goal-step`, `data-field` |
| Validazione e lock | `editMatch()`, `applyLocks()`, `DerbyRules.locked()` | Non duplicare regole; mai valori negativi o input malformati |
| Stato punti | `updateDay()` | Non modificare calcolo punti né adapter legacy |
| Salvataggio | `client.edit()`, `client.sync('save')` in `sync.js` | Successo solo dopo risposta positiva effettiva del server |
| Conflitti/retry | `DerbySync.Client` | Mantenere merge, versione, epoch e gestione conflitti |
| Risultato ufficiale | `rh`, `ra`, `rScorers`, `rOwnGoals` | Non sovrascrivere pronostici e dati manuali |

### Stati UI richiesti
- `idle`: nessuna modifica in corso.
- `saving`: richiesta realmente in corso.
- `saved`: risposta server positiva e assenza di modifiche locali ancora in attesa; lo stato attuale è globale, non una conferma per singola card.
- `error`: timeout, offline, errore HTTP o conflitto.
- `locked`: modifica vietata dalla regola esistente.

Gli stati proposti devono derivare dalla callback globale `client.events.status(mode, message)`, dallo stato dirty e dall'esito reale di `client.sync()`, non da timer cosmetici. L'implementazione per singola card richiede un contratto aggiuntivo; non dichiararla già disponibile. La UI può cambiare stile e microcopy senza alterare query, policy o punteggi.

### Gate di accettazione entro il 2 gennaio
1. Stepper: incremento/decremento ripetuto, mai valori negativi, touch target almeno 44×44 CSS px.
2. Persistenza: save, refresh, nuova sessione; verificare valori identici su ambiente TEST autenticato.
3. Rete: offline, timeout, 4xx/5xx; nessun falso “Salvato”, retry sicuro.
4. Concorrenza: doppio tap, richieste ravvicinate e due tab; nessuna regressione inattesa.
5. Ownership: verificare accesso consentito/negato secondo il modello approvato. Con il modello stanza condivisa attuale non dichiarare ownership individuale.
6. Lock: rifiuto server-side dopo kickoff, anche per partite terminate; verificare il caso orario non valido. L'audit del sorgente ha rilevato che il controllo save salta questi due casi: gate ancora aperto.
7. Separazione: salvare pronostico e aggiornare risultato senza sovrascritture incrociate.
8. Accessibilità: label, focus tastiera, disabled semantico, annunci, contrasto, zoom 200%, viewport 320/360/375/390/430 px e input numerici almeno 16 px su Safari iOS.
9. Regressione su build candidata e prove su dispositivi reali.

## Evidenze e integrazioni precedenti del 31 dicembre

- PR #206: correzione tracciabilità SHA integrata in main (`8d7dd28d4b2e256cb534954a6f611c3c58b84c46`), CI post-merge `52978032393` success.
- PR #204: regressione touch target RED (`52975295230`, 34×42 px a 320 px) e GREEN con CSS #207 (`52977988588`). CI candidata finale `52980072439`: 202/202 test; verifica SHA del merge candidato `1486ba33f26a63285a2b2c49d20826c49f5afd8c` superata. Merge autorizzato `d2a1e158da53efa0b1b096191c9ddfdbac1e21d7`; CI post-merge `52981590107` success. Diagnostica live opt-in saltata; deploy Pages e dispositivi reali da verificare.
- PR #205 e #207 chiuse senza merge per consolidamento nella #204: blob app.js identico alla #205; CSS root/TEST identici alla #207; test dimensioni su pulsanti visibili in cinque viewport. I rami sono conservati. Restano aperti zoom 200%, iPhone, persistenza, conflitti, lock server e badge E2E.
- PR #208 resta sperimentale solo TEST, esclusa dal rilascio manuale; dieci accoppiamenti G17 verificati, gate di attivazione disabilitato.

## Pulizia documentale

Il checkpoint sottostante è storico e superato dal riepilogo verificato in apertura. Le sezioni successive che riportano API-Football, versioni v1/v3/v7, vecchi checkpoint PWA e stati Supabase di dicembre sono archivio storico. Non cancellarle: servono alla tracciabilità. Per lo stato corrente valgono esclusivamente i punti di questa sezione e gli audit successivi datati. Nessun segreto, dato storico o file di gara va rimosso come “obsoleto”.


---

## Fonte dati Serie A — Big Balls

- Il provider corrente dei calendari e dei risultati Serie A è **Big Balls Sports Data** tramite la Edge Function server-side `football-data`.
- La PWA non chiama direttamente API-Football; le richieste sono autenticate con la sessione Derby e gestite tramite cache e quota interna.
- Gli URL `media.api-sports.io` ancora presenti nell'interfaccia sono riferimenti a immagini degli stemmi e non indicano la fonte dei risultati sportivi.
- Le note seguenti relative a API-Football descrivono esclusivamente la migrazione storica e non sono istruzioni operative correnti.

## Checkpoint storico — 30 dicembre 2026 (superato dal riepilogo in apertura)

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`; branch di rilascio `main`.
- Frontend PWA: Service Worker produzione `v77` e ambiente TEST `v17` (versioni del sorgente di questa proposta brand B/D), con Tailwind CSS 3.4.17 compilato localmente. Incrementare la cache a ogni modifica degli asset pubblicati.
- Fonte dati Serie A: Big Balls Sports Data tramite Edge Function server-side `football-data`. Il browser non deve chiamare direttamente il provider.
- Supabase produzione: progetto `jnxwcjzmfnqkscmlwebk`, stato `ACTIVE_HEALTHY`; Edge Function `derby-auth` v34 e `football-data` v10.
- Supabase test: progetto `zpzoneiujrmffibwefwv`, stato `ACTIVE_HEALTHY`; Edge Function `derby-auth` v79 e `football-data` v22 (read-back del sorgente distribuito verificato il 30 dicembre 2026).
- La presenza delle funzioni in stato `ACTIVE` conferma il deploy, ma non certifica da sola l'autenticazione Big Balls né una risposta live del provider. Il round-trip live e il login admin positivo restano da verificare con una sessione TEST valida.
- Le modifiche TEST per retry dell'indice giornata, pulizia al logout e protezione delle sessioni sono già integrate in `main` tramite PR #177 (commit `9cbb136`). La CI post-merge `52646112822` è completata con esito positivo. La PR #170 è stata chiusa senza merge perché ridondante: i quattro file del suo diff hanno contenuto e blob SHA identici a quelli di `main`. Restano da eseguire i collaudi UI TEST manuali con 429 mockato, cambio visibilità, risposta positiva/`round_metadata_missing` e logout/nuovo login.
- Le tabelle applicative e di cache verificate hanno RLS attivo. L'accesso previsto è server-side; non aggiungere policy pubbliche senza un audit del modello di autorizzazione.
- La RPC `claim_football_api_request(integer, integer)` non concede `EXECUTE` ad `anon` o `authenticated`; l'accesso è riservato a `service_role` e `postgres`.
- Sentry mantiene `sendDefaultPii: false`; la separazione degli eventi TEST è gestita dalla configurazione dedicata. Verificare gli eventi sul dominio distribuito prima di cambiare i filtri.
- Audit e cronologia operativa: consultare i documenti in `docs/` e verificare sempre la data del singolo report prima di usarlo come fotografia dello stato attuale.
- Non effettuare merge di PR storiche o duplicate senza confrontare il diff con la `main` corrente.

### Storico checkpoint (conservato)

- Il precedente checkpoint PWA v54 e Supabase `derby-auth` v31 / `football-data` v1 descriveva lo stato del 25 dicembre 2026 ed è superato dalle versioni correnti sopra riportate.
- PR #74: identità premium (favicon SVG e Apple Touch Icon 180×180), manifest e Service Worker v48; PR unita con CI, smoke test Chromium e GitHub Pages superati.
- Backup sorgenti del checkpoint precedente: artifact GitHub Actions `17817808466`, commit `6be4113fbe652828d071fb4a6fb4268f0b0c2b5f`.

## Codex e punteggi

- Il runtime modulare è già su `main`: `rules.js` viene caricato prima di `app.js` e l'app usa `DerbyRules.legacyCalcMatch`.
- L'adapter legacy preserva i punteggi storici. La regola più rigorosa `calcMatch` resta separata e non va attivata senza una decisione esplicita sul ricalcolo dello storico.
- Il branch `integration/unificazione-codex` è divergente da main (16 commit avanti e 15 indietro al 25/12). Non fare merge integrale: contiene versioni meno recenti di alcuni fix UI, del badge Cloud e dell'import risultati, e non include l'icona v48. Main contiene già i miglioramenti più recenti e i test di confine Codex.

## Archivio storico — migrazione dal provider API-Football (non operativo)

- UI Schedina, client autenticato `sync.js`, normalizzazione fixture e Edge Function server-side sono già presenti su `main`.
- Il sorgente `supabase/functions/football-data/index.ts` e `logic.ts` coincide byte per byte con la versione test v3 distribuita.
- Le migration API-Football/quota sono presenti sia in produzione sia in test; le versioni delle migration non sono identiche e vanno mantenute tracciate, senza applicare duplicati.
- `football-data` è ora distribuita anche in produzione (v1), con lo stesso SHA-256 del sorgente test v3 (`6305220c…b069b`). La presenza `ACTIVE` conferma il deploy, non ancora una chiamata live al provider.
- I log del progetto test nelle ultime 24 ore non mostrano invocazioni Edge Function: i test CI coprono UI, sessione, normalizzazione, quota e tipi, ma non costituiscono un test live del provider.
- Verificare che `API_FOOTBALL_KEY` e `DERBY_SESSION_SECRET` siano configurati nel progetto produzione e che il secondo coincida con quello usato da `derby-auth`. I valori non vanno mai condivisi né inseriti nel repository.
- La produzione ha ancora cache e contatore quota a zero subito dopo il deploy: non è stata ancora eseguita una richiesta autenticata live. Il test CI verifica normalizzazione, sessione, quota e tipi, ma non sostituisce la prova del provider.
- Collaudo live residuo: richiesta autenticata su una giornata con partite concluse; mapping squadre/data; stati FT/AET/PEN; cache 10 minuti; cooldown globale; limite 80 richieste/giorno; fallback stale; protezione dei risultati inseriti manualmente.

## Storico deploy API-Football — 25 dicembre 2026

- Distribuita in produzione la Edge Function `football-data` v1 usando esclusivamente i sorgenti versionati su `main` (`index.ts`, `logic.ts`, `test_helpers.ts`).
- Supabase conferma `status: ACTIVE` e SHA-256 `6305220c7bf4e7b4dc7d8d4eccc6eb21ba31059e3ca69ed6dd9ad1629b1b069b`, uguale alla funzione v3 nell'ambiente test.
- `verify_jwt=false` è intenzionale: la funzione valida il token di sessione Derby tramite HMAC prima di eseguire query o chiamate al provider.
- Non è stato eseguito alcun test live autenticato dal browser in questa sessione; la verifica finale dipende dalla presenza dei due secrets di produzione e da una sessione valida.
- Il database produzione mantiene `derby_state` con 1 record; cache e usage API-Football sono a 0 subito dopo il deploy. Nessun dato di gara o punteggio è stato aggiornato.

## Audit Supabase

- Entrambi i progetti sono `ACTIVE_HEALTHY`.
- Le tabelle `derby_state`, `football_api_cache` e `football_api_usage` hanno RLS attivo senza policy: coerente con accesso esclusivamente server-side via service role; non aggiungere policy pubbliche.
- È segnalato un indice non usato su `football_api_cache.expires_at`; non rimuoverlo prima di avere misure reali dopo l'attivazione.
- Nessuna modifica ai dati storici o ai punteggi è stata effettuata dal rilascio dell'icona.

## Checkpoint storico (superato dalla migrazione a Big Balls)

1. Verifica storica dei secrets richiesti dalla precedente integrazione API-Football; non è un'istruzione operativa corrente.
2. Collaudo storico della precedente integrazione API-Football.
3. Collaudo PWA storico, da considerare separato dalle verifiche correnti.
4. La migrazione a Big Balls ha sostituito il provider precedente.

---

## Rilascio storico — PR #71 e #70

- PR #70: Classifica generale cliccabile per aprire direttamente Albo d'Oro.
- Navigazione riutilizzata: nessuna duplicazione dei dati o delle logiche di punteggio.
- Test browser aggiunto per verificare la navigazione e l'invarianza dei punti/giornate.
- PR #71: validazione robusta delle risposte API-Football e test Deno aggiuntivi.
- CI e GitHub Pages verdi sul commit `e549d9afedaec4b288d1890fc295174aa33096c4`.
- Backup Actions ZIP PR #70: artifact `17788764911` (retention fino al 7 gennaio 2027).


## Audit grafico — 24 dicembre 2026

- Consolidate le regole del popup Sync Supabase, precedentemente definite in più blocchi CSS sovrapposti, in un solo set canonico.
- Aggiunti vincoli per viewport bassi, safe-area iOS e scroll interno del pannello.
- Aumentato lo spazio inferiore del contenuto mobile per la barra di navigazione fissa.
- Aggiunti test regressione CSS e controllo browser desktop per overflow orizzontale.
- Cache PWA v47; nessuna modifica a dati o logica applicativa.


## Storico verifica API-Football — 25 dicembre 2026

- In produzione Supabase, stanza `derby-casa-2627`: giornata attiva 17; `md16` contiene 0 partite.
- Tabelle `football_api_cache` e `football_api_usage` risultano entrambe a 0 righe; nessuna richiesta API-Football registrata.
- La Edge Function `football-data` è ACTIVE v4; nei log produzione non risultano invocazioni a `/functions/v1/football-data` dopo il deploy. Quindi non è ancora possibile attribuire il vuoto a un errore del provider: il browser non ha prodotto una richiesta osservabile.
- Il codice frontend avvia il refresh entrando in Schedina/Serie A, ma una sincronizzazione Cloud concorrente poteva far saltare il primo tentativo e rinviare la nuova prova al timer da 10 minuti. Aggiunto retry breve con stato visibile e cleanup al logout.
- Audit Supabase: RLS attivo sulle tre tabelle API/state senza policy (accesso server-side previsto); un indice non usato, non rimosso.
- Secrets server richiesti dalla Edge Function: `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, URL e service role. I valori non sono leggibili tramite gli strumenti collegati; va verificata la sola presenza in Supabase Dashboard > Edge Functions > Secrets, senza condividerli.


---

## Storico stato produzione API-Football — 25 dicembre 2026 (superato)

### Stato verificato
- Il commit `4399d8093837085d0ef8caa68c48c1f3247e08e7` è su `main`.
- GitHub Actions: controlli di integrazione completati con esito `success`; test browser, sintassi JavaScript, test automatici, test Deno, type-check e creazione backup ZIP completati.
- GitHub Pages: build e deploy completati con esito `success`.
- Supabase produzione: `derby-auth` ACTIVE v31 e `football-data` ACTIVE v7.
- Stato `derby-casa-2627`: giornata attiva 17; `md16` contiene 10 incontri. Non modificare o reinserire questi dati senza necessità.
- Supabase Issues: nessun finding; controlli security, performance e health completi.
- Backup ZIP Actions per il commit di produzione: artifact `17862702167`, SHA-256 `f7afe0569c873abad3a58912faa663de2ad22d48dc99b0883c22fd08d9035bd6`, retention fino al 8 gennaio 2027.

### Blocco API-Football identificato
- I log di produzione mostrano richieste `football-data` con HTTP 403 e risposta classificata dal codice come `provider_plan_restricted`; l'autenticazione Derby risponde HTTP 200.
- La richiesta è per la stagione Serie A 2026 (stagione 2026/27). Il piano Free API-Football limita l'accesso alle stagioni disponibili e non include la stagione 2026. La documentazione commerciale del provider specifica che i piani Free sono limitati per stagioni; consultare il dashboard dell'account per la copertura effettiva.
- Il frontend dispone già del fallback per il calendario ufficiale della 17ª giornata e sospende i tentativi automatici quando il provider segnala la restrizione. Il fallback non può fornire risultati live o aggiornamenti automatici.
- Non è un errore da risolvere aumentando i retry o cambiando il formato della richiesta: serve un piano/API key che abbia accesso alla stagione 2026/27, oppure una decisione esplicita di usare un provider alternativo.

### Prossimi passi
1. Conservare il fallback e i dati già sincronizzati; nessun redesign grafico in questa fase.
2. Non riattivare API-Football per la stagione 2026/27: il provider operativo è Big Balls.
3. Eseguire una singola richiesta autenticata per `Regular Season - 17`; verificare risposta, cache, quota e log.
4. Verificare che gli stati e i risultati aggiornati dal provider si riflettano nella Serie A e nella Schedina su entrambi gli iPhone.
5. Collaudare il calcolo punteggi e la chiusura giornata prima della distribuzione.

**Nota:** non acquistare né modificare un abbonamento dal progetto senza autorizzazione esplicita dell'utente.
