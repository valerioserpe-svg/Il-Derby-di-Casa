# Allineamento Supabase TEST — aggiornamento 27 dicembre 2026

**Repository:** `valerioserpe-svg/Il-Derby-di-Casa`  
**Main:** `c4e9a295e16ef22701054a6df08a67ab8f2f7cfa`  
**Test project:** `zpzoneiujrmffibwefwv` (`Il-derby-di-casa-test`) — `ACTIVE_HEALTHY`  
**Production project:** `jnxwcjzmfnqkscmlwebk` — nessuna modifica in questo checkpoint.

## Edge Functions osservate

| Funzione | Versione | Stato |
|---|---:|---|
| `derby-auth` | 78 | ACTIVE |
| `football-data` | 7 | ACTIVE |

La versione corrente di `football-data` contiene `index.ts`, `logic.ts`, `bigballs.ts`, `test_helpers.ts`; il provider implementato è Big Balls Sports Data. La funzione richiede `BBS_API_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e una service key server-side. Il browser non chiama direttamente il provider.

## Secrets configurati manualmente nella Dashboard TEST

L'utente ha confermato il 27/12 di aver generato su Big Balls una nuova API key con scope `read:matches` e `read:odds`, e di averla copiata nel secret `BBS_API_KEY`. Ha inoltre confermato la creazione del secret `DERBY_ADMIN_CODE`.

Valori mai letti, esportati o memorizzati nel repository.

La presenza di un secret nella Dashboard prova la registrazione, non la sua validità presso il provider né la compatibilità della chiave con il piano Big Balls.

## Database TEST — verifica read-only

Query eseguita dopo gli aggiornamenti di configurazione:
- `room_code = derby-casa-2627`
- `updated_at = 2026-12-23 08:24:47.03249+00`
- `md16_count = 0`
- `albo_count = 0`
- `supercoppa.closedAt = null`

Nessuna scrittura a `derby_state`, nessun seed, nessuna migrazione e nessun ripristino sono stati eseguiti. Il dataset TEST non è rappresentativo dello storico di gara e non è idoneo per certificare un restore completo.

## Verifica delle richieste autentiche

La ricerca dei log Edge disponibili restituisce soltanto richieste del 26/12 relative alle versioni precedenti v75/v4, effettuate prima che l'utente configurasse i due secrets. Non è stato osservato un login admin valido né un round-trip Big Balls dopo l'aggiornamento dei secrets.

Di conseguenza:
- configurazione secret presente: confermata dall'utente nella Dashboard;
- login admin positivo: NON ancora verificato;
- autenticazione valida di una sessione Derby per il servizio calcio: NON ancora verificata;
- validità della BBS_API_KEY presso Big Balls: NON ancora verificata;
- risposta live di un round completo da dieci partite: NON ancora verificata;
- consumo/cache/quota del provider: NON ancora verificati.

Non chiamare queste voci "passed" sulla base di unit test o della sola presenza dei secrets.

## Criteri del collaudo live

Quando viene eseguito dall'app TEST con una sessione valida:
1. verificare login amministratore positivo;
2. effettuare una singola richiesta `fixtures` autenticata su `Regular Season - N` per un turno rappresentativo;
3. verificare `provider = Big Balls Sports Data`, dieci fixture, ID sorgente distinti, squadre, kickoff e stati;
4. verificare la cache e la quota con letture successive;
5. confrontare `derby_state.updated_at` e fingerprint prima/dopo: devono restare invariati.

La funzione non deve scrivere i risultati provider in `derby_state`; la richiesta serve solo a popolare la cache provider.

## Migrazioni

Resta documentato un drift tra il migration history di TEST e i nomi file correnti in Git. Nessuna migration è stata applicata durante l'allineamento. Non eseguire `supabase db push` alla cieca; riconciliare prima la voce legacy `restrict_rls_auto_enable_rpc_execution` e i prefissi temporali.

## Produzione

Non sono stati modificati secrets, Edge Functions, migrazioni, dati o configurazioni del progetto produzione.
