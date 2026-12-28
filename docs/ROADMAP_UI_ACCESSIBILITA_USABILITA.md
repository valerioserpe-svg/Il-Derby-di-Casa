# Roadmap grafica, accessibilità e usabilità

**Ambito:** solo frontend, interfaccia, presentazione e testi visibili all'utente.  
**Riferimento:** `main`, 28 dicembre 2026.  
**Obiettivo:** un'interfaccia coerente, leggibile e semplice da usare su smartphone, tablet e desktop.

## Perimetro non negoziabile

Sono ammessi interventi su HTML di presentazione, CSS, componenti visuali, microcopy, markup accessibile e test frontend/browser.

Sono esclusi: database e migrazioni, tabelle e policy Supabase, Edge Functions, autenticazione, sessioni, servizi dati, API, sincronizzazione, integrazione BigBalls, calcolo punteggi, blocchi orari, chiusura giornate, logiche di competizione e persistenza. Se un miglioramento dipende da uno di questi elementi, va documentato come dipendenza esterna senza modificarlo.

Ogni modifica deve preservare `test/` e gli ambienti separati. Quando si cambia un asset precacheato va aggiornata la versione del Service Worker produzione e quella TEST; i relativi test devono descrivere la transizione reale fra versione precedente e nuova.

## Stato iniziale e criterio di rilascio

- Il layout responsive della navigazione è stato corretto in `b68e1d8`.
- Il deploy GitHub Pages relativo al commit è riuscito.
- La suite d'integrazione relativa allo stesso commit è fallita nello smoke test browser precedente; non si considera quindi verificata la navigazione su tutti i viewport.
- La causa evidenziata dal precedente smoke test era il posizionamento fuori viewport di Tornei nel layout desktop.

**Regola di rilascio:** nessuna fase è conclusa solo perché il commit è presente su `main`. Servono test browser superati, suite automatica verde e Pages pubblicato per il commit esatto. I test backend esistenti possono continuare a essere eseguiti dalla pipeline, ma non vanno modificati per alterare il comportamento backend.

## Fasi e priorità

### P0 — Stabilità della navigazione (bloccante)
**Scopo:** garantire che le sei destinazioni principali siano sempre raggiungibili.

Attività:
- Verificare che ogni pulsante della barra conduca alla sezione corretta.
- Verificare click su icona SVG, testo, spazio interno e tap touch.
- Verificare che esista una sola destinazione attiva e che lo stato attivo sia visibile e comunicato con `aria-current`.
- Separare con regole esplicite il layout mobile dal layout desktop; niente traslazioni o max-width mobili ereditati su desktop.
- Verificare che i pannelli inattivi siano realmente nascosti e non intercettino focus o tocchi.
- Controllare sovrapposizioni con header, contenuto, toast, dialog e safe area.

Accettazione:
- Test Playwright per tutte e sei le destinazioni a 320, 360, 390, 430, 768, 1024 e 1440 px.
- Per ogni viewport, bounding box della barra e dei pulsanti interamente nel viewport.
- Click su icone SVG e label con esito corretto.
- Nessun errore JavaScript e nessun overflow orizzontale non intenzionale.
- Test esistente Supercoppa/browser verde.

### P1 — Accessibilità WCAG 2.2 AA
**Scopo:** rendere le schermate fruibili anche senza mouse e con tecnologie assistive.

Attività:
- Struttura semantica: landmark, un titolo principale, gerarchia coerente degli heading.
- Link di salto al contenuto e ordine di tabulazione logico.
- `aria-label` solo dove serve; preferire nome visibile e markup nativo.
- Stati di tab, pulsanti e dialog esposti correttamente a screen reader.
- Focus visibile e mai coperto da barra o header.
- Campi con label persistente, istruzioni ed errori associati.
- Toast e aggiornamenti dinamici annunciati senza sovraccaricare lo screen reader.
- Contrasto testo/sfondo almeno 4.5:1 per testo normale e 3:1 per testo grande e componenti UI.
- Target touch almeno 24×24 CSS px secondo WCAG 2.2 AA, con obiettivo progettuale 44×44 px per i controlli primari.
- Zoom al 200% e reflow a 320 CSS px.
- Rispetto di `prefers-reduced-motion`.

