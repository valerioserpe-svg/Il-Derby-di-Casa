# Il Derby di Casa

## Regole di integrazione e rilascio

- Lo sviluppo si svolge su `integration/unificazione-codex` tramite Pull Request.
- `main` resta la versione di riferimento e non riceve commit diretti da questa attività.
- Nessun deploy Supabase di produzione e nessuna modifica ai dati di produzione durante lo sviluppo.
- Ogni modifica frontend incrementa la cache PWA in `service-worker.js`.
- Nessun secret, codice di accesso o chiave privata deve essere committato.

## Runtime Codex — stato del branch di integrazione

Il frontend modulare è ora collegato da `index.html` nell'ordine:
1. `config.js`
2. `rules.js`
3. `sync.js`
4. `app.js`

- `rules.js` contiene le regole canoniche e l'adapter `legacyCalcMatch`, che mantiene il criterio storico dei marcatori e quindi non cambia retroattivamente i punteggi. Il passaggio alla regola più rigorosa `calcMatch` richiede una decisione esplicita sul criterio e una comparazione con lo storico.
- `app.js` gestisce la UI modulare, la Supercoppa, l'Albo, la schermata celebrativa, il Pronostico Volante e le correzioni amministrative.
- `sync.js` gestisce sessioni, bozze locali, sincronizzazione e merge prudente delle modifiche indipendenti.
- La Supercoppa è chiusa solo dopo conferma server-side e rilettura dello stato Cloud.
- L'Albo PDF storico resta separato dall'Albo Cloud; i totali visibili vengono aggiornati dalle standings cumulative, senza sommare due volte le giornate archiviate.
- Il service worker usa cache v41 per questa revisione frontend.

## API-Football — stato del branch di integrazione

Il codice server-side è presente nel repository:
- Edge Function `football-data`, autenticata con la sessione Derby firmata.
- Dati Serie A 2026/27 (league 135, season 2026), con orari Europe/Rome.
- Cache Postgres condivisa tra dispositivi, TTL 10 minuti.
- Una sola richiesta upstream ogni 10 minuti a livello globale.
- Massimo 80 richieste upstream per giorno UTC, con contatore atomico e lock transazionale.
- Fallback sulla cache precedente quando provider o quota impediscono il refresh.
- Il frontend importa soltanto risultati conclusi (FT, AET, PEN), associandoli a squadra di casa, squadra ospite e data, e salva i punteggi reali sul Cloud. Non modifica i pronostici né i marcatori.

### Configurazione ancora necessaria

- La migration `20261223000100_api_football_cache.sql` è stata applicata e verificata solo sul progetto Supabase separato `Il-derby-di-casa-test`.
- La Edge Function non è ancora distribuita su Supabase.
- La chiave `API_FOOTBALL_KEY` non è ancora configurata. Deve essere inserita esclusivamente in Supabase Dashboard → Edge Function Secrets, prima nel progetto di test. Non inviarla in chat e non inserirla nel frontend o in GitHub.
- La verifica live del provider e il collaudo sui due iPhone restano obbligatori prima del rilascio.

## Test obbligatori

Eseguire prima di ogni merge:
```bash
find . -type f \( -name '*.js' -o -name '*.cjs' \) -not -path './.git/*' -print0 | xargs -0 -r -n1 node --check
node --test --test-isolation=none tests/*.test.cjs
node tests/browser.cjs
deno test --no-lock supabase/functions/derby-auth/competition_test.ts
deno test --no-lock supabase/functions/football-data/logic_test.ts
deno check --no-lock supabase/functions/derby-auth/index.ts
deno check --no-lock supabase/functions/football-data/index.ts
```

La pipeline GitHub esegue questi controlli e produce un backup ZIP solo se tutti i test sono superati.

## Collaudo e rilascio

1. Completare il test della Edge Function sul progetto Supabase di test dopo aver configurato il secret API-Football.
2. Verificare sessione, cache, cooldown, limite giornaliero, fallback, risultati e salvataggio concorrente.
3. Provare l'aggiornamento tra i due iPhone e la cache PWA v41.
4. Approvare separatamente il deploy della Edge Function e la pubblicazione frontend.
5. Non distribuire su produzione da questo branch senza collaudo e approvazione.

## Backup

Il backup di riferimento deve identificare branch, commit e SHA dei file. Per un ripristino, recuperare i file dalla revisione indicata nel manifest, non da `main`.
