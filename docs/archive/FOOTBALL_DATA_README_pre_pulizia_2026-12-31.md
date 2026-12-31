> **Archivio storico**, conservato durante il riordino del 31/12/2026. Non usare come procedura corrente.

# Big Balls Sports Data — integrazione Serie A

## Contratto operativo corrente — 27 dicembre 2026

Il provider corrente è **Big Balls Sports Data**. API-Football è dismesso per il feed risultati.

- Frontend: pulsante Schedina “Aggiorna risultati Serie A”.
- Endpoint Derby: POST /functions/v1/football-data, chiamato da sync.js con sessione Derby firmata.
- Endpoint provider: GET https://api.bigballsdata.com/v1/matches.
- Query: sport=football, league=serie-a, season=2026, limit=200, offset=0,200,...
- La documentazione Big Balls elenca serie-a tra i valori supportati e definisce offset per la paginazione; limit ha massimo 200.
- Stagione predefinita: 2026 (stagione 2026/27); il valore è l'anno iniziale.
- Fuso orario di presentazione: Europe/Rome.

Riferimenti ufficiali:
- https://bigballsdata.com/docs/quickstart
- https://bigballsdata.com/openapi.json
- https://bigballsdata.com/docs/rate-limits
- https://bigballsdata.com/pricing

## Versioni osservate il 27 dicembre 2026

| Ambiente | derby-auth | football-data |
|---|---:|---:|
| TEST (zpzoneiujrmffibwefwv) | v79 ACTIVE | v9 ACTIVE |
| Produzione (jnxwcjzmfnqkscmlwebk) | v34 ACTIVE | v10 ACTIVE |

Le versioni riportano lo stato osservato; non implicano che la chiave provider sia stata validata live. Nessun deploy in produzione è autorizzato da questo runbook.

## Secrets TEST

Configurare esclusivamente in Supabase Edge Function Secrets del progetto TEST:
- BBS_API_KEY: chiave privata Big Balls.
- DERBY_SESSION_SECRET: segreto HMAC condiviso con derby-auth.
- SUPABASE_URL: URL del progetto TEST.
- SUPABASE_SECRET_KEYS (chiave default) oppure SUPABASE_SERVICE_ROLE_KEY: accesso server-side al database.

Variabile opzionale: BBS_SERIE_A_SEASON, anno iniziale stagione, default 2026.
Non inserire questi valori nel frontend, in GitHub o in chat. Non stamparli nei log.

## Contratto Derby

Richiesta per turno:

    { "action": "fixtures", "round": "Regular Season - 16" }

Richiesta per intervallo date:

    { "action": "fixtures", "from": "2026-12-23", "to": "2026-12-27" }

L'intervallo date è limitato a sette giorni. Per un turno Regular Season il backend richiede tutte e dieci le partite; un turno incompleto non viene pubblicato né memorizzato come dato valido.

## Cache, quote e limiti

- Cache Postgres condivisa: TTL effettivo **60 secondi**, come impostato da index.ts (expiresAt = now + 60000).
- Refresh provider: cooldown globale interno **60 secondi**.
- Quota Derby: massimo **80 refresh logici al giorno**.
- Ogni refresh logico può eseguire fino a **cinque richieste HTTP upstream**, con pagine da 200 record; tetto teorico conservativo: 400 richieste provider al giorno.
- Big Balls documenta per il piano Free 1.000 richieste/giorno e 100/minuto. Il limite interno massimo teorico resta inferiore al tetto giornaliero pubblicato, ma piano effettivo e intestazioni quota della chiave TEST non sono stati letti o certificati live.
- Non aumentare il limite interno senza misurare gli header X-RateLimit-* delle risposte reali e confermare il piano assegnato alla chiave.
- Fallback sulla cache scaduta in caso di provider o quota indisponibile.
- La paginazione usa offset; non pubblicare risposte parziali o duplicate.
- Importazione esclusivamente di risultati conclusi (FT/AET/PEN).
- Il backend non aggiorna derby_state, pronostici, risultati manuali o archivio storico.

## Stato dei collaudi

Superati:
- test automatici Deno di normalizzazione, selezione round, paginazione, deduplicazione, controllo delle dieci partite e fallback stale;
- smoke browser, suite Node, test Deno e type-check nella CI run #649;
- distribuzione football-data v9 su TEST.

Ancora da certificare:
1. Login TEST valido (sessione Derby) e richiesta live Big Balls.
2. Risposta del provider con dieci fixtures del turno richiesto, identificativi, squadre, orari e stati coerenti.
3. Seconda richiesta servita dalla cache, cooldown e contatore quota.
4. Comportamento con risposta parziale, timeout, 429 e provider non disponibile.
5. Invarianza di derby_state.updated_at e del fingerprint JSON prima/dopo.
6. Nessuna sovrascrittura dei risultati manuali.

La tabella TEST football_api_cache era vuota al controllo read-only più recente; il contatore football_api_usage riportava tre claim nel giorno UTC. Questi dati non dimostrano un round-trip riuscito e non sono stati attribuiti a una richiesta live completata.

## Produzione

Non distribuire questa versione su produzione. Qualsiasi futuro rilascio richiede verifica separata di secrets, migration history, backup, CI, test live e approvazione esplicita.
