# #196 — prova isolata, solo mock

Da supabase/functions/football-data eseguire `deno test calendar_preview_test.ts bigballs_test.ts index_test.ts`. Il primo file funziona anche offline. Nessun import da index.ts verso il prototipo. preview simula solo il percorso lista con trasporto iniettato.

## Integrazione proposta per TEST

Manifest v1 in lega_2026.ts (PDF e hash in testa). Due pagine, G1–19 e G20–38, OCR da sinistra a destra per riga. Verificare anche la revisione umana prima di abilitare. Nessun orario nel manifest. Ricalcolare la data dalla lista senza spostare giornata o sbloccare pronostici. Se manca kickoff valido bloccare e conservare l'ultima copia.

Dietro flag TEST, dopo fetchBigBallsSeason e prima di normalizeBigBallsMatches, solo per richieste round, passare le righe grezze a matchCalendar con stagione della query, numero del turno validato e mappa coppia→UUID già verificata. Saltare interamente il worker detail anche in errore. Accettare stagione assente nella riga solo se il filtro stagione è garantito. Controllare nomi e alias contro UUID club verificati prima di promuovere la mappa. Conservare source_id e id numerico esistente, mai riassociare automaticamente un vecchio ID sconosciuto. Qualsiasi ambiguità anche fuori turno blocca il lotto. Restituire solo 10 incontri oppure staleFallback con motivo, in assenza di cache errore esplicito. Separare le chiavi cache per versione manifest.

Punteggio live solo in goals per visualizzazione. Per il gioco richiedere UUID verificato, conferma ufficiale indipendente, FT e dati freschi. propose restituisce solo una proposta. Rileggere entrambi i campi nella stessa operazione condizionale di salvataggio, bloccare anche un solo zero manuale. Non modificare marcatori, lock, pronostici, punti o storico.

## Probe futuro autorizzato

Solo TEST, con client server che riceve la chiave da env nel Bearer in memoria, Bbs-Version 2026-11-09, senza tracing, redirect, retry o dump. Prima verificare parametri e accesso nel contratto aggiornato. Una GET /v1/matches con sport=football, league=seriea, season=2026, limit=200, page=1. Una GET /v1/matches/{uuid}?sport=football da un UUID canonico della lista tenuto in memoria, distinguere flat da FieldResult. Una GET /v1/stored/matches con offset=0 e limite minimo ammesso, leggere data e pagination. Facoltativa quarta GET /v1/scores durante gara se inclusa nel piano. Stop su errore o quota incerta. Registrare solo shape, conteggi round, meta.source/cached, request_id e quote residue/reset. Mai URL completi, UUID, header auth, nomi o corpi. Scartare score senza UUID univoco verificato o duplicato. Nessuna garanzia di round o live.

## Frequenza e limiti

Per entrambe le sessioni stessa cache server e lease atomico per stagione e provider, ricontrollo dopo acquisizione, scadenza e blocco delle scritture da lease superato. Contatore condiviso anche con richieste manuali e altri turni. Minimo 60 s, TTL 60 s, massimo 80 refresh/giorno. Proposta di riservarne 12 per conferme finali. liveInterval calcola minuti tra tentativi sulle finestre residue di gara unite, arrotondando in alto. Con 300 minuti e 8 usati restano 60 ordinari, uno ogni 5 minuti. Fuori gara niente polling provider, solo cache o verifica pianificata prima del calcio d'inizio. Ad esaurimento stop. Nel percorso lista limitato a due pagine massimo 160 GET per 80 cicli, contabilizzare ogni GET anche fallita e altri consumi prima di partire. Se il piano residuo non basta rallentare o fermarsi. Nessun aumento, WebSocket o servizio aggiuntivo.

Il reparto UI potrà rileggere la cache ogni minuto a vista attiva durante gara (oggi 10 minuti), senza forzare refresh. Mostrare ora ultimo dato valido, fonte, stale oppure offline anche con HTTP 200 da cache, distinguere stored da live. Su 429 rispettare Retry-After, su 401 fermare, su 5xx backoff condiviso. Prima del via verificare concorrenza due sessioni, scadenza lease, budget e persistenza su TEST. Rollback disattivando il flag.
