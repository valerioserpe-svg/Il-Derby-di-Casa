# Il Derby di Casa

## Stato del progetto — 25 dicembre 2026 (rilascio PWA v48, PR #74)

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Produzione GitHub Pages: branch `main`, commit `6be4113fbe652828d071fb4a6fb4268f0b0c2b5f`; workflow CI e Pages completati con esito positivo.
- Supabase produzione: `jnxwcjzmfnqkscmlwebk`, `ACTIVE_HEALTHY`; Edge Function `derby-auth` v31. `football-data` non è ancora distribuita in produzione.
- Supabase test: `zpzoneiujrmffibwefwv`, `ACTIVE_HEALTHY`; Edge Function `football-data` v3 e `derby-auth` v74.
- PR #74: nuova identità premium (favicon SVG e Apple Touch Icon 180×180), manifest e service worker v48. PR unita; CI, smoke test Chromium e GitHub Pages superati.
- Backup sorgenti: artifact GitHub Actions `17817808466`, commit `6be4113fbe652828d071fb4a6fb4268f0b0c2b5f`.

## Codex e punteggi

- Il runtime modulare è già su `main`: `rules.js` viene caricato prima di `app.js` e l'app usa `DerbyRules.legacyCalcMatch`.
- L'adapter legacy preserva i punteggi storici. La regola più rigorosa `calcMatch` resta separata e non va attivata senza una decisione esplicita sul ricalcolo dello storico.
- Il branch `integration/unificazione-codex` è divergente da main (16 commit avanti e 15 indietro al 25/12). Non fare merge integrale: contiene versioni meno recenti di alcuni fix UI, del badge Cloud e dell'import risultati, e non include l'icona v48. Main contiene già i miglioramenti più recenti e i test di confine Codex.

## API-Football: stato reale e prossimi passi

- UI Schedina, client autenticato `sync.js`, normalizzazione fixture e Edge Function server-side sono già presenti su `main`.
- Il sorgente `supabase/functions/football-data/index.ts` e `logic.ts` coincide byte per byte con la versione test v3 distribuita.
- Le migration API-Football/quota sono presenti sia in produzione sia in test; le versioni delle migration non sono identiche e vanno mantenute tracciate, senza applicare duplicati.
- Produzione non ha ancora la funzione `football-data`; la sua presenza nel progetto test non equivale a un rilascio live.
- I log del progetto test nelle ultime 24 ore non mostrano invocazioni Edge Function: i test CI coprono UI, sessione, normalizzazione, quota e tipi, ma non costituiscono un test live del provider.
- Prima del deploy in produzione verificare, senza condividere i valori, che siano configurati `API_FOOTBALL_KEY` e `DERBY_SESSION_SECRET` nel progetto di produzione e che il secondo coincida con quello usato da `derby-auth`. Il codice non deve mai contenere o esporre questi segreti.
- Dopo il deploy: prova autenticata reale su una giornata con partite concluse, verifica mapping squadre/data, stati FT/AET/PEN, cache 10 minuti, cooldown globale, limite 80 richieste/giorno, fallback stale e protezione dei risultati già inseriti manualmente.

## Audit Supabase

- Entrambi i progetti sono `ACTIVE_HEALTHY`.
- Le tabelle `derby_state`, `football_api_cache` e `football_api_usage` hanno RLS attivo senza policy: coerente con accesso esclusivamente server-side via service role; non aggiungere policy pubbliche.
- È segnalato un indice non usato su `football_api_cache.expires_at`; non rimuoverlo prima di avere misure reali dopo l'attivazione.
- Nessuna modifica ai dati storici o ai punteggi è stata effettuata dal rilascio dell'icona.

## Checkpoint successivo

1. Confermare i nomi dei secrets nel progetto Supabase produzione (mai inviare i valori).
2. Distribuire `football-data` in produzione con i file versionati in `supabase/functions/football-data/`.
3. Eseguire il test live autenticato e verificare i log del provider.
4. Provare la PWA aggiornata su iPhone principale e iPhone 12 mini; se l'icona precedente resta nella Home Screen, rimuovere e reinstallare la PWA.
5. Solo dopo esito positivo, chiudere il rilascio API-Football e preparare la distribuzione.

---

## Ultimo rilascio — PR #71 e #70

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
