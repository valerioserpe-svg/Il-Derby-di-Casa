# API-Football — stato integrazione

## Stato al 25 dicembre 2026

L'integrazione frontend e il sorgente server-side sono già presenti su `main`:
- Pulsante Schedina `Aggiorna risultati Serie A`.
- Chiamata autenticata via `sync.js` a `/functions/v1/football-data`.
- Edge Function server-side, normalizzazione fixture e test Deno.
- Importazione esclusivamente di risultati conclusi (FT/AET/PEN).
- I risultati manuali o parziali già presenti vengono preservati e non sovrascritti.

La funzione è distribuita nel progetto Supabase di test (`zpzoneiujrmffibwefwv`, v3). Il codice di `index.ts` e `logic.ts` coincide con quello tracciato nel repository. La funzione non è ancora distribuita nel progetto di produzione (`jnxwcjzmfnqkscmlwebk`).

## Secrets obbligatori

Configurare esclusivamente in Supabase Edge Function Secrets:
- `API_FOOTBALL_KEY`: chiave privata API-Football.
- `DERBY_SESSION_SECRET`: stesso segreto HMAC usato da `derby-auth` nel medesimo progetto.

Non inserire mai le chiavi nel frontend, in GitHub o in chat. Per la verifica è sufficiente controllare la presenza dei nomi, senza mostrare i valori.

Variabili opzionali:
- `API_FOOTBALL_LEAGUE_ID`: default `135` (Serie A).
- `API_FOOTBALL_SEASON`: default `2026` (stagione 2026/27).

## Contratto

POST `/functions/v1/football-data` con Bearer token della sessione Derby:
```json
{ "action": "fixtures", "from": "2026-12-23", "to": "2026-12-27" }
```
Intervallo massimo: sette giorni. Il backend normalizza orari in `Europe/Rome`.

## Protezioni

- Sessione Derby firmata HMAC e valida (scadenza 12 ore).
- API key letta esclusivamente lato Edge Function.
- Cache condivisa Postgres, TTL 10 minuti.
- Una sola richiesta upstream ogni 10 minuti a livello globale.
- Massimo 80 richieste upstream al giorno.
- Lock e contatore transazionale per evitare richieste concorrenti.
- Fallback sulla cache scaduta in caso di provider/quota indisponibile.
- Il backend non modifica pronostici né risultati in `derby_state`.

## Attivazione in produzione

1. Verificare che `API_FOOTBALL_KEY` e `DERBY_SESSION_SECRET` siano presenti nei secrets del progetto produzione e che il segreto HMAC coincida con quello usato da `derby-auth`.
2. Distribuire `football-data` dal sorgente versionato in questo repository, includendo `index.ts`, `logic.ts` e `test_helpers.ts`.
3. Verificare che le migration già applicate in produzione siano allineate al codice; non riapplicare migration con versioni duplicate.
4. Eseguire una richiesta autenticata su una giornata con partite concluse.
5. Verificare mapping squadre/data, risultati FT/AET/PEN, cache, cooldown, quota giornaliera, fallback stale e mancata sovrascrittura dei risultati manuali.
6. Controllare i log Edge Function e il comportamento sui due iPhone prima di dichiarare completata l'integrazione live.

## Test già eseguiti

La CI GitHub verifica la sintassi, i test Node/browser, i test Deno di normalizzazione/sessione e i tipi della Edge Function. Questi test non dimostrano da soli che la chiave API sia valida né sostituiscono la prova live autenticata.
