# Manutenzione tecnica e loghi — 31/12/2026

**Base verificata online:** #210 / commit `fff07bf02492079bf741f0051671a9f205321512`, CI e Pages verdi, PWA verificata sul dispositivo del Product Owner; questa modifica è candidata, non ancora pubblicata.

## Inventario e interventi
- Corretto il catalogo locale degli stemmi: 20/20 club del turno G17, incluse Monza (1579), Frosinone (512), Venezia (517); tre immagini controllate direttamente sul CDN API-Sports. Alias osservati AC Milan, AS Roma, Inter Milan, Como 1907, Venezia FC gestiti esclusivamente per la resa visuale. Nessuna chiamata Big Balls necessaria.
- Integrità: i test esercitano tutti i 20 stemmi e fallback offline. I file root/TEST restano replicati intenzionalmente: identità visiva, regole, stylesheet e risorse offline allineate; sessione, cache e progetto Supabase separati.
- Eliminato solo l'helper goalInputs non referenziato (sostituito dal costruttore DOM dei controlli).
- Allineato il calcolo badge TEST al modulo già verificato della root, mantenendo logica e soglie; aggiunta asserzione di parità.
- Semplificata cache offline: albo-trophy.svg e champion-stadium.svg non sono referenziati dall'app attiva. Restano nel repo e raggiungibili per compatibilità e archivio; non vengono più precaricati a ogni installazione. L'artwork Supercoppa resta in cache perché richiesto dai test di tracciabilità.
- Vecchia suite API-Football logic_test aggiornata agli helper correnti, aggiunto step CI per auth/sessioni/helper; i test Big Balls specifici restano separati.
- Aggiunto .gitignore per file generati, artefatti locali e credenziali; nessun file storico, migration, dato personale o secret cancellato.
- READMEs correnti aggiornati; vecchi checkpoint conservati in docs/archive. Direttiva #202 archiviata perché superata nel layout, vincoli di accessibilità ancora applicabili.

## Esclusioni e gate
Il backend TEST rimane isolato; metadata Supabase osservati in sola lettura: derby-auth v80 e football-data v23; produzione v34 e v10. Nessun deploy Edge né modifica di dati/permessi. #208 rimane in bozza e non attivo; 10 partite G17 coerenti ma round null, risultati live non ancora verificati. Non eseguire ulteriori probe senza autorizzazione. #197: ancora necessario collaudo autenticato TEST e persistenza reale, non confondere con prove simulate.

Non uniformare in blocco app.js/sync.js/config.js o manifest: molti scostamenti sono intenzionali. Non cancellare i rami storici o migration perché servono al rollback e alla tracciabilità. La PWA nuova cache v78/v18 si pubblica soltanto dopo CI e decisione di rilascio.
