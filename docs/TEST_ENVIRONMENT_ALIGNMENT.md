# Allineamento Supabase TEST

**Data verifica:** 27 dicembre 2026  
**Repository:** `valerioserpe-svg/Il-Derby-di-Casa`  
**Main verificato:** `f6b0ef2e9d897c4e53e7280f102952f47bc97141`

## Progetto e perimetro

- TEST: `zpzoneiujrmffibwefwv` (`Il-derby-di-casa-test`), stato `ACTIVE_HEALTHY`.
- Produzione: `jnxwcjzmfnqkscmlwebk`; nessuna modifica effettuata.
- Configurazione locale `supabase/config.toml`: continua a puntare a produzione. Il deploy TEST è stato indirizzato esplicitamente al project ID TEST, senza cambiare la configurazione locale.

## Edge Functions

| Funzione | Versione TEST | Stato |
|---|---:|---|
| `derby-auth` | 75 | Attiva, file confrontati con main e identici |
| `football-data` | 4 | Attiva, distribuita da main con Big Balls |

Il deploy di `football-data` ha incluso esattamente:

- `index.ts`
- `bigballs.ts`
- `logic.ts`
- `test_helpers.ts`

La versione 4 non contiene più il vecchio provider API-Football. Non è stato eseguito alcun aggiornamento della funzione in produzione.

## Database TEST: snapshot read-only

Tabelle presenti nello schema `public`:

| Tabella | RLS | Righe osservate |
|---|---|---:|
| `derby_state` | attivo | 1 |
| `football_api_cache` | attivo | 0 |
| `football_api_usage` | attivo | 1 |
| `login_rate_limits` | attivo | 0 nello snapshot iniziale |

La riga `derby_state` presente nello snapshot aveva:

- `room_code = derby-casa-2627`;
- `updated_at = 2026-12-23 08:24:47 UTC`;
- zero partite in `md16`;
- zero righe in `albo`.

Questo dataset TEST non è una copia rappresentativa dell'archivio completo. Non sono stati copiati dati di produzione, aggiunti seed o modificati risultati.

## Privilegi e RPC

Verifiche SQL read-only:

- RLS attivo su tutte e quattro le tabelle.
- Nessuna policy pubblica sulle tabelle.
- `public.claim_login_attempt`: esecuzione negata ad `anon` e `authenticated`, concessa a `service_role`.
- `public.claim_football_api_request`: esecuzione negata ad `anon` e `authenticated`, concessa a `service_role`.

Le funzioni Edge usano il backend server-side; il browser non riceve privilegi di scrittura diretta sulle tabelle.

## Drift del registro migrazioni

Il registro migrazioni TEST e i nomi file attualmente presenti in Git non coincidono completamente.

Registro TEST osservato:

- `20261223203825 api_football_cache`
- `20261223210703 harden_football_quota`
- `20261224092512 restore_quota_rpc_public_service_role`
- `20261224092658 lock_derby_state_to_service_role`
- `20261224130511 restrict_rls_auto_enable_rpc_execution`
- `20261226204509 login_rate_limits`

File presenti in `supabase/migrations` su main:

- `20261223000100_api_football_cache.sql`
- `20261223000200_harden_football_quota.sql`
- `20261224092512_restore_quota_rpc_public_service_role.sql`
- `20261224092658_lock_derby_state_to_service_role.sql`
- `20261226000100_login_rate_limits.sql`

Il registro TEST include una voce `restrict_rls_auto_enable_rpc_execution` non presente nella cartella migrations di main; i timestamp dei primi due e dell'ultimo record differiscono dai prefissi dei file correnti. Le tabelle e le RPC richieste sono già presenti e i privilegi verificati risultano corretti.

**Decisione:** nessuna migrazione è stata riapplicata. Prima di un futuro cambiamento DDL va riconciliato il registro con la storia Git, ricostruendo la migration mancante e verificando i checksum/DDL effettivi. Non eseguire `supabase db push` alla cieca.

## Secrets e limiti del collaudo

Non sono stati letti o stampati valori di secrets. La distribuzione della funzione non prova che `BBS_API_KEY` sia presente o accettata dal provider. Un test di configurazione con sessione non valida può confermare soltanto che la funzione raggiunge il ramo di verifica sessione, non la validità della chiave upstream.

