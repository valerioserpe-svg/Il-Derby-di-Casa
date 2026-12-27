# Chiusura roadmap tecnica — 27 dicembre 2026

## Stato generale

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Main: `c4e9a295e16ef22701054a6df08a67ab8f2f7cfa`
- Run #631: success; run #633 (documentazione PR #123): success.
- PR aperte: 0; issue aperte: 0 al termine del checkpoint.
- Supabase TEST: `zpzoneiujrmffibwefwv`, ACTIVE_HEALTHY.
- Nessun deploy o intervento sui dati di produzione.

## Sei cantieri

| Cantiere | Stato |
|---|---|
| Big Balls | Implementazione e secret TEST predisposti; risposta live e round da 10 fixture da certificare |
| Autenticazione | Implementazione e test automatici superati; login amministratore positivo da certificare |
| PWA | Completato: Tailwind 3.4.17 locale, font locali, SW v58, test offline e aggiornamento |
| Schedina e zoom | Completato: test browser dieci partite, viewport mobile e zoom |
| Direzione visuale | Consolidata in `docs/UI_DIRECTION.md` |
| Storico, Supercoppa e sync | Test automatici superati; restore reale da un backup rappresentativo ancora da provare |

## Configurazione TEST

L'utente ha confermato di aver:
- generato una chiave Big Balls con scope `read:matches` e `read:odds`;
- salvato la chiave come `BBS_API_KEY`;
- creato il secret `DERBY_ADMIN_CODE`.

Non è stato osservato un login admin positivo né una chiamata fixtures completata dopo il salvataggio. La CI #631 e #633 valida build, sintassi, browser, test automatici Node/Deno, normalizzazione Big Balls e tipi Edge Function, ma la diagnostica backend live è opt-in e risulta skipped.

## Integrità database

Snapshot TEST letto in sola lettura:
- updated_at: `2026-12-23 08:24:47.03249+00`
- giornata 16: 0 match
- albo: 0 righe
- Supercoppa: non chiusa.

Nessun dato di gara modificato. TEST non ha un archivio rappresentativo: non dichiarare collaudato il restore end-to-end.

## Criteri residui per chiusura dei live test

1. App TEST: login admin valido.
2. App TEST: sessione Derby valida e richiesta Big Balls `Regular Season - N`.
3. Risposta con esattamente dieci fixture e provider atteso.
4. Verifica cache/quota e invarianza di `derby_state.updated_at`.
5. Restore da backup verificato in un progetto TEST isolato con dati sintetici o backup espressamente autorizzato.

Queste verifiche non sono state sostituite da richieste anonime o da unit test.

## MagicPath

Al 27/12/2026 la quota MagicPath External Agent API risulta esaurita: 50/50 chiamate utilizzate, senza reset temporale indicato. Non è stato possibile aggiornare il canvas esistente. Nessun progetto duplicato è stato creato. Il contenuto di questa roadmap è mantenuto nel repository fino al ripristino della quota.

