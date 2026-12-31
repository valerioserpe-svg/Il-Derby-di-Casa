> **Archivio storico — direttiva del 31/12/2026.** La proposta #202 è superata nel layout dalla #209 (pronostico compatto a tendina) e dalla #210. Restano validi i requisiti di accessibilità, sicurezza e collaudo; non è una direttiva per modifiche non più concordate. Il testo sottostante è conservato per tracciabilità.

# Direttiva UIX Schedina — 31/12/2026

**Fonte:** Direttiva Operativa – Reparto Grafica/UIX, “Schedina · Completamento card partita e inserimento pronostico”, v1.0, 31/12/2026.  
**Scadenza:** 02/01/2027.  
**Priorità:** P0 per input, stati, responsive e accessibilità; P1 per identità partita e coerenza; P2 per micro-interazioni.

## Mandato

Completare e rendere effettivamente visibile nella build web e nella PWA la UI Schedina già avviata. La presenza di CSS o markup nel repository non equivale a implementazione verificata: occorre controllare il rendering reale nella build integrata e nella PWA installata/aggiornata.

## Specifica approvata

- Card navy profonda, bordo e raggio moderati, separatore sottile.
- Testata con competizione, data/ora e stato.
- Area squadre con stemmi non deformati, nomi leggibili e VS centrale.
- Righe pronostico verde scuro, nome partecipante, controlli circolari − / + e valore numerico ben leggibile.
- Su schermi stretti ridurre prima gli spazi decorativi; non comprimere controlli o nascondere le squadre.
- Riutilizzare palette, tipografia, card e componenti approvati del Design System; nessun redesign estraneo.

## Requisiti P0 e criteri di accettazione

### Input pronostico
- Controlli − / valore / + per entrambe le squadre, con distinzione chiara casa/trasferta.
- Valori sempre leggibili e feedback immediato.
- Ogni pulsante con nome accessibile specifico (es. “Aumenta gol Cagliari”).
- Non cambiare logica di punteggio, regole di pronostico o finestre di modifica.

### Stati
Rendere espliciti esclusivamente gli stati realmente supportati dall'app:
- In programma: modificabilità secondo le regole esistenti.
- Salvataggio: feedback evidente e prevenzione di tap ripetuti/doppi invii.
- Salvato: conferma discreta, valore persistente e visibile.
- Errore: messaggio comprensibile e possibilità di riprovare, senza falso successo.
- Chiuso/non modificabile: controlli disabilitati con spiegazione.
- Offline: stato esplicito; non promettere sincronizzazione non confermata da Sviluppo.

### Responsive e accessibilità
Preview e test a 320, 360, 375, 390 e 430 CSS px, portrait e landscape; zoom 200%; focus visibile; ordine tastiera; contrasto; reduced motion; target touch almeno 44×44 CSS px; nessun overflow.
Verificare su Safari iOS che i campi numerici editabili abbiano font calcolato almeno 16px.

## Piano entro il 02/01

- **31/12:** audit dell'implementazione già presente; verificare markup, CSS effettivamente caricato, ordine/cascade, asset e cache/service worker. Identificare perché la UI approvata non risulta visibile nel sito/PWA. Documentare screenshot e baseline.
- **01/01:** correggere il collegamento/ordine degli asset o i difetti UIX individuati; preview e test responsive/accessibilità; review con Sviluppo. Nessuna modifica alle regole applicative.
- **02/01:** collaudo congiunto sulla build candidata, sia sito sia PWA aggiornata/installata; verificare aggiornamento cache e screenshot reali. Niente redesign ampio a ridosso del rilascio.

## Deliverable

1. Preview della card e della riga pronostico.
2. Specifica degli stati supportati e dei messaggi.
3. Token/componenti riutilizzati.
4. Annotazioni responsive e label accessibili.
5. Report con viewport, screenshot, esito sito/PWA e difetti residui.

## Vincoli

Non modificare logica punteggio, regole pronostico, finestre di modifica o badge. Non inventare stati applicativi. Non cambiare asset identitari non approvati. Mockup e presenza di codice non equivalgono a completamento: la chiusura richiede verifica nella build integrata.

## Report reparto — nove sezioni obbligatorie

1. Attività.
2. Risultati (proposte vs implementazioni).
3. Modifiche (apportate/progettate).
4. Impatto sugli altri reparti.
5. Criticità.
6. Decisioni richieste.
7. Documentazione.
8. Prossimi passi.
9. Stato finale: Proposto / Analizzato / Approvato / Implementato / Verificato / Rilasciato.

## Baseline tecnica da verificare

Nel repository risultano già presenti selettori Schedina in `style.css` (tra cui `.match-card`, `#tab-schedina`, `.match-teams`, `.goal-stepper`) e il contenitore `#matches-list` in `index.html`. Questo indica lavoro preesistente, ma non dimostra che la versione approvata venga caricata o resa visibile. Prima di riscrivere componenti, confrontare CSS/markup/runtime, asset effettivi e versione PWA/service worker.

