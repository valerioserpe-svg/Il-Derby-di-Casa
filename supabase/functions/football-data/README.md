# API-Football — integrazione server-side

## Stato
Codice in preparazione su branch dedicato. Non è distribuito in produzione e non contiene chiavi.

## Configurazione secrets
Impostare esclusivamente in Supabase Edge Function Secrets:
- `API_FOOTBALL_KEY`: chiave privata del dashboard API-Football.
- `DERBY_SESSION_SECRET`: lo stesso segreto HMAC usato da `derby-auth`.

Variabili opzionali:
- `API_FOOTBALL_LEAGUE_ID`: default `135` (Serie A).
- `API_FOOTBALL_SEASON`: default `2026` (stagione 2026/27).

La chiave non deve mai essere inserita nel frontend, in GitHub o in chat.

## Contratto
POST `/functions/v1/football-data` con Bearer token della sessione Derby:
```json
{ "action": "fixtures", "from": "2026-12-23", "to": "2026-12-27" }
```
Restituisce fixtures normalizzate con orari Europe/Rome, squadre, status e punteggi.

## Protezioni
- Richiede una sessione Derby firmata e valida.
- API key letta solo lato Edge Function.
- Cache condivisa su Postgres, TTL 10 minuti.
- Una sola richiesta upstream ogni 10 minuti a livello globale.
- Massimo 80 richieste upstream al giorno, contatore UTC condiviso.
- Lock advisory e riga contatore bloccata in transazione per evitare richieste concorrenti.
- Se il provider è temporaneamente indisponibile o la quota impedisce il refresh, restituisce la cache scaduta se disponibile.
- Non modifica direttamente i pronostici o i risultati salvati in `derby_state`.

## Attivazione
Prima di usare il servizio:
1. Applicare la migration sul progetto Supabase di test.
2. Inserire i secrets nel progetto di test.
3. Deploy della funzione sul progetto di test.
4. Testare sessione, cache, cooldown, limite giornaliero, fallback stale e risposte provider.
5. Collegare l'interfaccia e verificare la mappatura delle squadre.
6. Solo dopo collaudo, pianificare un rilascio separato in produzione.
