# Il Derby di Casa — ambiente TEST

Utilizzare esclusivamente [la PWA TEST](https://valerioserpe-svg.github.io/Il-Derby-di-Casa/test/), non l'app principale per i collaudi.

- Stato corrente, release e gate: [README principale](../README.md).
- Configurazione e isolamento: [ENVIRONMENT.md](ENVIRONMENT.md).
- Provider sportivo: [contratto Big Balls](../supabase/functions/football-data/README.md). La chiave privata rimane nei secrets del backend TEST, mai in questo repository.
- I file di runtime, asset, manifest, storage e cache sono separati dalla root per permettere installazione e prove indipendenti. Stili, loghi, regole e test UI sono mantenuti coerenti.
- Risultati live e persistenza autenticata restano da certificare; non copiare punteggi, configurazione o credenziali tra ambienti.

Le note operative precedenti sono [conservate in archivio](../docs/archive/TEST_README_pre_pulizia_2026-12-31.md) e non costituiscono istruzioni correnti.
