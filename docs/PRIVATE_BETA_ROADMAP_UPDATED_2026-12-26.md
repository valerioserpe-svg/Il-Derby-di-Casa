# Derby di Casa — Roadmap beta privata aggiornata

> Documento operativo aggiornato al 26 dicembre 2026. Non introduce scadenze commerciali o date di rilascio.

## Obiettivo

Realizzare una beta privata stabile, accessibile e piacevole da usare per Valerio e Clarissa, su entrambi gli iPhone. La priorità è la qualità dell'esperienza, la conservazione dei dati e l'affidabilità nel tempo, non la pubblicazione rapida.

## Vincoli non negoziabili

- Nessun redesign generale: conservare identità grafica, colori e linguaggio visivo attuali.
- Conservare pronostici, punteggi, risultati manuali, calendario, dati storici e stato Supabase.
- Non rimuovere il Codice personale: protegge l'identità del partecipante e le operazioni autorizzate. Ogni eventuale semplificazione deve mantenere autenticazione server-side, sessione firmata, scadenza, logout e protezione dagli accessi non autorizzati.
- Nessuna modifica a provider, API o funzionalità non pertinenti alla singola attività approvata.
- Ogni cambiamento deve essere isolato in un branch e PR dedicati, coperto da test e verificato in CI.
- Nessun merge o deploy senza autorizzazione esplicita dei proprietari.
- Distinguere sempre test automatici, CI, prove su browser emulato e collaudi reali sui due iPhone.

## Baseline verificata il 26 dicembre 2026

- Repository: `valerioserpe-svg/Il-Derby-di-Casa`, branch di produzione `main`, HEAD `9f382dcb3b838068458b7478f1b5777a66cf1dec`.
- Backup Actions non scaduto associato a `main`: artifact `17883093515` (artefatto GitHub Pages) e backup del commit `3f454608b8c430509617bcbaf7c4ae9af1ad9c73`; è inoltre presente un backup verificato del branch test più recente `75556d89`, artifact `17883339542`, SHA-256 `8e4e3f9f98eeff55a673cdce28cd52b819120046e632be0c9cf765047fb5584e`.
- PWA: service worker `v52`; il manifest dichiara oggi soltanto l'icona SVG, mentre nel repository sono presenti `icon-192.png`, `icon-512.png` e `apple-touch-icon.png`. Prima di cambiare l'icona va acquisito e validato l'asset finale del concept divano/campo/pallone/casa in verde smeraldo, blu petrolio e oro.
- Accessibilità: `main` contiene già nomi accessibili e touch target; esiste il branch `fix/accessibility-usability-p0` con CI verde ma divergente da `main` di un commit. Va recuperato selettivamente, senza merge integrale.
- CI: nel push run `51875034123` del commit `main` fallisce il test `Testa sessioni protette API-Football`; il PR #87 corregge il test alterando il primo carattere della firma Base64URL ed ha CI verde (run `51878306443`). Il fallimento è nel test, non dimostra da solo un difetto nel codice runtime.
- PR aperti: #86 documentazione roadmap; #87 correzione test firma; #83 spike Big Balls. Nessuno va unito automaticamente.
- Supabase: progetto produzione `jnxwcjzmfnqkscmlwebk` e test `zpzoneiujrmffibwefwv`, entrambi `ACTIVE_HEALTHY`. Tabelle produzione: `derby_state` 1 riga; `football_api_cache` 0 righe; `football_api_usage` 1 riga. RLS attivo sulle tre tabelle.
- Sentry: progetto `il-derby-di-casa` nell'organizzazione `derby-di-casa` raggiungibile. Non è stato ancora documentato qui un controllo di eventi o un test di cattura errori.
- Lighthouse: nessuna sorgente dati collegata e zero metriche configurate. Non collegare sorgenti o inviare dati prima di scegliere una metrica tecnica utile e autorizzata.
- Big Balls: PR #83 prepara un adattatore isolato ma richiede una chiave privata e prova live completa; non considerare l'integrazione completata.
- Backup ZIP cartella `backups` non verificata tramite il connettore GitHub; i backup Actions sopra elencati sono stati letti via API.

