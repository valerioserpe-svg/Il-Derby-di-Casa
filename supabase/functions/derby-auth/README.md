# Edge Function derby-auth — autenticazione Derby

## Stato al 27 dicembre 2026

La funzione TEST osservata il 27 dicembre 2026 è alla versione 79 (ACTIVE). La funzione in produzione è alla versione 34 (ACTIVE). I numeri di versione non certificano un login applicativo positivo.

## Secrets richiesti

Configurare esclusivamente in Supabase Edge Function Secrets:

- `DERBY_ACCESS_CODE`: codice condiviso di accesso all'app.
- `DERBY_SESSION_SECRET`: segreto HMAC per firmare le sessioni.
- `SUPABASE_URL`: fornito dall'ambiente Supabase.
- `SUPABASE_SECRET_KEYS` (chiave `default`) oppure `SUPABASE_SERVICE_ROLE_KEY`: accesso server-side al database.

`DERBY_ADMIN_CODE` è il codice amministrativo separato, necessario solo per il flusso di rettifica amministrativa. Il secret è stato dichiarato configurato dall'utente nell'ambiente TEST, ma non è stato eseguito un login valido end-to-end.

Il prodotto utilizza un unico codice condiviso per l'accesso dei partecipanti. I codici personali `DERBY_VALERIO_CODE` e `DERBY_CLARISSA_CODE` non vanno configurati finché resta valida questa scelta: il vecchio endpoint `participant_login` risponde 503 quando tali secrets non sono presenti. L'interfaccia corrente non richiama quel flusso.

Non inserire mai questi valori nel repository, nel frontend o in chat.

## Azioni

- `login`: accesso condiviso dei partecipanti.
- `participant_login`: endpoint legacy opzionale, disabilitato se mancano i due codici personali.
- `admin_login`: sessione amministrativa separata.
- `get` e `save`: lettura/salvataggio della stanza con compare-and-swap e registri server-managed.
- `use_volante`: registra un utilizzo durante una partita iniziata e non terminata; massimo due per partecipante e giornata, una sola volta per partita.
- `admin_correct`: modifica il pronostico della giornata attiva e registra valore precedente, valore nuovo, motivo e timestamp.

## Protezioni

- Rate limiting HMAC per ogni flusso di accesso.
- Il limiter usa RPC riservate a `service_role`.
- I codici e i secrets non sono mai restituiti al client.
- Sessioni HMAC con scadenza 12 ore.
- Compare-and-swap per ridurre le sovrascritture concorrenti.
- La rettifica amministrativa non modifica giornate storiche archiviate.
- Il bonus volante viene conteggiato nel punteggio solo quando è disponibile il risultato finale della partita.

## Collaudo

La CI esegue test Deno sul rate limiting e sulle regole. Il test backend su TEST usa esclusivamente codici errati e sessioni non valide: verifica i rami di rifiuto e la presenza della configurazione server senza eseguire un login reale o inviare richieste al provider.

Per certificare il login positivo servono credenziali TEST approvate. Non usare credenziali di produzione nei test.
