# Big Balls Sports Data — integrazione Serie A

## Stato al 27 dicembre 2026

Il provider corrente del progetto è **Big Balls Sports Data**. Non utilizzare API-Football per questa integrazione.

- Frontend: pulsante Schedina `Aggiorna risultati Serie A`.
- Endpoint: `POST /functions/v1/football-data`, chiamato da `sync.js` con sessione Derby firmata.
- Sorgente server-side: `index.ts`, `bigballs.ts`, `logic.ts`, `test_helpers.ts`.
- Stagione predefinita: 2026 (stagione 2026/27).
- Fuso orario: `Europe/Rome`.

## Ambiente TEST

Progetto Supabase: `zpzoneiujrmffibwefwv`.

- `derby-auth`: v75, sorgente verificato identico a `main`.
- `football-data`: v4, distribuita il 27 dicembre 2026 con i quattro file correnti di `main`.
- `verify_jwt=false`: la funzione applica comunque la propria verifica HMAC della sessione Derby.
- Nessuna migrazione o scrittura a `derby_state` è stata eseguita durante l'allineamento.

La distribuzione del codice non dimostra da sola che la chiave Big Balls sia valida. Una richiesta autenticata di fixtures resta necessaria per certificare la risposta live del provider.

## Secrets obbligatori

Configurare esclusivamente in Supabase Edge Function Secrets del progetto TEST:

- `BBS_API_KEY`: chiave privata Big Balls.
- `DERBY_SESSION_SECRET`: segreto HMAC condiviso con `derby-auth`.
- `SUPABASE_URL`: URL del progetto TEST.
- `SUPABASE_SECRET_KEYS` (chiave `default`) oppure `SUPABASE_SERVICE_ROLE_KEY`: accesso server-side al database.

Variabile opzionale:

- `BBS_SERIE_A_SEASON`: anno iniziale della stagione, default `2026`.

Non inserire mai questi valori nel frontend, in GitHub o in chat. Non stampare i valori nei log.

## Contratto

Richiesta per turno:

```json
{ "action": "fixtures", "round": "Regular Season - 16" }
```

Richiesta per intervallo date:

```json
{ "action": "fixtures", "from": "2026-12-23", "to": "2026-12-27" }
```

L'intervallo date è limitato a sette giorni. Per un turno Regular Season il backend richiede tutte e dieci le partite; un turno incompleto non viene pubblicato né messo in cache come risultato valido.

## Protezioni

- Sessione Derby firmata HMAC, con scadenza di 12 ore.
- API key letta esclusivamente lato Edge Function.
- Cache Postgres condivisa, TTL 10 minuti.
- Refresh upstream con cooldown globale di 60 secondi e limite interno di 80 richieste al giorno.
- Paginazione limitata a cinque pagine da 200 record.
- Fallback sulla cache scaduta in caso di provider o quota indisponibile.
- Importazione esclusivamente di risultati conclusi (FT/AET/PEN).
- Il backend non aggiorna `derby_state`, pronostici, risultati manuali o archivio storico.

## Collaudo live richiesto

1. Verificare che i nomi dei secrets siano configurati nel progetto TEST, senza leggerne o stamparne i valori.
2. Ottenere una sessione Derby TEST valida tramite uno dei login configurati.
3. Richiedere un turno di Serie A e verificare dieci fixture, identificativi, squadre, orari e stati.
4. Verificare la risposta per turni incompleti, sessione non valida, cache, cooldown e quota.
5. Confrontare `derby_state.updated_at` e il fingerprint JSON prima/dopo: devono restare invariati.
6. Verificare che i risultati manuali già presenti non vengano sovrascritti.

## Produzione

La funzione in produzione non è stata modificata. Non distribuire questa versione su produzione senza una decisione esplicita e un controllo separato di secrets, migrazioni, backup e test live.
