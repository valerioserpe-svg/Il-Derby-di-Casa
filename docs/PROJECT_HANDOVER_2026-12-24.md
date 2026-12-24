# Il Derby di Casa — handover progetto
Aggiornato: 24 dicembre 2026

## Stato esatto al passaggio
- Repository: https://github.com/valerioserpe-svg/Il-Derby-di-Casa
- Branch di lavoro: `fix/cloud-status-and-bottom-nav`
- PR: https://github.com/valerioserpe-svg/Il-Derby-di-Casa/pull/59
- PR #59 ancora aperta, non mergiata.
- Head aggiornato al controllo: `2abe07b18e4704344cbe699d22e1e7e267bd47af` (branch in evoluzione).
- Nessuna modifica ai dati Supabase, alle credenziali o allo schema DB durante questa correzione.
- La pubblicazione non va considerata completata finché PR, CI e deployment non risultano verificati.

## Obiettivo della PR #59
Correggere due regressioni visibili su iPhone:
1. Indicatore Cloud giallo/ambiguo anche quando lo stato è sincronizzato.
2. Stato attivo della barra di navigazione inferiore non evidenziato.

## Modifiche già presenti nella branch
- `app.js`: indicatore Cloud con colori espliciti e stati distinti; `pending` mostrato come Bozza; messaggio accessibile/title coerente.
- `app.js`: selezione della tab tramite `aria-current="page"` e trattamento inline dello stato attivo, incluso colore e spessore dell'icona.
- `style.css`: selettori nav corretti per il fatto che `.derby-nav` è fuori da `#app-shell`.
- Service worker portato a cache `v44`.
- Test browser esteso alle sei schede.
- Aggiornati i test che contenevano ancora l'aspettativa obsoleta `v43` a `v44`.

## Evidenza CI raccolta e problema residuo
- Run `51540781987`: smoke test Chromium Supercoppa passato; controlli sintattici passati; suite Node fallita.
- Il log ha identificato 7 asserzioni di test rimaste ferme a `v43`, non un difetto runtime dell'app.
- Le sette asserzioni sono state aggiornate a `v44` nei file:
  - `tests/api-football-ui.test.cjs`
  - `tests/champion-welcome.test.cjs`
  - `tests/codex-runtime-boundary.test.cjs`
  - `tests/frontend-integrity.test.cjs`
  - `tests/historical-albo.test.cjs`
  - `tests/supercoppa-close-flow.test.cjs`
  - `tests/supercoppa-tricolour-ios.test.cjs`
- Run `51541942093`: Chromium, controlli sintattici e 61 test su 62 superati. L'unico errore era nel nuovo test `tests/frontend-integrity.test.cjs`: mancava la lettura di `style.css` e due asserzioni cercavano una forma inline precedente. Corretto aggiungendo la lettura CSS e allineando le asserzioni a `style.setProperty`.
- **Da fare subito:** verificare la nuova GitHub Actions run generata da questo fix. Non dichiarare CI verde finché tutte le fasi non sono concluse con successo.

## Procedura di ripresa — ordine obbligatorio
1. Leggere lo stato aggiornato della PR #59 e della branch; annotare l'head SHA corrente.
2. Leggere l'ultima GitHub Actions run associata alla branch/PR.
3. Se CI fallisce, leggere il log della prima fase fallita e correggere la causa reale (non indebolire le asserzioni funzionali).
4. Attendere CI verde: Chromium, sintassi, test Node, test Deno/Edge Function, API-Football e controlli sessione.
5. Con CI verde, fare merge della PR #59 in `main` usando expected head SHA.
6. Verificare che il commit sia in `main` e che il deployment Pages/hosting sia completato. Se il workflow non pubblica automaticamente, seguire il flusso di deploy configurato nel repository.
7. Verificare su entrambi gli iPhone:
   - Cloud verde e testo Cloud quando sincronizzato;
   - Bozza quando la sincronizzazione è in sospeso;
   - errore esplicito quando offline/errore, senza falso verde;
   - tutte e sei le tab con icona e testo attivi;
   - nessun errore JS in console;
   - refresh senza asset vecchi (cache v44).
8. Generare e pubblicare un nuovo ZIP backup dai sorgenti tracciati di `main`, dopo il merge. Non usare uno ZIP pre-merge come backup finale.
9. Verificare il file ZIP come artifact scaricabile e annotare run ID, commit SHA, nome e dimensione.

## Roadmap prodotto (dopo questa correzione)
### P0 — stabilità e rilascio
- Chiudere PR #59 dopo CI verde.
- Test manuali su due iPhone e controllo Cloud.
- Backup ZIP aggiornato e verificato.
- Controllare che cache/service worker non servano HTML/JS obsoleti.

### P1 — dati e sincronizzazione
- Audit del calcolo punti per giornata e totale; evitare doppio conteggio della G16.
- Test di sincronizzazione bidirezionale e conflitti; definire priorità server/client e risoluzione esplicita.
- Sessioni, scadenza, logout e protezione delle funzioni amministrative.
- Audit amministrativo del Pronostico Volante e tracciabilità delle rettifiche.

### P2 — API-Football
- La chiave deve restare esclusivamente nei Supabase Edge Function Secrets come `API_FOOTBALL_KEY`.
- Verificare la Edge Function `football-data`, autenticazione e autorizzazioni.
- Importare solo risultati finali ammessi (FT/AET/PEN), idempotenza e protezione contro duplicati.
- Mappare fixture/competizioni/stagioni e testare fusi orari, rinvii e partite senza risultato.
- Verificare aggiornamento dei punteggi solo dopo conferma del risultato e audit log.
- Non esporre mai la chiave nel frontend, HTML, repository o log.

### P3 — distribuzione
- Collaudo responsive/accessibilità su entrambi gli iPhone.
- Verifica privacy, sicurezza, backup/restore e procedure di rollback.
- Documentare dominio, hosting, monitoraggio, gestione incidenti e supporto.
- Solo dopo stabilità: preparare la distribuzione pubblica.

## Regole di sicurezza e continuità
- Non inserire mai segreti, API key, codici di accesso o dati personali nel documento o nel backup pubblico.
- Non modificare dati di produzione o schema Supabase senza migrazione controllata e backup.
- Non fare merge con test rossi.
- Distinguere sempre tra commit creato, PR mergiata, deployment completato e verifica sul dispositivo.
- Al prossimo avvio, ripartire dalla CI della PR #59: non ricominciare il lavoro né ricreare una PR duplicata.

## Contesto funzionale da preservare
- La sezione di navigazione si chiama **Tornei**.
- Pronostico Volante è presente e gradito; mantenere le regole esistenti.
- Albo d'Oro e giornata 16 devono rimanere consultabili e corretti.
- I punteggi devono riflettere i risultati dell'ultima giornata senza duplicazioni.
- La schermata celebrativa della Supercoppa Lazio e i relativi asset grafici non vanno regressi.