Accettazione:
- Audit automatico con axe o equivalente, senza nuove violazioni critical/serious.
- Passaggio manuale con tastiera, VoiceOver su iOS e almeno un lettore schermo desktop.
- Nessun focus intrappolato fuori dai dialog; Escape e ritorno del focus coerenti.

### P2 — Responsive, leggibilità e densità informativa
**Scopo:** eliminare sovrapposizioni e ridurre lo sforzo di lettura.

Attività:
- Matrice viewport 320/360/375/390/430/768/1024/1440 px.
- Verifica orientamento portrait/landscape, safe area e zoom.
- Riduzione di righe troppo dense, etichette troncate e card con altezze incoerenti.
- Controlli numerici della Schedina facili da usare con una mano.
- Separazione visiva chiara di Valerio, Clarissa e risultato reale senza affidarsi solo al colore.
- Spaziatura e dimensioni tipografiche coerenti.

Accettazione:
- Nessun overflow orizzontale non intenzionale.
- Nessun controllo essenziale coperto dalla barra inferiore.
- Campi editabili a 16 px o più su iOS.
- Contenuto utilizzabile a zoom 200%.

### P3 — Design system e coerenza visiva
**Scopo:** consolidare la direzione grafica già approvata, senza creare un secondo tema.

Attività:
- Inventario dei token colore, spaziatura, tipografia, raggi e ombre.
- Unificazione di card, badge, pulsanti, input, stati disabled/pressed/focus/loading.
- Allineamento di Home/Classifica, Schedina, Albo d'Oro, Tornei/Supercoppa, Serie A e Regole.
- Miglioramento della gerarchia visiva e delle CTA.
- Verifica dei contrasti reali anche su superfici navy e immagini.
- Rifiniture progressive, una sezione per volta.

Accettazione:
- Nessun token duplicato senza motivazione.
- Nessun colore semanticamente significativo usato come sola indicazione.
- Screenshot di confronto prima/dopo per ogni schermata rilevante.

### P4 — Revisione editoriale HumanWriting
**Scopo:** rendere i testi chiari, coerenti e naturali in italiano.

Principi:
- Tono sportivo, diretto, familiare e sobrio.
- Verbi concreti e istruzioni che dicono cosa succede.
- Una terminologia coerente per giornata, turno, pronostico, risultato, chiusura e bonus.
- Distinguere chiaramente azioni irreversibili, conferme e annullamenti.
- Evitare tecnicismi, frasi burocratiche e messaggi vaghi.
- Non cambiare mai il significato delle regole o promettere azioni non avvenute.

Consegne:
- Inventario di tutti i testi visibili: etichette, CTA, placeholder, dialog, toast, errori, stati vuoti, istruzioni e onboarding.
- Glossario di prodotto approvato.
- Tabella testo attuale → proposta → motivazione → posizione.
- Revisione di ITA, punteggiatura, maiuscole, apostrofi, date/orari e nomi competizioni.
- Verifica che il copy TEST resti allineato al copy produzione, salvo etichette esplicite di ambiente TEST.

### P5 — Feedback, modali e flussi di uso
**Scopo:** rendere chiaro cosa è successo e quale azione è disponibile.

Attività:
- Feedback coerente per salvataggio, caricamento, errore, conferma e stato offline.
- Dialog con titolo, descrizione, azione primaria e annullamento chiari.
- Prevenire doppio tap e invii ripetuti solo lato interfaccia senza alterare la logica di persistenza.
- Stati vuoti con spiegazione e prossima azione utile.
- Conferme contestuali prima di azioni distruttive.

Accettazione:
- Tutte le azioni principali hanno feedback visibile e accessibile.
- Il testo del pulsante descrive l'azione effettiva.
- Focus gestito correttamente all'apertura e chiusura dei dialog.

