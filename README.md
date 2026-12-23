# Il Derby di Casa

## Branch di integrazione Codex

Il lavoro di unificazione e consolidamento si svolge esclusivamente sul branch `integration/unificazione-codex`.

- `main` resta la versione di riferimento e non deve ricevere commit diretti da questa attività.
- Nessun deploy Supabase da questo branch.
- Nessuna modifica al database o ai dati di produzione durante lo sviluppo.
- Le modifiche vengono proposte tramite Pull Request e promosse solo dopo test automatici, verifica funzionale e collaudo sui dispositivi.

## Checklist obbligatoria prima di ogni merge su `main`

1. **Cache PWA (solo se cambia il frontend).** Se la modifica interessa `index.html`, CSS, JavaScript frontend, manifest, icone o altri asset serviti dalla PWA, incrementare `cacheName` in `service-worker.js`. Non incrementare la cache per modifiche esclusivamente documentali o backend che non cambiano gli asset frontend.
2. **Controlli automatici.** Eseguire:
   ```bash
   find . -type f \( -name '*.js' -o -name '*.cjs' \) -not -path './.git/*' -print0 | xargs -0 -r -n1 node --check
   node --test --test-isolation=none tests/*.test.cjs
   node tests/browser.cjs # dopo aver installato Playwright e Chromium
   deno check --no-lock supabase/functions/derby-auth/index.ts
   ```
   La Pull Request non va unita se uno dei controlli fallisce.
3. **Collaudo sui due iPhone.** Dopo il deploy della sola versione frontend approvata, verificare aggiornamento PWA, accesso, schermate e funzioni interessate. Per modifiche alla sincronizzazione, verificare lo scambio di modifiche in entrambe le direzioni. Non cancellare dati locali o intervenire su Supabase per risolvere problemi di cache senza averne individuato la causa.

## Unificazione Codex — checkpoint 23 dicembre 2026

- `rules.js` è ora caricato dal frontend corrente come modulo condiviso.
- Il calcolo punteggi usato dal runtime inline passa attraverso `DerbyRules.legacyCalcMatch`, un adapter che conserva deliberatamente il comportamento storico dei marcatori (incluso il matching parziale) per non cambiare i punti esistenti durante la migrazione.
- `DerbyRules.calcMatch` resta la regola Codex più rigorosa e distinta; il passaggio a questa regola richiede approvazione del criterio di marcatori e test di confronto con i risultati storici.
- Il service worker precarica `rules.js` e passa a cache v41, includendo lo stadio celebrativo.
- `app.js` e `sync.js` non sono ancora caricati: la loro UI richiede elementi assenti dal markup attuale. Non attivarli finché non viene completata la migrazione dei relativi pannelli/controlli.
- La configurazione `config.js` resta separata e non viene caricata dal runtime attuale.

## Stato effettivo del frontend e dei moduli Codex

**Il frontend attualmente servito da `index.html` usa ancora il suo script JavaScript incorporato.** `app.js`, `sync.js` e `rules.js` sono moduli Codex presenti nel repository, ma `index.html` non li carica ancora. Le funzionalità implementate in quei moduli non devono quindi essere considerate già disponibili nell'interfaccia pubblicata. In particolare, l'implementazione server-side del Pronostico Volante e delle correzioni amministrative richiede ancora l'allineamento del frontend e test end-to-end prima del rilascio.

La schermata Supercoppa attualmente presente nel frontend incorporato contiene quattro pronostici (esito 90', scarto 90', supplementari/rigori e vincitore), ciascuno da 2 punti. I test Codex coprono il calcolo dei punteggi e verificano la presenza dei componenti UI, ma non sostituiscono il collaudo reale su iPhone.

## Funzionalità presenti nei moduli Codex non ancora collegate all'interfaccia pubblicata

- Punteggio pronostici, bonus marcatori e gestione separata degli autogol.
- Pronostico Volante con due utilizzi per partecipante e giornata, +1 punto se il segno 1X2 finale è corretto.
- Registrazione server-side degli utilizzi e dei timestamp del Pronostico Volante.
- Correzioni amministrative con valore precedente, nuovo valore, motivazione e timestamp.
- Conservazione lato server dei registri Volante e correzioni durante i normali salvataggi.
- Gestione delle bozze locali e merge prudente delle modifiche indipendenti.
- Protezioni di sessione e controllo delle modifiche concorrenti.

## API-Football: backend integrato nel branch di sviluppo

- Edge Function `football-data` con verifica HMAC della sessione Derby.
- Chiave provider letta esclusivamente da `API_FOOTBALL_KEY`.
- Serie A league 135, stagione 2026, fuso Europe/Rome.
- Cache Postgres condivisa di 10 minuti; cooldown globale 10 minuti e tetto 80 richieste UTC/giorno.
- Importazione frontend limitata ai risultati conclusi; i pronostici non sono modificati.
- Backend ancora da distribuire e collaudare sul progetto Supabase di test. Non c'è stato deploy in produzione.

## API-Football: requisiti per il rilascio


L'integrazione API-Football non è ancora presente come modulo completo nel codice di questo branch. Prima di abilitarla devono essere implementati e testati:

- intervallo minimo di 10 minuti tra aggiornamenti;
- tetto globale di 80 richieste al giorno;
- cache condivisa lato server, valida per tutti i dispositivi;
- chiave API conservata esclusivamente nei secrets server;
- gestione di errori, rate limit e indisponibilità senza interrompere l'app;
- test automatici per concorrenza, cache, reset giornaliero e limite globale.

I limiti devono essere applicati lato server e non soltanto dal browser. La cache condivisa richiede uno storage persistente condiviso e una scrittura atomica/serializzata: non è sufficiente usare localStorage o una cache per dispositivo.

## Sicurezza e rilascio Supabase

La Edge Function in questo branch è materiale di integrazione e non deve essere distribuita sulla funzione attiva prima di:
- revisione del contratto API e delle migrazioni SQL;
- verifica su un progetto/copia di test;
- test di accesso condiviso, ruoli, sessioni e concorrenza;
- approvazione esplicita del rilascio.

Non committare secrets, codici di accesso o chiavi private. Non usare il workflow GitHub per distribuire automaticamente la Edge Function sul progetto Supabase di produzione.

## Backup

Il backup di riferimento deve identificare branch, commit e SHA dei file. Viene mantenuto un manifest aggiornato nella cartella `backups/`. Per un ripristino, recuperare i file dalla revisione indicata nel manifest, non da `main`.
