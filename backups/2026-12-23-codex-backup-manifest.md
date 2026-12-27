# Backup Codex + Supabase + API-Football — 23 dicembre 2026

Questo manifest descrive lo snapshot del repository di sviluppo. Non è un backup di produzione e non include segreti, valori dei secret, codici di accesso, esportazioni dei dati Supabase o dati locali dei dispositivi.

## Snapshot Git verificato

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Commit snapshot: `fa0cb48890c9986c1b1d3de74cf2e6bef0732b7a`
- Numero file Git tracciati: 73
- Service worker: cache PWA `v41`
- Archivio: `Il-Derby-di-Casa-integration-unificazione-codex-fa0cb48890c9.zip`
- Fonte dello ZIP: archivio GitHub del commit esatto indicato sopra; non `main`.

## Stato funzionale

- Runtime Codex modulare collegato: `index.html`, `config.js`, `rules.js`, `sync.js`, `app.js`.
- I punteggi mantengono l'adapter compatibile con il criterio storico dei marcatori.
- UI Tornei, Albo Cloud cumulativo e schermata celebrativa presenti nel branch.
- API-Football backend: `supabase/functions/football-data/` con verifica HMAC, normalizzazione fixture, cache Postgres condivisa TTL 10 minuti, cooldown globale 10 minuti e tetto 80 richieste upstream/giorno UTC.
- API-Football UI: pulsante di aggiornamento e salvataggio Cloud del risultato reale presenti nel branch d'integrazione corrente.
- La PR #55 che propone UI e sync risultati è ancora aperta in stato draft e non è stata unita.

## Stato Supabase

### Progetto di test

- Progetto: `Il-derby-di-casa-test`
- Ref: `zpzoneiujrmffibwefwv`
- Stato: `ACTIVE_HEALTHY`
- Migrazione cache/quota presente: `20261223203825 api_football_cache_quota`.
- Migrazione hardening presente: `20261223210703 harden_football_quota_private_schema`.
- Tabelle presenti: `public.football_api_cache` (RLS attivo), `public.football_api_usage` (RLS attivo), `public.derby_state`.
- RPC di quota collocata nello schema `private`; SQL verificato: `anon` e `authenticated` non possono eseguirla; `service_role` può eseguirla.
- Secret names `API_FOOTBALL_KEY` e `DERBY_SESSION_SECRET` visualizzati nella schermata Supabase del progetto test. I valori non sono stati letti, copiati o inseriti nel repository.
- Edge Functions distribuite nel progetto test: al momento della fotografia risulta solo `derby-auth`; `football-data` NON è ancora distribuita.

### Produzione

- Progetto: ref `jnxwcjzmfnqkscmlwebk`.
- Nessun deploy o migration effettuato in questa sessione.
- Nessun dato di produzione modificato.
- Controlli Supabase security/performance/health restituiscono zero issue in produzione.

## Verifiche e CI

- Workflow GitHub Actions sul commit snapshot: run `51438750681`.
- Stato al momento della fotografia: `in_progress`, conclusione `non ancora disponibile`.
- I test precedenti sull'API backend (run `51437827034`) avevano superato browser smoke test, suite Node, test Deno di normalizzazione e type-check.
- Le successive aggiunte ai test HMAC/date sono in corso di verifica nella run indicata sopra; non dichiarare l'intera suite verde finché la run non termina con `success`.
- La PR #55 è in draft e non è stata unita.

## Passaggi ancora aperti prima dell'attivazione live

1. Ottenere una run CI finale verde sul commit aggiornato.
2. Distribuire `football-data` SOLO nel progetto Supabase di test, con `verify_jwt=false` perché la funzione effettua la propria verifica HMAC della sessione Derby.
3. Verificare che il secret server `API_FOOTBALL_KEY` sia disponibile senza leggerne il valore.
4. Testare preflight, 405, sessioni non valide (401), risposta configurazione e in seguito una sessione valida su test; controllare cache/cooldown senza sprecare quota provider.
5. Collaudare la PR #55 e il pulsante sui dispositivi prima del merge.
6. Rilascio produzione separato, solo dopo approvazione e test.

## Ripristino

Per ripristinare il codice di questo checkpoint, estrarre l'archivio e verificare il commit Git `fa0cb48890c9986c1b1d3de74cf2e6bef0732b7a`. Le migrazioni sono incluse nel pacchetto come sorgenti SQL ma non vengono applicate automaticamente durante l'estrazione. Il database non è incluso nel backup ZIP.
