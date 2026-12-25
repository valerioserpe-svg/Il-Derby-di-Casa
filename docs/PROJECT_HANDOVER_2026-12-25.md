# Il Derby di Casa — handover operativo
**Aggiornato:** 25 dicembre 2026  
**Main:** `6be4113fbe652828d071fb4a6fb4268f0b0c2b5f`  
**Rilascio:** PR #74, PWA v48

## Cosa è stato completato
- Nuova icona premium pubblicata: `icon.svg`, `apple-touch-icon.png`, favicon, manifest.
- Service worker v48 e precache aggiornato.
- CI, smoke test Chromium, test Node/Deno e GitHub Pages: tutti verdi.
- Backup sorgenti prodotto da GitHub Actions: artifact `17817808466`.

## Cosa preservare
- Punteggi storici, Albo d'Oro, G16 e risultati manuali.
- `rules.js` e `DerbyRules.legacyCalcMatch`: non sostituire con `calcMatch` senza approvazione esplicita del cambio di criterio.
- Sync bidirezionale, gestione conflitti, sessioni e audit.
- UI principale su `main`: contiene fix successivi al ramo Codex, inclusi stato Cloud, navigazione attiva, collegamento Classifica → Albo e protezione dei risultati già compilati.

## Codex: evitare merge integrale
`integration/unificazione-codex` è divergente (16 avanti / 15 indietro). Le differenze del ramo sono in parte più vecchie della main attuale. Le funzionalità Codex sono già integrate in main tramite il runtime modulare e l'adapter legacy. Confrontare e portare solo modifiche isolate che superino test e revisione.

## API-Football
- Frontend e client autenticato sono in main.
- Edge Function versionata in `supabase/functions/football-data/`.
- Progetto test `zpzoneiujrmffibwefwv`: funzione v3 attiva.
- Progetto produzione `jnxwcjzmfnqkscmlwebk`: migration presenti, funzione `football-data` non ancora distribuita.
- Sorgente funzione test v3 confrontato con `index.ts` e `logic.ts` del repository: corrispondenza esatta.
- Log test ultime 24h: nessuna invocazione Edge Function; manca quindi la prova live del provider.
- Verificare in produzione la presenza dei secrets `API_FOOTBALL_KEY` e `DERBY_SESSION_SECRET` senza leggerne o condividerne i valori. Il segreto HMAC deve essere lo stesso usato da `derby-auth` nel progetto.

## Supabase audit
- Entrambi i progetti sono ACTIVE_HEALTHY.
- RLS attivo senza policy su `derby_state`, `football_api_cache`, `football_api_usage`: mantenere l'accesso server-only, non aggiungere policy pubbliche.
- Un indice `football_api_cache_expires_at_idx` risulta non usato: non rimuovere senza misure successive al traffico reale.
- Production `derby-auth` v31, test v74: non allineate; non sostituire la funzione auth come parte del deploy football-data.

## Sequenza prossima
1. Verifica secrets produzione (solo nomi, mai valori).
2. Deploy `football-data` su produzione.
3. Smoke test autenticato API-Football e controllo log.
4. Test di non-sovrascrittura dei risultati manuali, quota, cache e fallback.
5. Verifica PWA su entrambi gli iPhone; per l'icona vecchia, rimuovere e reinstallare la PWA.
6. Aggiornare backup e handover dopo il rilascio live.

## Stato finale atteso
Punteggi storici intatti, sync stabile, API-Football attiva e verificata in produzione, PWA v48 installata e navigazione corretta su entrambi gli iPhone.
