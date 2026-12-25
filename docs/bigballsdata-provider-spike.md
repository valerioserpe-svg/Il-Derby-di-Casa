# Big Balls Sports Data — integrazione candidata (spike isolato)

## Decisione tecnica preliminare

Big Balls Sports Data è il candidato primario da validare con una chiave Free: la pagina ufficiale Serie A documenta la stagione corrente 2026/27, fixture, punteggi e classifica nel piano Free; il piano dichiara 1.000 richieste/giorno e 100/minuto (2.000/giorno collegando GitHub). Il provider dichiara polling dei punteggi live ogni 15 secondi lato propria infrastruttura; ciò non equivale a uno SLA né a una garanzia di latenza per ogni partita.

Fonti:
- https://bigballsdata.com/serie-a-api
- https://bigballsdata.com/pricing
- https://bigballsdata.com/docs/rate-limits
- https://bigballsdata.com/docs/soccer
- https://bigballsdata.com/docs/authentication
- https://bigballsdata.com/legal/terms

## Condizioni d'uso

I termini correnti consentono su tutti i piani, Free incluso, di costruire prodotti e servizi, conservare le risposte e mostrare i dati in una propria app/dashboard. Vietano rivendere o ripubblicare il feed grezzo come API/file/feed/export. La clausola di garanzia precisa che il servizio è "as is" e non garantisce completezza, accuratezza o disponibilità ininterrotta. I termini possono cambiare con preavviso. Prima della distribuzione pubblica va ricontrollata la licenza e, in caso di dubbio sul perimetro del prodotto, chiesta conferma scritta al provider.

## Architettura prevista

- Il browser continua a chiamare esclusivamente Supabase Edge Function `football-data`.
- La chiave `BBS_API_KEY` resta solo nei Supabase Edge Function Secrets; non inserirla nel repository, nel client o in chat.
- L'Edge Function richiede la sessione Derby già validata, legge la cache condivisa e applica il rate limit server-side.
- La chiamata iniziale candidata è `GET https://api.bigballsdata.com/v1/matches?sport=football&league=seriea&limit=200&page=1`, con header `Authorization: Bearer ...`. La paginazione va verificata sulla risposta reale e completata solo se la risposta segnala altre pagine.
- I match vanno normalizzati nel contratto attuale della PWA. Gli ID del provider sono UUID, mentre la Schedina attuale richiede un ID intero: lo spike usa un hash deterministico positivo solo come chiave applicativa; il UUID originale va conservato nei metadati server/cache e non usato per join testuali.
- Non associare partite solo per nomi: preferire UUID del provider una volta salvato il mapping. Per la prima importazione controllare le 10 partite della giornata e confrontare squadre, kickoff, turno e stato con il calendario già presente.
- Refresh orario automatico e refresh manuale sono compatibili con la quota gratuita; per il primo test non attivare ancora Cron. Durante una partita, se si vuole aggiornamento più frequente, usare un intervallo prudente (ad esempio 5 minuti) solo dopo aver verificato quota e metadati di freschezza. Il provider documenta score polling upstream a 15 secondi, ma il piano Free non include WebSocket push.
- I risultati non devono sovrascrivere valori già inseriti manualmente. Il calcolo punti deve restare affidato alle regole Derby esistenti e alla logica di chiusura giornata, non al provider.

## Stato dello spike

- Aggiunto un normalizzatore isolato con test unitari basati sugli esempi ufficiali.
- Non collegato all'Edge Function attiva e non distribuito.
- Nessuna modifica ai dati Supabase, ai punteggi, al calendario o alla PWA.
- Test con risposta reale bloccato finché non viene creata una chiave API gratuita; le chiavi Big Balls sono live e consumano quota reale anche durante i test.

## Criteri per passare alla fase d'integrazione

1. Una chiave Free ottenuta dal dashboard e memorizzata direttamente nei Supabase secrets.
2. Una risposta reale della Serie A 2026/27 con tutte le 10 partite della 17ª giornata, turno, orari e stati coerenti.
3. Match IDs univoci e mapping senza collisioni con la Schedina esistente.
4. Risultati live/finali confrontati con una seconda fonte affidabile per almeno un turno.
5. Test di non-sovrascrittura dei pronostici e risultati già inseriti, cache, quota e retry 429.
6. Solo dopo questi controlli: PR di integrazione, deploy Supabase e test sui due iPhone.

