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


## Verifica di riallineamento — 27 dicembre 2026, dopo PR #127

Questo addendum prevale sui numeri di versione e sugli snapshot più vecchi riportati sopra.

### Repository e CI

- Main al momento dell'audit: 5b13f337057797743ecfa7e0817fafbb80cfb773.
- PR #127 è merged in main al commit squash 92bd5cd3daff3c7aa2a0ce3cf5f95f553dba40d8.
- CI run #648 sul merge: **success**.
- CI run #649 sull'aggiornamento documentale: **success**.
- In entrambe la diagnostica backend live è rimasta skipped perché workflow-dispatch opt-in.

### Edge Functions e ambienti

| Ambiente | Progetto | Stato progetto | derby-auth | football-data |
|---|---|---|---:|---:|
| TEST | zpzoneiujrmffibwefwv | ACTIVE_HEALTHY | v79 ACTIVE | v9 ACTIVE |
| Produzione | jnxwcjzmfnqkscmlwebk | ACTIVE_HEALTHY | v34 ACTIVE | v10 ACTIVE |

Non è stato effettuato alcun deploy su produzione. Nessuna migration è stata applicata durante questo controllo.

### Database TEST — sola lettura

- public.derby_state: una riga, updated_at = 2026-12-27 10:07:28.931+00, payload JSON di 440 byte.
- public.football_api_cache: 0 righe.
- public.football_api_usage: una riga, contatore giornaliero 3, ultimo claim 2026-12-27 12:22:32.700988+00.
- public.login_rate_limits: 59 righe. Sono contatori tecnici; i fingerprint non sono stati letti né esportati.
- Il contatore provider a 3 e la cache vuota non dimostrano una risposta Big Balls riuscita. Non abbiamo attribuito quei claim a un test live specifico.
- Il fingerprint completo di derby_state non è stato calcolato in questa verifica; è stato verificato solo timestamp e dimensione.

### ACL, RPC e RLS

Verifiche SQL read-only:
- RLS attivo su derby_state, football_api_cache, football_api_usage, login_rate_limits.
- anon e authenticated non hanno privilegi diretti sulle quattro tabelle.
- service_role ha i privilegi necessari su derby_state, football_api_cache, football_api_usage.
- login_rate_limits non concede accesso diretto a service_role; la gestione passa dalla funzione SECURITY DEFINER claim_login_attempt.
- claim_login_attempt e claim_football_api_request negano EXECUTE ad anon e authenticated e lo concedono a service_role.
- L'advisor Supabase segnala come informativi RLS enabled / no policy sulle quattro tabelle. È coerente con l'accesso server-side previsto; non aggiungere policy pubbliche per silenziare il lint.
- È segnalato un indice non usato su football_api_cache.expires_at; non rimuoverlo senza misure reali.

### Migration history

Resta il drift documentato tra il registro TEST e i file versionati in supabase/migrations, inclusa la voce restrict_rls_auto_enable_rpc_execution non rappresentata da un file corrispondente su main. Nessun DDL è stato eseguito. Prima di ogni futuro schema change, ricostruire la migrazione mancante e riconciliare il registro; non eseguire db push alla cieca.

### Limiti dei collaudi live

- I secrets BBS_API_KEY e DERBY_ADMIN_CODE sono stati dichiarati configurati dall'utente in TEST; i valori non sono stati letti.
- Non è stato eseguito un login admin valido.
- Non è stata eseguita una richiesta fixtures autenticata con risposta completa dal provider.
- Il dataset TEST non è rappresentativo per un recovery storico; non è stato eseguito restore.
- Un tentativo di interrogare i log con una tabella non disponibile è stato scartato; non è prova di assenza di errori nei log.

**Conclusione:** TEST e produzione sono entrambi attivi e con RLS/RPC ACL coerenti. La parte automatizzata è verde. La certificazione live e il riallineamento migration history sono ancora aperti. Nessun dato di gara o record derby_state è stato modificato.

## Migration ledger reconciliation — 27 dicembre 2026, verifica read-only

La migrazione TEST `20261224130511 restrict_rls_auto_enable_rpc_execution` era presente nel registro Supabase ma mancava come file nel repository. Il testo SQL è stato recuperato direttamente da `supabase_migrations.schema_migrations.statements` in sola lettura e confrontato con lo stato effettivo del database.

Il file ripristinato in Git è:

`supabase/migrations/20261224130511_restrict_rls_auto_enable_rpc_execution.sql`

Contenuto verificato:
- revoca `EXECUTE` su `public.rls_auto_enable()` a `PUBLIC`, `anon` e `authenticated`;
- non rimuove né disabilita l'event trigger `ensure_rls`.

Verifica TEST read-only del 27/12:
- `public.rls_auto_enable()` esiste ed è `SECURITY DEFINER`;
- ACL effettiva: solo il proprietario `postgres` dispone di `EXECUTE`;
- `anon` e `authenticated` non possono eseguirla;
- event trigger `ensure_rls`, evento `ddl_command_end`, risulta attivo (`O`).

**Nessuna migrazione è stata applicata**: il record versione `20261224130511` era già nel ledger TEST. Il ripristino è esclusivamente nel controllo versione. Non eseguire `db push` per forzare l'applicazione di una migrazione già registrata.
