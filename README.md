# Il Derby di Casa

## Stato del progetto — 24 dicembre 2026 (aggiornato dopo PR #70)

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Produzione GitHub Pages: branch `main`, ultimo commit verificato `00824344dd704cbeda2cb55ea0bf2a179cafc0d9`.
- Supabase produzione: progetto `jnxwcjzmfnqkscmlwebk`, stato `ACTIVE_HEALTHY`.
- Supabase test: progetto `zpzoneiujrmffibwefwv`, stato `ACTIVE_HEALTHY`.
- PR #60 (test merge sincronizzazione): mergiata; pipeline e Pages completate.
- PR #65: incrementata la cache PWA a v45; CI e GitHub Pages superati sul commit `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- `derby-auth` production v31 e test v74: non allineate; `football-data` presente solo nel progetto test (v3, PR #71); nessuna chiamata live al provider è stata osservata nei log di test.

## Ultimo rilascio — PR #71 e #70\n\n- Classifica generale cliccabile per aprire direttamente Albo d'Oro.\n- Navigazione riutilizzata: nessuna duplicazione dei dati o delle logiche di punteggio.\n- Test browser aggiunto per verificare la navigazione e l'invarianza dei punti/giornate.\n- CI e GitHub Pages verdi sul commit `00824344dd704cbeda2cb55ea0bf2a179cafc0d9`.\n- PR #71: validazione robusta delle risposte API-Football e test Deno aggiuntivi.\n- Backup Actions ZIP PR #70: artifact `17788764911` (retention fino al 7 gennaio 2027).\n\n## Frontend pubblicato e funzionalità da preservare