Per certificare Big Balls servono una sessione TEST valida e una richiesta autenticata di fixtures; il test deve verificare dieci partite e mantenere invariato il fingerprint di `derby_state`.

## Modifiche effettuate durante l'allineamento

- Distribuita solo `football-data` v4 nel progetto TEST.
- Nessuna migrazione SQL applicata.
- Nessuna modifica a `derby_state`, cache o quota.
- Nessun deploy o aggiornamento in produzione.


## Diagnostica backend HTTP TEST (27 dicembre 2026)

Una smoke request HTTP effettiva, con codici deliberatamente errati e sessione non valida, ha restituito:

| Flusso | HTTP | Interpretazione |
|---|---:|---|
| Login condiviso | 401 | Il codice errato viene rifiutato dal flusso configurato |
| `participant_login` Valerio | 503 | Flusso personale disabilitato, coerente con la scelta di un solo codice condiviso |
| `participant_login` Clarissa | 503 | Flusso personale disabilitato, coerente con la scelta di un solo codice condiviso |
| Login amministratore | 503 | `DERBY_ADMIN_CODE` non risulta configurato nel progetto TEST |
| `football-data` con sessione non valida | 503 | Configurazione server Big Balls incompleta; il controllo non ha raggiunto il provider |

Per `football-data`, la funzione richiede `BBS_API_KEY`, `DERBY_SESSION_SECRET`, `SUPABASE_URL` e una service key server-side. Il login condiviso conferma che i secrets comuni di autenticazione sono presenti; la causa più probabile del 503 è quindi `BBS_API_KEY` mancante, ma il valore non è stato letto e la presenza non è dimostrabile dal solo status HTTP.

La diagnostica non ha eseguito login validi, non ha invocato Big Balls e non ha scritto su `derby_state`. Le richieste errate aggiornano soltanto il contatore tecnico `login_rate_limits`.

## Azioni necessarie per completare il collaudo live

Configurare nel progetto TEST, esclusivamente da Supabase Dashboard > Edge Functions > Secrets:

- `DERBY_ADMIN_CODE`: codice amministratore TEST separato dal codice condiviso.
- `BBS_API_KEY`: chiave privata del provider Big Balls.

Non inserire i valori nel repository o in chat. Dopo la configurazione, eseguire un login amministrativo positivo e una richiesta fixtures autenticata su un turno completo, verificando dieci partite e l'invarianza di `derby_state.updated_at`.

Il progetto ChatGPT collegato non espone un'azione per creare o aggiornare Edge Function Secrets; per questo i due secrets non sono stati impostati automaticamente. Il test backend automatico è ora opt-in per evitare che ogni PR accumuli tentativi nel rate limiter.


## Addendum — 27 dicembre 2026, 12:15 UTC

- PR #126 è stata integrata in `main` con squash commit `6093ef5fbac7b8ce6463a7f8ad502a1bbe212398`.
- In `test/app.js` le chiavi sessionStorage della schermata celebrativa sono state rinominate con namespace TEST, evitando interferenze tra `/` e `/test/` sullo stesso origin.
- In `test/index.html` Sentry usa `environment: test`, isolando la telemetria della copia TEST.
- CI run #640 della PR: success.
- Nessun deploy o cambiamento a Supabase produzione è stato eseguito da questa correzione.
- La verifica diretta del database TEST del 27/12 mostra ancora `derby_state.updated_at = 2026-12-27 10:07:28.931+00`, `md16` vuoto e `albo` vuoto. La lettura è stata read-only; non sono stati aggiunti seed o modificati dati.
- Le Edge Functions TEST risultano `derby-auth` v78 e `football-data` v7. I log consultati mostrano richieste a `derby-auth` con risposta HTTP 200 al livello Edge, ma questo non certifica un login applicativo valido né l'autenticazione Big Balls.
- Restano da eseguire il login admin positivo, il round-trip fixtures Big Balls autenticato con 10 partite e verifica invarianza di `derby_state`, e il restore su dataset sintetico isolato. Non sostituire tali prove con test unitari o richieste anonime.
