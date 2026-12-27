# Stabilizzazione pre-distribuzione — Il Derby di Casa

## Obiettivo

Portare Il Derby di Casa da una PWA funzionante nel suo contesto attuale a un'applicazione affidabile, verificabile e manutenibile, pronta per una futura distribuzione controllata.

## Stato verificato al 23 dicembre 2026

- `main` è il riferimento pubblicato e non deve ricevere commit diretti.
- `integration/unificazione-codex` contiene i moduli Codex e la loro documentazione.
- `rules.js` è caricato dal frontend d'integrazione; `app.js` e `sync.js` non sono ancora collegati al runtime pubblicato.
- `app.js` si aspetta 22 ID DOM non presenti nell'HTML d'integrazione. Non è sicuro attivarlo con un semplice tag script.
- La PR #47 (main → integration/unificazione-codex) è in stato `dirty` e non è mergeable; index.html, service-worker.js e alcuni test sono modificati su entrambi i lati.
- Il workflow `.github/workflows/integration-checks.yml` esegue smoke test Playwright, controlli Node, test Deno e type-check della Edge Function.
- L'ultimo run osservato sul ramo d'integrazione (run 51318125293) è terminato con successo; è una baseline storica, non una verifica delle modifiche future.

## Decisione architetturale

Procedere per fasi e PR piccole. Prima riallineare il ramo d'integrazione agli aggiornamenti approvati su main, preservando i moduli Codex e le personalizzazioni Supercoppa. Poi collegare il runtime modulare solo dopo aver aggiunto e testato gli elementi UI richiesti. La migrazione non deve cambiare il criterio storico di calcolo dei punti: `legacyCalcMatch` resta l'adapter attivo finché una decisione esplicita e test di confronto non autorizzano il passaggio alle regole Codex rigorose.

## Fasi

1. **Riallineamento controllato:** risolvere la divergenza main/integration in un ramo dedicato, portare le schermate stadio/fuochi e la G16, mantenere `rules.js` nel precache e aggiornare la cache PWA.
2. **Runtime modulare:** aggiungere test di caratterizzazione, i pannelli/controlli DOM mancanti e collegare `sync.js` e `app.js` senza doppio binding o doppio salvataggio.
3. **Sincronizzazione affidabile:** testare merge di modifiche indipendenti, conflitti sullo stesso campo, bozze offline, recupero sessione, risposte 401/409/423 e protezione da sovrascrittura.
4. **Funzionalità Codex:** collegare Pronostico Volante (due utilizzi per partecipante/giornata, +1 punto sul segno 1X2 corretto) e correzioni amministrative con motivazione, valore precedente/nuovo e timestamp; conservare audit trail server-side.
5. **Sicurezza e collaudo:** verificare ruoli, token, scadenze, concorrenza, XSS, accessibilità, PWA e comportamento su iPhone. Preparare backup, rollback e checklist di rilascio.
6. **Integrazioni successive:** valutare API-Football solo dopo il completamento delle fasi precedenti, con cache condivisa server-side, intervallo minimo 10 minuti e tetto globale atomico di 80 richieste/giorno.

## Vincoli non negoziabili

- Nessun commit diretto su `main`; proporre modifiche tramite PR.
- Nessun deploy Supabase, migrazione SQL o modifica ai dati di produzione durante lo sviluppo.
- Nessun segreto o codice di accesso nel repository.
- Non cancellare dati locali o cloud per risolvere problemi di cache.
- Non attivare API-Football prima della stabilità del runtime e della sincronizzazione.
- Incrementare la versione della cache PWA solo quando cambiano asset frontend e mantenere tutti gli asset necessari al ramo d'integrazione nel precache.
- Nessun cambio ai punteggi storici senza approvazione esplicita e test di equivalenza.
- Ogni fase termina con test automatici, smoke browser e revisione del diff; i test su iPhone richiedono riscontro umano sui dispositivi.

## Criteri di completamento

- Il runtime usa un solo percorso di inizializzazione e un solo proprietario per la sincronizzazione.
- I dati sopravvivono a refresh, offline/online, conflitti e sessioni scadute senza perdita silenziosa.
- Pronostico Volante e correzioni admin sono verificabili end-to-end e tracciati.
- Test Node, Playwright, Deno e type-check passano nella PR.
- Il collaudo iPhone è documentato.
- Backup e rollback sono verificati prima di un rilascio.
