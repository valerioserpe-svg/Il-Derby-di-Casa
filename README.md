# Il-Derby-di-Casa

## Checklist obbligatoria prima di ogni merge su `main`

Prima di approvare o unire una Pull Request, completare tutti e tre i controlli:

1. **Cache PWA (solo se cambia il frontend).** Se la modifica interessa `index.html`, CSS, JavaScript frontend, manifest, icone o altri asset serviti dalla PWA, incrementare `cacheName` in `service-worker.js` (ad esempio da `v19` a `v20`). Non incrementare la cache per modifiche esclusivamente documentali o backend che non cambiano gli asset frontend.
2. **Controlli automatici.** Eseguire gli stessi controlli della workflow `.github/workflows/integration-checks.yml`:
   ```bash
   node --check app.js
   node --check sync.js
   node --check rules.js
   node --test tests/*.test.cjs
   deno check --no-lock supabase/functions/derby-auth/index.ts
   ```
   La Pull Request non va unita se uno dei controlli fallisce. Se una modifica non riguarda la Edge Function, il controllo Deno resta comunque parte della verifica completa.
3. **Collaudo sui due iPhone.** Dopo il deploy GitHub Pages, verificare su entrambi i dispositivi che la PWA si aggiorni e che le schermate/funzioni interessate funzionino. Per modifiche alla sincronizzazione, verificare anche uno scambio di modifica in entrambe le direzioni. Non cancellare dati locali o intervenire su Supabase per risolvere un problema di cache senza prima averne individuato la causa.

**Regola di sicurezza:** non unire modifiche che coinvolgono dati, autenticazione o sincronizzazione senza test mirati e senza preservare lo stato esistente. Annotare nella Pull Request l'esito dei tre controlli.

---

## Branch di integrazione

Questa versione è in lavorazione sul branch `integrazione-restyling-dicembre-2026`. Non è la versione pubblicata.

### Funzionalità collegate
- Autogol separati dai marcatori regolari.
- Pronostico Volante con due utilizzi per partecipante e giornata; +1 punto se il segno 1X2 finale è corretto.
- Registrazione lato server di utilizzi e timestamp.
- Correzioni amministrative con valore precedente, nuovo valore, motivo e timestamp.
- Conservazione lato server dei registri volante e correzioni durante i normali salvataggi.
- Sezione Coppe e Sfide.

### Configurazione Supabase ancora necessaria
Aggiungere i secrets personali e amministrativi descritti in `supabase/functions/derby-auth/README.md`. Non committare valori di secrets e non distribuirli nel frontend.

### Test automatici
La workflow `.github/workflows/integration-checks.yml` controlla sintassi JavaScript, test di regressione e tipo della Edge Function.

### Limiti prima del rilascio
- La Edge Function non è stata distribuita.
- Nessun dato del progetto Supabase live è stato modificato.
- I test end-to-end con due accessi reali e i test su iPhone/desktop sono ancora da eseguire.
- Le correzioni amministrative attualmente riguardano la giornata attiva; le giornate storiche restano immutabili.
- La nuova UI richiede una verifica browser completa prima di essere promossa a `main`.
