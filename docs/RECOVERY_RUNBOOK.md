# Runbook di backup e recovery — Il Derby di Casa

## Stato attuale del prodotto

Il pulsante **Esporta backup JSON** scarica una copia JSON dello stato applicativo in memoria. Il gestore:

- serializza `state` con `JSON.stringify(state, null, 2)`;
- crea un file `Derby-di-Casa-G<giornata>-<data>.json`;
- non invia richieste di salvataggio e non modifica il database.

L'applicazione non espone al momento un flusso UI di importazione/ripristino di un file JSON. Il backup JSON è quindi una copia consultabile e conservabile, non una procedura automatica di restore.

## Backup ordinario

1. Attendere che la sincronizzazione cloud sia completata e che non siano presenti modifiche locali in sospeso.
2. Usare **Esporta backup JSON**.
3. Conservare il file originale in una posizione privata e protetta; non modificarlo.
4. Annotare data, ora, giornata e dispositivo da cui è stato esportato.
5. Conservare una seconda copia separata.

Non inserire token, codici di accesso o altri secrets nel file di backup.

## Verifica prima di un recovery

1. Chiedere ai partecipanti di sospendere temporaneamente le modifiche.
2. Esportare lo stato corrente da ciascun dispositivo disponibile.
3. Confrontare la giornata, il numero di partite, lo storico e i dati Supercoppa; non assumere che la copia più recente sia automaticamente quella corretta.
4. Verificare in sola lettura la riga `derby_state`, il campo `updated_at` e un fingerprint del JSON.
5. Conservare tutte le copie prima di decidere quale stato recuperare.

## Recovery del solo dispositivo

Se il database cloud è corretto e il problema riguarda una bozza locale:

1. Esportare prima la bozza locale.
2. Usare la funzione di ricaricamento dal cloud solo dopo aver verificato che non vi siano modifiche locali da conservare.
3. Controllare giornata attiva, risultati, albo e Supercoppa dopo il reload.

## Recovery del database

Non esiste un comando di importazione JSON nell'interfaccia. Non incollare il backup in una query SQL e non eseguire un `UPDATE derby_state` manuale come scorciatoia.

Per un recovery del database:

1. Verificare la disponibilità e l'orario di un backup Supabase o di un restore point/PITR effettivamente abilitato per il progetto.
2. Preferire una prova in un progetto TEST isolato con dati sintetici o un backup espressamente autorizzato; non copiare dati personali di produzione nel progetto TEST.
3. Prima di un ripristino, acquisire un ulteriore export e registrare `updated_at` e fingerprint.
4. Verificare schema, migration history, RLS, RPC e versione delle Edge Functions prima di ripristinare dati.
5. Eseguire il ripristino con una procedura amministrativa controllata e approvata; verificare poi partite, risultati, storico, premi, Supercoppa e sincronizzazione da due dispositivi.
6. Non eseguire ripristini o deploy su produzione senza autorizzazione esplicita.

## Limiti verificati nell'ambiente TEST

Lo snapshot TEST verificato il 27 dicembre 2026 contiene una sola riga `derby_state`, con `md16` vuoto e `albo` vuoto. Non è quindi un dataset adatto a simulare il recupero dell'archivio reale. Non sono stati inseriti dati di produzione né modificati dati esistenti.

Il codice `derby-auth` usa compare-and-swap su `updated_at` per evitare sovrascritture concorrenti; il salvataggio applica inoltre protezioni alle partite già iniziate e alla Supercoppa chiusa. Un vecchio JSON non deve essere considerato un restore completo automaticamente compatibile con queste regole.

## Test automatici e copertura

- `tests/sync-merge.test.cjs` copre merge indipendente, conflitti, modifiche strutturali e preservazione delle basi.
- `tests/historical-albo.test.cjs` copre l'archivio storico.
- `tests/supercoppa*.test.cjs` copre regole e flussi Supercoppa.
- `tests/recovery-safety.test.cjs` protegge il comportamento read-only dell'export JSON.

Questi test non sostituiscono un restore reale da backup. Il ripristino integrale resta da collaudare su una copia TEST rappresentativa e autorizzata. La verifica read-only del 27/12 mostra che il progetto TEST dispone di un solo record `derby_state`, `md16` vuoto e `albo` vuoto: non è un dataset rappresentativo e non è stato eseguito alcun restore reale.