### P6 — PWA e qualità percepita
**Scopo:** mantenere l'esperienza aggiornata, veloce e leggibile anche in modalità installata.

Attività:
- Verifica cache e aggiornamento asset statici dopo ogni release frontend.
- Controllo icone, manifest, splash, safe area e display standalone.
- Immagini e font locali ottimizzati; niente dipendenze visuali essenziali solo online.
- Animazioni contenute e disattivabili.
- Prevenire layout shift con dimensioni riservate per immagini e componenti.

Accettazione:
- Test PWA online/offline e aggiornamento cache.
- Nessun asset visuale fondamentale mancante nella cache.
- Navigazione e layout coerenti in browser e modalità installata.

### P7 — Collaudo finale e manutenzione
**Scopo:** impedire regressioni nelle future modifiche grafiche.

Attività:
- Suite browser completa per sei sezioni e principali dialog.
- Screenshot test sulle viewport chiave.
- Keyboard walkthrough e audit screen reader.
- Test PWA offline e cache.
- Test di confronto produzione/TEST sui file visuali.
- Checklist obbligatoria prima del merge.

Accettazione finale:
- CI verde sul commit candidato.
- Pages pubblicato sullo stesso SHA.
- Report di collaudo con viewport, esiti, difetti residui e link ai run.
- Nessuna modifica fuori perimetro.

## Metodo di lavoro

1. Un intervento piccolo e circoscritto per commit.
2. Prima si legge il componente e i test esistenti; poi si modifica.
3. Ogni modifica visuale viene specchiata in TEST quando pertinente.
4. Si aggiunge un test che riproduca il problema o protegga il requisito.
5. Si eseguono test mirati, poi suite completa.
6. Si controllano gli esiti GitHub Actions e il commit pubblicato.
7. Si documentano anche i problemi che non possono essere risolti senza backend.

## Strumenti

- **Context7:** consultazione della documentazione della versione realmente installata prima di introdurre API o pattern di libreria.
- **HTML Code Generator:** revisione semantica HTML, CSS responsive, accessibilità e debug frontend; il codice deve restare aderente alla struttura del repository.
- **HumanWriting:** revisione di tutti i testi destinati agli utenti, con glossario e controllo di coerenza.
- **Figma:** supporto per audit visuale, gerarchia e componenti; usarlo quando è disponibile un file design pertinente, senza inventare riferimenti.
- **Prompt Perfect:** trasformazione delle fasi in task tecnici precisi e verificabili.
- **Superpowers / Template Creator:** usarli quando i tool sono effettivamente disponibili e la loro funzione è pertinente; non sostituire i test di repository.

## Backlog iniziale

| ID | Task | Priorità | Dipendenza | Stato |
|---|---|---|---|---|
| UI-001 | Stabilizzare navigazione desktop/mobile e testare click su tutte le icone | P0 | Nessuna | Da verificare |
| UI-002 | Correggere/estendere smoke test browser fallito | P0 | UI-001 | Aperto |
| UI-003 | Audit WCAG e tastiera/VoiceOver | P1 | P0 | Aperto |
| UI-004 | Matrice responsive e zoom | P2 | P0 | Aperto |
| UI-005 | Inventario e revisione completa microcopy | P4 | Nessuna | Aperto |
| UI-006 | Unificare stati di pulsanti, input, toast e dialog | P3/P5 | P1 | Aperto |
| UI-007 | Screenshot regression test per schermate principali | P7 | P0 | Aperto |
| UI-008 | Audit PWA offline e aggiornamento cache | P6 | P0 | Aperto |

## Definition of done per ogni task

- Modifica solo frontend e presentazione.
- Nessuna variazione al comportamento dati o di competizione.
- Test automatici e browser pertinenti superati.
- Accessibilità verificata per il requisito interessato.
- Copy rivisto e coerente quando visibile.
- Produzione e TEST allineati.
- Versione cache aggiornata quando necessario.
- Commit e risultato CI riportati con precisione.
