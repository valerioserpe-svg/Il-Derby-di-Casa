# Big Balls Sports Data — integrazione Serie A

## Contratto operativo corrente — sorgente e osservazioni 31 dicembre 2026

Il provider corrente è **Big Balls Sports Data**. API-Football è dismesso per il feed risultati.

- Frontend: pulsante Schedina “Aggiorna risultati Serie A”.
- Endpoint Derby: POST /functions/v1/football-data, chiamato da sync.js con sessione Derby firmata.
- Endpoint provider: GET https://api.bigballsdata.com/v1/matches.
- Query implementata in `bigballs.ts`: sport=football, league=seriea, season=2026, limit=200, page=1,2,...
- La lista usa page e intestazione Bbs-Version 2026-11-09 nel sorgente, con arresto su pagina corta. La diagnostica diretta per data ha verificato league=seriea, senza dimostrare la copertura del filtro season. Non confondere offset documentato per altri endpoint con la lista corrente.
- Stagione predefinita: 2026 (stagione 2026/27); il valore è l'anno iniziale.
- Fuso orario di presentazione: Europe/Rome.

Riferimenti ufficiali:
- https://bigballsdata.com/docs/quickstart
- https://bigballsdata.com/openapi.json
- https://bigballsdata.com/docs/rate-limits
- https://bigballsdata.com/pricing

## Metadata Edge Function osservati il 31 dicembre 2026

| Ambiente | derby-auth | football-data |
|---|---:|---:|
| TEST (zpzoneiujrmffibwefwv) | v80 ACTIVE | v23 ACTIVE |
| Produzione (jnxwcjzmfnqkscmlwebk) | v34 ACTIVE | v10 ACTIVE |

I metadata sono osservati in sola lettura; digest football-data TEST invariato rispetto a v22. La nuova chiave TEST è stata validata via Explorer ufficiale dopo rotazione/salvataggio in Supabase; non equivale a prova Edge autenticata o risultati durante la gara. Nessun deploy in produzione è autorizzato da questo runbook.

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
- La lista può eseguire fino a cinque pagine da 200 record per refresh logico. Il round-index legacy ha anche richieste di dettaglio e budget separato configurato nel sorgente (240/giorno); 400 non è il limite complessivo garantito.
- Il dashboard account osservato il 31/12 mostrava quota Free 2.000/giorno e 100/minuto condivisa. La quota per chiave ed endpoint va verificata in risposta; non aumentare i limiti interni sulla sola base del dashboard.
- Non aumentare il limite interno senza misurare gli header X-RateLimit-* delle risposte reali e confermare il piano assegnato alla chiave.
- Fallback sulla cache scaduta in caso di provider o quota indisponibile.
- La lista implementata usa page; non pubblicare risposte parziali o duplicate.
- Importazione esclusivamente di risultati conclusi (FT/AET/PEN).
- Il backend non aggiorna derby_state, pronostici, risultati manuali o archivio storico.

## Stato dei collaudi

Superati:
- test automatici Deno di normalizzazione, selezione round, paginazione, deduplicazione, controllo delle dieci partite e fallback stale;
- smoke browser, suite Node, test Deno e type-check nella CI main della #210 (52994280014);
- nuova chiave TEST salvata e quattro probe Explorer HTTP 200: 5+5 fixtures G17 confermate con identificativi, orari e squadre, ma tutti round null; dettaglio e stored detail stesso limite. PR #208 candidato verificato da CI (52992344326), non attivo.

Ancora da certificare:
1. Login TEST valido (sessione Derby) e richiesta live Big Balls.
2. Copertura della lista season/paginazione e risposta autenticata del backend TEST; mapping G17 già verificato per data e coppia ufficiale, non dedurre giornate dalla sola data.
3. Seconda richiesta servita dalla cache, cooldown e contatore quota.
4. Comportamento con risposta parziale, timeout, 429 e provider non disponibile.
5. Invarianza di derby_state.updated_at e del fingerprint JSON prima/dopo.
6. Nessuna sovrascrittura dei risultati manuali.

La vecchia fotografia di cache e contatore appartiene al checkpoint del 27/12; conservata in [archivio](../../../docs/archive/FOOTBALL_DATA_README_pre_pulizia_2026-12-31.md). Non usarla come misura corrente. I cinque probe concordati del 31/12 sono esauriti; ulteriori prove richiedono approvazione.

## Produzione

Non distribuire questa versione su produzione. Qualsiasi futuro rilascio richiede verifica separata di secrets, migration history, backup, CI, test live e approvazione esplicita.
