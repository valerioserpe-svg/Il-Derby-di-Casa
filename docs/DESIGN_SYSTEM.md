# Design System — inventario verificato

**Versione:** 0.1  
**Data rilevazione:** 30 dicembre 2026  
**Riferimento sorgente:** branch `main`, commit `1bdc7b5fdfc522fd864e2ce37034e00c364ff544`  
**Stato:** inventario tecnico documentale; non è una nuova approvazione del brand né una certificazione WCAG.

## 1. Scopo e metodo

Questo documento fotografa le regole di presentazione effettivamente presenti nei file CSS e HTML di produzione e TEST. I valori riportati sono rilevati nel codice; non sono proposte di redesign.

File di riferimento:
- `style.css` — foglio CSS principale.
- `ui-release.css` — override di rilascio caricati dopo gli stili legacy inline.
- `test/style.css` e `test/ui-release.css` — copie TEST dei due fogli.
- `index.html` e `test/index.html` — ordine di caricamento e struttura UI.
- `service-worker.js` e `test/service-worker.js` — precache e revisioni PWA.
- Test di regressione: `tests/visual-system.test.cjs`, `tests/classifica-ui.test.cjs`, `tests/schedina-responsive.test.cjs`, `tests/onboarding.test.cjs`.

## 2. Token colore rilevati

I token base sono dichiarati in `:root` in `style.css`; gli alias semantici `--derby-*` rimandano ai token base.

| Token | Valore | Uso rilevato |
|---|---|---|
| `--ink` / `--derby-color-ink` | `#0b2546` | testo e identità primaria |
| `--muted` / `--derby-color-muted` | `#526781` | testo secondario |
| `--blue` / `--derby-color-primary` | `#095dbf` | azioni e link primari |
| `--line` / `--derby-color-line` | `#dae3ee` | bordi e separatori |
| `--paper` / `--derby-color-surface` | `#f0f5fa` | sfondo/superficie chiara |
| `--green` / `--derby-color-valerio` | `#087557` | accento partecipante Valerio |
| `--sky` / `--derby-color-clarissa` | `#1261bf` | accento partecipante Clarissa |

Ulteriori colori contestuali sono presenti nei componenti, negli stati e nei pannelli scuri: non sono ancora normalizzati in una palette semantica completa. Prima di introdurre nuovi alias occorre censire tutti gli usi e verificare i contrasti sul contesto reale.

## 3. Tipografia

| Elemento | Regola rilevata |
|---|---|
| Font UI e dati | Inter, file locale `inter.woff2`, fallback `system-ui, sans-serif` |
| Font titoli | Barlow, file locale `barlow.woff2`, peso 700 e fallback Impact/sans-serif |
| Corpo base | `15px / 1.5` |
| Titoli principali | Barlow, peso 700, `2.25rem / 1.05`, uppercase |
| Titoli Schedina | Barlow, peso 700, `1.28rem / 1.2` |
| Input editabili | dimensione base `16px` |
| Numeri | `font-variant-numeric: tabular-nums` |

Le dimensioni sopra sono regole base rilevate; componenti e media query possono sovrascriverle. Non vanno interpretate come una scala tipografica completa già formalizzata.

## 4. Spaziatura, raggi e ombre

| Token | Valore rilevato |
|---|---:|
| `--derby-space-1` | 4px |
| `--derby-space-2` | 8px |
| `--derby-space-3` | 12px |
| `--derby-space-4` | 16px |
| `--derby-space-5` | 24px |
| `--derby-radius-control` | 10px |
| `--derby-radius-card` | 17px |
| `--derby-radius-panel` | 20px |
| `--derby-shadow-card` | `0 3px 6px #0f325007, 0 12px 30px #0f325005` |

Sono inoltre presenti raggi specifici per pulsanti, login, pannelli celebrativi e navigazione. Non sostituirli in blocco senza confronto visuale.

## 5. Componenti e stati

