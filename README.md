# Il-Derby-di-Casa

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
