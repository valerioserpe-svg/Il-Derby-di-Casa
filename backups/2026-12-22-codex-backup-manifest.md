# Backup manifest — 22 dicembre 2026

Questo manifest identifica lo snapshot del branch Codex. Non contiene secrets né dati Supabase.

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`
- Branch: `integration/unificazione-codex`
- Data: 2026-12-22
- Snapshot: file tracciati GitHub elencati sotto; ogni SHA è il blob SHA del file nella revisione esaminata durante la preparazione del backup.
- `main` e il progetto Supabase di produzione non sono stati modificati da questa attività.

| `README.md` (allineato al branch Codex) | `675376c43b3e5b1291bd8a6ca5b7b92626b4418d` |

## File applicativi verificati

| File | Blob SHA |
|---|---|
| `index.html` | `b594863e86aa7c3f8906d17b2e1cdd4995af0573` |
| `style.css` | `df7a15792a3d64d6c58d79bb35085d343ab1a955` |
| `app.js` | `3cff62d8225cdeb4068fe448166ace35393fc71a` |
| `rules.js` | `7d880c83e7320cf8180a03073d3be68161829893` |
| `sync.js` | `c4b4053516e7885a501d7ea51cf472830d151be3` |
| `config.js` | `967a472f439ee29b1fc6661f1fc83394b05625f1` |
| `service-worker.js` | `957849ca88024a079b37801853235d31bb6be9e1` |
| `supabase/functions/derby-auth/index.ts` | `6ddc757b63c6e1f6bd56fabe5bee379e8f96c5a3` |
| `supabase/functions/derby-auth/README.md` | `b0e392ea82187469c6e5c2e49078bba501f5422c` |
| `.github/workflows/integration-checks.yml` | `a5abea5295df9fe3e41c0a417eed40c8935cd1d9` |

## Test presenti nello snapshot

- `tests/day-close-volante.test.cjs`
- `tests/own-goals.test.cjs`
- `tests/volante.test.cjs`

## Nota sul contenuto

È un manifest di ripristino verificabile, non un archivio ZIP autonomo. I file elencati vanno recuperati dal branch indicato alla revisione Git corrispondente. Non include file ignorati da Git, secrets, dati locali dei dispositivi o dati Supabase.