- `index.html` carica `config.js`, `rules.js`, `sync.js` e `app.js`.
- Service worker attuale: cache PWA v46 (PR #65 integrata; CI e Pages verdi).
- Il Cloud diventa verde solo a sincronizzazione confermata; stato bozza/in corso giallo, errore rosso, demo grigio.
- Navigazione inferiore con sei schede: Classifica, Scheda, Albo d'Oro, Tornei, Serie A, Regole.
- Il riepilogo storico PDF è distinto dalla classifica Cloud; G16 è già inclusa nei totali 121–134 / 12 giornate alla data di questo checkpoint.
- Pronostico Volante è presente e gradito: non alterare le regole o il layout senza test dedicati.
- Schermata celebrativa Supercoppa Lazio, stemma, fuochi d'artificio e visuali stadio sono riferimenti grafici da preservare.
- La sincronizzazione client passa dalle Edge Function; il browser non deve accedere direttamente a `public.derby_state`.

## Sincronizzazione e conflitti

PR #60 è stata integrata con commit `4c7d27e51cb78326abbf316009175016f395df06`.
Aggiunge 6 test su:
- Merge di modifiche indipendenti tra dispositivi.
- Conflitti sullo stesso campo (409).
- Modifiche strutturali concorrenti.
- Pronostici Supercoppa indipendenti e conflittuali.
- Immutabilità degli snapshot base/locale/remoto.

La suite Node dichiarata nella PR: 68/68 test superati; la GitHub Actions run `51552595062` è verde. La pipeline main `51554049420` e la build/deploy Pages `51554048125` sono verdi sul commit sopra.

## Audit Supabase e stato verificato al 2026-12-24 (ricontrollato)

### Produzione
- `derby-auth` attiva, versione 31; sessione Derby HMAC con durata 12 ore.
- `derby_state` ha RLS attivo ma al momento dell'audit aveva la policy permissiva `derby_state_all` e grants diretti a `anon` e `authenticated` (SELECT/INSERT/UPDATE).
- L'analisi del frontend non ha trovato chiamate browser dirette a PostgREST/`derby_state`: le operazioni passano da `/functions/v1/derby-auth`.
- Questa esposizione diretta è il rischio prioritario. Le migrazioni `20261224092512` e `20261224092658` risultano registrate in produzione. Verifica ACL read-only del 24/12: `service_role` SELECT/INSERT/UPDATE; nessun grant diretto a anon/authenticated. RLS senza policy è intenzionale per accesso esclusivamente server-side.

### Test
- `derby-auth` attiva, versione 74.
- `football-data` deployata sul progetto test, versione 2, con `verify_jwt=false` perché la funzione valida internamente la sessione Derby HMAC.
- Nessuna chiamata al provider API-Football è stata effettuata durante il deploy: nessuna quota provider consumata.
- La funzione richiede `API_FOOTBALL_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e un service key server-side. I valori dei secret non sono leggibili dagli strumenti e non vanno riportati nei log o nel repository.
- La quota RPC è in schema `public` per corrispondere a `db.rpc('claim_football_api_request')`, ma EXECUTE è solo per `service_role`.
- `derby_state` test è accessibile solo a `service_role`; verifica ACL: anon/authenticated nessun SELECT/INSERT/UPDATE/DELETE.
- Le migrazioni test aggiuntive sono:
  - `20261224092512_restore_quota_rpc_public_service_role`
  - `20261224092658_lock_derby_state_to_service_role`

## Stato API-Football ricontrollato\n\n- La tabella quota del progetto test registra una sola richiesta interna il 23/12/2026; non sono presenti log di invocazione `function_edge_logs` nel periodo consultato.\n- La tabella quota production è vuota: la funzione `football-data` non è installata in production.\n- I secrets Edge Function non sono leggibili tramite le integrazioni disponibili: la loro presenza non è dimostrata e il test end-to-end autenticato resta bloccato fino a verifica nel dashboard Supabase.\n- L'importazione UI aggiorna soltanto risultati completamente vuoti e solo per fixture FT/AET/PEN con corrispondenza squadra/data; risultati manuali o parziali vengono preservati.\n- Il backend è stato ulteriormente irrobustito con PR #71, CI verde e deploy test `football-data` v3. Le risposte provider malformate non vengono messe in cache.\n\n## Procedura obbligatoria di rilascio

1. PR di sicurezza: far passare tutta la CI (Chromium, sintassi, Node, Deno, type-check Edge Functions).
2. Mergiare solo con CI verde e head SHA verificato.
3. Applicare in produzione la migrazione `lock_derby_state_to_service_role` solo dopo conferma che la funzione `derby-auth` attiva usa esclusivamente il service key (verificato nel sorgente v31) e che non esistano client diretti esterni.
4. Verificare su produzione: anon/authenticated senza accesso tabella; service_role SELECT/INSERT/UPDATE; punteggi invariati.
5. Il backend `football-data` resta esclusivamente sul progetto test finché non è collaudato con una sessione valida e secret presenti. Nessuna chiamata live finché non è disponibile un test invocabile con token di sessione controllato.
6. Dopo ogni merge/deploy: verificare Pages, cache PWA e creare ZIP dal commit esatto di `main`.

## Roadmap

### P0 — Sicurezza e continuità
- Integrare PR sicurezza (quota RPC e accesso server-only a derby_state).
- Applicare la migrazione a produzione dopo CI e controllo ACL.
- Aggiornare backup ZIP dopo la promozione.
- Verificare che gli iPhone conservino Cloud verde, navigazione attiva e punteggi.

### P1 — Sincronizzazione bidirezionale
- Eseguire il collaudo reale sui due iPhone: una modifica su A appare su B e viceversa.
- Simulare due modifiche indipendenti, due modifiche sullo stesso campo e modifica strutturale durante bozza locale.
- Verificare export/restore bozza dopo conflitto; mai sovrascrivere silenziosamente.

### P2 — Sessioni e sicurezza
- Audit scadenza 12h, logout, token persistenti, rotazione HMAC e invalidazione.
- Distinguere sessione condivisa, personale e admin; nessuna decisione privilegiata basata su metadata modificabili dal client.
- Valutare audit/revoca immediata delle sessioni e rate limit per login.

### P3 — Pronostico Volante e audit amministrativo
- Test end-to-end due usi per partecipante/giornata, blocco dopo kickoff, +1 se segno 1X2 corretto.
- Verificare log amministrativo con valore precedente, nuovo valore, motivazione e timestamp.
- Preservare i pronostici esistenti e non alterare i punteggi storici.

### P4 — API-Football
- Completare il test autenticato sul progetto test senza esporre la chiave.
- Verificare cache 10 minuti, cooldown globale, 80 chiamate/giorno, fallback stale e reset UTC.
- Mappare ID squadre/competizioni e solo stati conclusi FT/AET/PEN.
- Importazione idempotente e nessuna modifica automatica ai pronostici.
- Solo dopo test e approvazione operativa, promuovere funzione e secrets a produzione.

### P5 — Distribuzione
- Collaudo responsive e accessibilità su entrambi gli iPhone.
- Backup/restore e rollback provati.
- Privacy, sicurezza e documentazione operativa prima della distribuzione pubblica.

## Regole di sicurezza
- Mai inserire API key, service key, codici Derby o token nel repository, nei documenti, nei backup pubblici o nei log.
- Non modificare dati applicativi di produzione durante migrazioni di sicurezza.
- Non fare merge con test rossi.
- Distinguere sempre codice, migration applicata, funzione deployata, Pages pubblicato e test su dispositivo.


## Stato aggiornato dopo PR #65

- Main: `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- PR #65 integrata: aggiornamento cache service worker da v44 a v45.
- CI main run: 51589316343, success sul commit `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- GitHub Pages run: 51589314295, success sul commit `bb0f3a3ca6432eca314d26c0a273054f6c1722c5`.
- Backup Actions: artifact 17769895485, ZIP sorgenti main, retention fino al 7 gennaio 2027.
- La PR #65 aggiorna anche i test che fissavano l'aspettativa v44; nessuna modifica a grafica, logica di punteggio o dati Supabase.

## Rischi e attività aperte riconfermate

- La PWA v45 può aggiornare i file statici installati al successivo ciclo service worker; il comportamento effettivo va ancora verificato su entrambi gli iPhone.
- Il popup Sync è centrato nel CSS e coperto da test browser, ma resta da confermare sui dispositivi fisici.
- Supabase production `derby-auth` v31 e test v74 hanno codice differente: NON distribuire la v74 in produzione senza revisione funzionale, segreti richiesti, CI, backup e collaudo.
- Supabase production non ha ancora `football-data`; la funzione resta solo in test. Nessuna chiamata API-Football live autenticata è stata eseguita.
- La sessione reale condivisa tra i due iPhone e la prova conflitti A↔B restano test manuali da eseguire.