## Roadmap per fasi, senza scadenze

### 1. Stabilizzazione della base e protezione dei dati

**Scopo:** partire da una baseline coerente e rimuovere ambiguità nella CI.

**Attività:**
- verificare PR #87, conservando il test più robusto della firma e accertando che il run CI della revisione corrente sia verde;
- recuperare il branch di accessibilità P0 con confronto puntuale dei file, senza sovrascrivere fix più recenti di `main`;
- ricostruire il backup completo utilizzabile e registrare commit, artifact, digest e data;
- mantenere dati, punteggi, calendario e stato Supabase invariati.

**Criteri di completamento:** nessuna regressione nel test sessione; CI completa verde sulla revisione proposta; backup tracciabile; nessuna modifica a dati di produzione.

### 2. Usabilità della Schedina e banner di chiusura giornata

**Scopo:** rendere immediatamente comprensibili stato della giornata, punteggi e azioni disponibili.

**Attività:**
- ridurre la collisione visiva del banner di chiusura; deve occupare spazio nel normale flusso della pagina, non coprire contenuti o controlli;
- verificare il flusso “Chiudi ora / Aspetta”, gli stati già confermati e le transizioni duplicate;
- aumentare la spaziatura tra riepilogo giornata, schede dei partecipanti, stato pronostici e azioni;
- migliorare il layout su viewport stretti e con zoom, mantenendo invariato il calcolo dei punteggi.

**Criteri di completamento:** nessuna sovrapposizione; azioni raggiungibili; chiusura idempotente; nessuna perdita o ricalcolo imprevisto di pronostici e punteggi.

### 3. Pronostico Volante

**Scopo:** rendere la funzione chiara, rapida e sicura senza indebolire i controlli.

**Attività:**
- separare visivamente partecipante, partita, pronostico, pulsante di registrazione e storico utilizzi;
- rendere chiaro il limite di utilizzo e lo stato di conferma;
- mantenere l'autenticazione server-side e il legame del bonus al partecipante autorizzato;
- valutare una sessione personale persistente con scadenza e logout espliciti, soltanto dopo analisi di sicurezza.

**Criteri di completamento:** test su partecipante errato, token alterato, token scaduto, doppio invio, rete interrotta e uso concorrente; nessun bypass dell'autorizzazione.

### 4. Accessibilità e comportamento iPhone

**Scopo:** ridurre le barriere d'uso e rendere l'interfaccia solida su entrambi gli iPhone.

**Attività:**
- raggiungere WCAG 2.2 AA nei flussi principali, verificando contrasto, focus, etichette, ordine di lettura e semantica;
- collaudare VoiceOver per login, navigazione, Schedina, Pronostico Volante, modali e conferme;
- provare zoom al 200%, testo ingrandito, orientamento verticale e viewport bassi;
- mantenere controlli touch con area minima di 44×44 CSS px ove applicabile;
- preferire test browser automatizzati per regressioni e checklist manuale sui dispositivi reali.

**Criteri di completamento:** nessun contenuto/controllo perso allo zoom 200%; nessun testo o pulsante sovrapposto; flussi navigabili con VoiceOver; test manuali su entrambi gli iPhone registrati separatamente.

### 5. Sincronizzazione e affidabilità

**Scopo:** evitare conflitti, sovrascritture e perdita di aggiornamenti con connessione instabile.

**Attività:**
- testare autosave, retry, conflitti, ricaricamento e logout;
- verificare che un aggiornamento remoto non sovrascriva modifiche manuali più recenti;
- verificare stati UI coerenti per sincronizzazione, bozza, errore e ripresa rete;
- controllare la gestione di due dispositivi con modifiche concorrenti;
- mantenere le tabelle protette da RLS e accesso server-side, senza policy pubbliche aggiuntive.