| Componente | Regole presenti | Stati/Note |
|---|---|---|
| Pulsante primario | `.primary`, sfondo `--blue`, testo bianco, padding 10px 17px | hover, active, disabled; base min-height 44px |
| Pulsante soft | `.soft`, superficie blu chiara | hover |
| Pulsante solid | `.solid`, fondo `--ink`, testo bianco | hover |
| Pulsante light | `.light`, fondo bianco | hover |
| Pulsante icona | `.icon-btn`, 44px | hover |
| Input/select/textarea | larghezza piena, fondo chiaro, bordo, radius 10px, padding 10px 12px | focus-visible, placeholder, disabled, aria-invalid |
| Card/pannello | `.panel`, fondo bianco, bordo `--line`, radius 19px, padding 22px, shadow | varianti contestuali |
| Card Schedina | `.match-card`, gradiente navy, testo chiaro, bordo scuro, radius 17px | stato partita, locked/done, controlli per partecipante |
| Stepper goal | campo 38×40px e pulsanti 34×40px | disabled; colori distinti per partecipante |
| Navigazione | `nav.derby-nav`, sei colonne mobile, target 54px | selezione aria-current/aria-selected, focus visibile |
| Badge/stato | classi e attributi contestuali | locked, done e altri stati; inventario completo da terminare |
| Toast | `#toast`, overlay fixed, navy, testo bianco | feedback temporaneo; semantica/annuncio screen reader da verificare |

Le dimensioni dei componenti sono valori CSS rilevati e possono essere modificate da regole specifiche o breakpoint.

## 6. Regole responsive documentate nel codice

- Navigazione mobile: sei colonne, safe area iOS, target min-height 54px.
- Viewport stretti: media query a 380px per spazi e dimensioni delle icone/etichette.
- Desktop: da 1024px la navigazione diventa orizzontale, centrata e con target min-height 48px.
- Classifica: layout comparativo a due colonne verificato dal test dedicato.
- Schedina: test browser dedicato con dieci partite su 320, 360, 375, 390 e 430px.
- Input editabili: test verifica font almeno 16px e assenza di overflow orizzontale.
- CSS: regole per `prefers-reduced-motion` e focus visibile.

Il test Schedina controlla viewport e zoom; non equivale a una verifica completa su Safari iOS reale, VoiceOver o modalità standalone PWA.

## 7. Produzione e TEST

Il test `tests/visual-system.test.cjs` asserisce che:
- `test/style.css` sia byte-identico a `style.css`;
- `test/ui-release.css` sia allineato al foglio di produzione;
- i fogli release siano caricati dopo il blocco inline legacy;
- le sei voci di navigazione, lo skip link e i token principali siano presenti;
- la PWA precachei `ui-release.css`.

La revisione corrente del Service Worker di produzione è `v73`; la revisione TEST è `v13`. Aggiornare le rispettive revisioni quando si modifica un asset precacheato. Non riutilizzare un numero cache precedente.

## 8. Accessibilità: evidenze e limiti

Evidenze presenti nel codice/test:
- focus-visible con contorno ad alto risalto;
- skip link e target `#app-main`;
- label/navigazione principale e stato attivo;
- target touch principali >=44px in diversi componenti;
- input editabili >=16px nel test Schedina;
- zoom non disabilitato dal meta viewport;
- regole reduced-motion;
- alcuni test statici per evitare classi testuali a basso contrasto.

Non ancora certificato:
- contrasto WCAG 2.2 AA misurato per tutte le combinazioni effettive, inclusi testi piccoli su superfici navy/immagini;
- ordine e copertura del focus su ogni schermata e dialog;
- annunci dinamici e nomi accessibili completi con screen reader;
- VoiceOver su Safari iOS e un lettore schermo desktop;
- uso reale su dispositivi iOS/Android e PWA installata.

Non dichiarare conformità WCAG sulla sola base dei test statici esistenti.

## 9. Regole di manutenzione

1. Riutilizzare i token esistenti prima di aggiungerne di nuovi.
2. Non creare un secondo tema completo.
3. Ogni modifica a CSS condiviso deve essere replicata in TEST e protetta da test.
4. Le modifiche agli asset precacheati richiedono bump cache root e TEST.
5. Non modificare logica, punteggi, dati, auth o backend in un intervento Grafica.
6. Verificare almeno 320/360/375/390/430px per le schermate mobile interessate.
7. Allegare screenshot e output test alle modifiche visive sostanziali.
8. Segnalare le verifiche che richiedono dispositivi reali come aperte, non superate.

## 10. Attività residue dell'inventario

- Completare catalogo di badge, modali, toast, stati vuoti/errore/loading e varianti delle card.
- Misurare i contrasti con i colori realmente renderizzati e documentare le coppie che non raggiungono WCAG AA.
- Eseguire walkthrough tastiera e screen reader.
- Verificare Safari iOS, Chrome Android e PWA installata.
- Produrre screenshot aggiornati delle sei sezioni principali a viewport mobile e desktop.

## 11. Stato

**Stato del documento:** inventario tecnico iniziale documentato.  
**Stato Design System:** non ancora approvato come standard completo.  
**Stato accessibilità:** parzialmente coperto da test automatici; verifiche manuali aperte.  
**Fonte:** file e test del repository indicato in intestazione.
