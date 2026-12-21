# Edge Function derby-auth — integrazione in preparazione

Questa versione è destinata esclusivamente al branch di integrazione. Non distribuirla sulla funzione attiva prima dei test su una copia dei dati.

## Secrets richiesti

Mantieni i secrets già presenti:
- `DERBY_ACCESS_CODE`: accesso condiviso all'app esistente.
- `DERBY_SESSION_SECRET`: segreto HMAC per firmare le sessioni.
- `SUPABASE_URL`: fornito dall'ambiente Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: fornito dall'ambiente Supabase, solo lato server.

Aggiungi in Supabase Edge Function Secrets:
- `DERBY_VALERIO_CODE`: codice personale di Valerio.
- `DERBY_CLARISSA_CODE`: codice personale di Clarissa.
- `DERBY_ADMIN_CODE`: codice amministratore distinto dagli altri.

Non inserire mai questi valori nel repository, nel frontend o in chat.

## Azioni

- `login`: mantiene l'accesso condiviso esistente.
- `participant_login`: crea una sessione personale per `v` o `c`.
- `admin_login`: crea una sessione amministrativa.
- `get` e `save`: lettura/salvataggio della stanza, mantenendo server-managed i registri dei bonus e delle correzioni.
- `use_volante`: registra un utilizzo durante una partita iniziata e non terminata; massimo due per partecipante e giornata, una sola volta per partita.
- `admin_correct`: modifica il pronostico della giornata attiva e registra valore precedente, valore nuovo, motivo e timestamp.

## Limiti da verificare prima del rilascio

- Il controllo compare-and-swap riduce le sovrascritture concorrenti; non sostituisce un test di carico o una transazione SQL dedicata.
- La correzione amministrativa è limitata alle partite della giornata attiva; non modifica le giornate storiche archiviate.
- Il parser del calcio d'inizio usa il calendario della stagione 2026/27.
- Il bonus volante viene conteggiato nel punteggio solo quando è disponibile il risultato finale della partita.
- Testare accessi individuali, scadenza sessioni, doppio invio, conflitti tra dispositivi e conservazione dei dati storici su una copia separata.

## Deploy

Non effettuare il deploy da questo branch finché non è stata approvata la migrazione dei secrets e completata la verifica end-to-end.
