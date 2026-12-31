# Ambiente GitHub Pages TEST

- URL pubblica verificata: `https://valerioserpe-svg.github.io/Il-Derby-di-Casa/test/`.
- Backend vincolato: Supabase `zpzoneiujrmffibwefwv` (progetto `Il-derby-di-casa-test`, regione `eu-west-1`).
- Chiave pubblicabile TEST dedicata; nessun secret nel repository.
- Namespace storage locale dedicato `derby_test:`; sessione e configurazione non condivise con la produzione.
- Service Worker e cache con prefisso `derby-casa-test:` e scope `/Il-Derby-di-Casa/test/`.
- Build verificata del 31/12: #210, cache TEST v17; manutenzione in proposta v18. Web e TEST hanno 18/18 asset confrontati sul rilascio precedente ma backend/configurazione/identità installata restano separati.
- Edge Function metadata read-only al 31/12: TEST derby-auth v80, football-data v23; produzione v34/v10. Il digest di football-data TEST coincide con la precedente v22. Non distribuire in produzione o riusare i secrets.

Vedi [stato e gate](../README.md). Restano il collaudo login/persistenza TEST e il controllo Big Balls live; nessun dato, permesso o configurazione backend viene cambiato da questa pulizia.
