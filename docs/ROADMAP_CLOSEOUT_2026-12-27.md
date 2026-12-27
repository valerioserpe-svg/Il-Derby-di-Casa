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
