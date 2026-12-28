# Direzione grafica di riferimento

**Stato:** linea guida per gli interventi incrementali su `main`, aggiornata il 26 dicembre 2026.

## Identità visiva

La direzione unica è quella già implementata in `style.css` e nell'interfaccia corrente: navy come base, blu per navigazione e azioni, superfici chiare per la lettura, verde e azzurro per distinguere i due partecipanti. Non introdurre un secondo tema completo o una riscrittura parallela.

| Ruolo | Token CSS | Valore attuale |
|---|---|---|
| Testo e identità primaria | `--derby-color-ink` / `--ink` | `#0b2546` |
| Azione primaria | `--derby-color-primary` / `--blue` | `#095dbf` |
| Accento Valerio | `--derby-color-valerio` / `--green` | `#087557` |
| Accento Clarissa | `--derby-color-clarissa` / `--sky` | `#1261bf` |
| Superficie | `--derby-color-surface` / `--paper` | `#f0f5fa` |
| Bordi | `--derby-color-line` / `--line` | `#dae3ee` |

## Tipografia e densità

- **Inter** per interfaccia, etichette e dati numerici.
- **Barlow** per titoli e gerarchie editoriali.
- Font WOFF2 locali come fallback affidabile per l'uso PWA.
- Numeri e punteggi con cifre tabulari.
- Controlli editabili su mobile a 16 px o più, per evitare l'ingrandimento automatico durante il focus su iOS.

## Componenti

- **Home e classifica:** superfici chiare, punteggi ben allineati e una sola informazione primaria per blocco.
- **Schedina:** card compatte navy ispirate al linguaggio Supercoppa, una card per partita, righe distinte per partecipante, controllo del risultato ben leggibile. La densità deve restare gestibile anche con dieci partite.
- **Albo d'Oro:** consultazione storica chiara e non modificabile; l'archivio statico resta separato dallo stato cloud.
- **Supercoppa e competizioni:** trattamento celebrativo dedicato, distinto dalla navigazione e dalla compilazione quotidiana.
- **Navigazione e modali:** gerarchia e feedback coerenti, target touch adeguati, safe area rispettata.

## Regole di evoluzione

1. Riutilizzare i token `--derby-*` e i componenti esistenti prima di introdurre nuove variabili.
2. Modificare una schermata o un componente alla volta; accompagnare ogni modifica con test browser e regressioni.
3. Non integrare in blocco i branch storici di redesign completo. Estrarre soltanto dettagli o componenti che superano revisione e test sulla struttura corrente.
4. Preservare punteggi, lock orari, marcatori, salvataggi, sincronizzazione e storico.
5. Validare almeno 320, 360, 390 e 430 px, zoom, tastiera e safe area prima di dichiarare concluso un intervento mobile.

Questa guida descrive la direzione già presente nel prodotto; non introduce una nuova palette o un redesign integrale.


## Professional UI refinement — 28 dicembre 2026

Approvata la rifinitura incrementale della UI esistente, senza introdurre un secondo tema o modificare la logica applicativa.

- Home: gerarchia più netta per classifica, confronto punti, prossimo turno e KPI; layout a due colonne su desktop e sequenza verticale su mobile.
- Schedina: card navy esistenti rifinite con controlli touch uniformi, focus evidente e densità più ordinata.
- Albo d'Oro e tornei: superfici, raggi, ombre e stati di interazione allineati.
- Navigazione: target touch e indicatore attivo aggiuntivo.
- Responsive: regole dedicate a schermi stretti e layout desktop progressivo.
- Accessibilità: focus visibile, rispetto di prefers-reduced-motion e controlli touch.
- Service Worker: cache versionata aggiornata per distribuire la nuova versione CSS anche agli utenti PWA offline.

L'intervento è esclusivamente CSS: non modifica pronostici, calcolo punteggi, blocchi orari, persistenza, sincronizzazione, autenticazione o dati delle competizioni. La verifica browser completa sui viewport 320/360/390/430 px resta necessaria prima di considerare il cantiere concluso.


## Rifinitura professionale — 28 dicembre 2026

Intervento incrementale applicato al ramo principale:

- Home: gerarchia più netta della classifica, punteggi tabulari, card dei partecipanti più stabili e badge giornata più leggibile.
- Prossimo turno: hero con CTA più evidenti, contrasto rinforzato e comportamento adattivo sui viewport stretti.
- Riepilogo: KPI e blocco partite in evidenza con superfici e bordi uniformi.
- Schedina: rifinitura di raggi, ombre e target dei controlli, senza modificare markup, stato o logica dei pronostici.
- Navigazione: stato attivo più leggibile e focus visibile coerente.

La modifica è limitata a style.css; non cambia autenticazione, Supabase, BigBalls, regole di punteggio, chiusura giornata, sincronizzazione o archivio storico. Il Service Worker usa una nuova cache versionata per distribuire il CSS aggiornato.

**Verifiche richieste prima del rilascio operativo:** build CSS, suite responsive Playwright ai viewport 320/360/375/390/430 px, zoom, test PWA offline e suite di regressione completa. Non considerare il collaudo completato finché tali comandi non sono stati eseguiti nell'ambiente CI/browser.