**Criteri di completamento:** test automatici di conflitto e retry; nessun dato perso; esito riproducibile con disconnessione/riconnessione; prova manuale dei due iPhone.

### 6. PWA, icona e cache

**Scopo:** installazione coerente e aggiornamento prevedibile dell'app.

**Attività:**
- ricevere e validare il file definitivo dell'icona approvata; generare/derivare varianti PNG coerenti per favicon, manifest e Home Screen;
- dichiarare nel manifest le dimensioni, il tipo e lo scopo appropriati per PNG 192×192, 512×512 e Apple Touch Icon;
- mantenere fallback SVG se compatibile;
- aggiornare versione cache solo insieme a un rilascio frontend effettivo;
- testare installazione nuova, aggiornamento da cache precedente, offline, errore download asset e aggiornamento su entrambi i dispositivi.

**Criteri di completamento:** asset presenti e validati; manifest coerente; precache completo; nessuna schermata vuota durante update; nuova icona visibile dopo reinstallazione/refresh corretto su iOS.

### 7. Serie A e provider dati

**Scopo:** disporre di aggiornamenti affidabili senza alterare dati esistenti.

**Attività:**
- conservare il fallback ufficiale attuale e la protezione dei risultati manuali;
- valutare PR #83 (Big Balls) solo in ambiente isolato;
- verificare chiave e segreto come soli valori di presenza nella dashboard Supabase, senza leggerli o comunicarli;
- eseguire una richiesta live autenticata che restituisca tutte le 10 partite della giornata, con mapping squadre, orari, stato e risultato;
- confrontare i dati con una seconda fonte affidabile e verificare cache, quota e log;
- testare che l'aggiornamento automatico non sovrascriva pronostici o risultati manuali.

**Criteri di completamento:** prova live con 10/10 partite, dati coerenti, log verificabili, nessuna esposizione di chiavi, nessuna sovrascrittura manuale. Finché manca la prova, l'integrazione è “predisposta/non verificata”, non “completata”.

### 8. Osservabilità e controlli operativi

**Scopo:** rilevare errori reali senza aggiungere infrastruttura superflua.

**Attività:**
- in Sentry, verificare progetto, ambiente, source maps e cattura di errori frontend/server non sensibili; rimuovere dai payload dati personali, sessioni e segreti;
- valutare Lighthouse solo dopo aver identificato una metrica tecnica alimentata da una sorgente già autorizzata; non collegare dati business non pertinenti;
- definire un piccolo set di indicatori tecnici: errori client, errori Edge Function, fallimenti sync, durata/risultato dei refresh, cache hit/miss e test CI;
- nessuna telemetria di pronostici o contenuti privati.

**Criteri di completamento:** errore sintetico catturato in ambiente test, nessun segreto o dato sensibile nell'evento, dashboard utile e accesso limitato.

## Procedura di lavoro

Per ciascuna attività:
1. leggere file e test coinvolti;
2. creare branch da `main` aggiornato e dedicato;
3. scrivere test di regressione prima del codice quando il comportamento cambia;
4. verificare localmente/CI con output completo;
5. richiedere revisione e creare PR;
6. allegare backup e riepilogo delle differenze;
7. lasciare PR aperta in attesa di autorizzazione esplicita al merge;
8. non effettuare deploy senza consenso.

## Stato delle verifiche fisiche

Non risulta in questa ricognizione un collaudo eseguito sui due iPhone reali. Chromium/CI e test automatici non equivalgono a una prova hardware. VoiceOver, zoom iOS al 200%, installazione Home Screen e aggiornamento reale della cache devono essere registrati come test manuali ancora necessari.

## Decisioni da richiedere ai proprietari

- Approvazione definitiva del file icona: usare esattamente il concept del divano verde/campo/pallone/casa/oro mostrato, non una reinterpretazione.
- Eventuale autorizzazione alla verifica live Big Balls (chiave configurata direttamente in Supabase dai proprietari).
- Autorizzazione separata al merge di ogni PR e a qualunque deploy.

