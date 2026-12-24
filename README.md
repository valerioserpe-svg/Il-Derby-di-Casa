# Il Derby di Casa

## Stato del progetto — 24 dicembre 2026 (aggiornato dopo PR #71, #72 e audit grafico v47)

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Produzione GitHub Pages: branch `main`; ultimo rilascio runtime verificato dopo PR #71: `e549d9afedaec4b288d1890fc295174aa33096c4` (il successivo aggiornamento è solo documentazione).
- Supabase produzione: progetto `jnxwcjzmfnqkscmlwebk`, stato `ACTIVE_HEALTHY`.
- Supabase test: progetto `zpzoneiujrmffibwefwv`, stato `ACTIVE_HEALTHY`.
- PR #60 (test merge sincronizzazione): mergiata; pipeline e Pages completate.
- PR #65: incrementata la cache PWA a v45; CI e GitHub Pages superati sul commit `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- `derby-auth` production v31 e test v74: non allineate; `football-data` presente solo nel progetto test (v3, PR #71); nessuna chiamata live al provider è stata osservata nei log di test.

## Ultimo rilascio — PR #71 e #70

- PR #70: Classifica generale cliccabile per aprire direttamente Albo d'Oro.
- Navigazione riutilizzata: nessuna duplicazione dei dati o delle logiche di punteggio.
- Test browser aggiunto per verificare la navigazione e l'invarianza dei punti/giornate.
- PR #71: validazione robusta delle risposte API-Football e test Deno aggiuntivi.
- CI e GitHub Pages verdi sul commit `e549d9afedaec4b288d1890fc295174aa33096c4`.
- Backup Actions ZIP PR #70: artifact `17788764911` (retention fino al 7 gennaio 2027).


## Audit grafico — 24 dicembre 2026

- Consolidate le regole del popup Sync Supabase, precedentemente definite in più blocchi CSS sovrapposti, in un solo set canonico.
- Aggiunti vincoli per viewport bassi, safe-area iOS e scroll interno del pannello.
- Aumentato lo spazio inferiore del contenuto mobile per la barra di navigazione fissa.
- Aggiunti test regressione CSS e controllo browser desktop per overflow orizzontale.
- Cache PWA v47; nessuna modifica a dati o logica applicativa.
