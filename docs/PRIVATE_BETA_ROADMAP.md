# Roadmap — beta privata Il Derby di Casa

## Principio guida
Il progetto resta in beta privata per Valerio e Clarissa, senza scadenze di lancio. La stabilità, l’accessibilità e l’usabilità sui due iPhone hanno priorità assoluta. Una beta pubblica e la ricerca di investitori non sono approvate né pianificate temporalmente: si valuteranno solo con una decisione esplicita dei proprietari, anche dopo un anno o più.

## Decisioni di prodotto confermate
- Conservare l’identità grafica e il logo correnti. Non cambiare logo finché i proprietari non scelgono una proposta alternativa.
- Non avviare un redesign. Migliorare la schermata Schedina in modo incrementale: più respiro, gerarchia e leggibilità, senza cambiare linguaggio visivo.
- Il “Codice personale” del Pronostico Volante non è un semplice campo decorativo: autentica Valerio o Clarissa sul server, genera un token di sessione firmato e vincola l’uso del bonus al partecipante. Non rimuoverlo prima di aver progettato e verificato un’alternativa server-side con pari garanzie.
- La rettifica amministrativa mantiene un’autenticazione separata e un audit.
- Preservare punteggi, pronostici, storico, calendario, Supabase e sincronizzazione.

## Fasi senza scadenze

### 1. Beta privata a due — priorità assoluta
- Testare i flussi end-to-end con i due utenti: accesso, inserimento pronostici, salvataggio, chiusura giornata, Albo d’Oro, Pronostico Volante, sincronizzazione e recupero dopo errori di rete.
- Correggere solo problemi riproducibili, con PR piccole e reversibili.
- Per ogni fix verificare CI e richiedere collaudo umano sui due iPhone per i comportamenti dipendenti dal dispositivo.

Criterio di uscita: entrambi gli utenti completano i flussi principali senza perdita o duplicazione di dati; nessun difetto bloccante aperto.

### 2. Consolidamento progressivo
- Schedina più leggibile e meno densa; evitare che il banner di chiusura giornata copra campi o contenuto.
- Migliorare feedback delle azioni, messaggi di errore e recupero.
- Rendere i controlli accessibili a VoiceOver e da tastiera; verificare focus, etichette, stato attivo e ordine di lettura.
- Testare zoom, reflow e viewport stretti, in particolare iPhone 12 mini.
- Verificare che ogni azione importante abbia conferma comprensibile e che i dati rimangano coerenti dopo refresh/reopen.

Criterio di uscita: nessun problema d’usabilità noto che impedisca o renda ambiguo un flusso ordinario per i due proprietari.

### 3. Hardening
- Controlli sicurezza e privacy Supabase, sessioni e ruoli.
- Test concorrenza e conflitti, retry e idempotenza.
- Backup e ripristino provati, cache e modalità offline verificate.
- Copertura automatica di scoring, chiusura giornata, bonus, sincronizzazione e API dati.
- Verifica WCAG 2.2 AA: contrasto 4.5:1 per testo normale, 3:1 per testo grande e componenti; focus visibile; reflow a 320 CSS px; target touch almeno 24×24 CSS px secondo il criterio 2.5.8, mirando a 44×44 per i controlli principali; zoom fino al 200% senza perdita di contenuto o funzione.

Criterio di uscita: audit tecnico e test manuali documentati; nessuna vulnerabilità o difetto critico aperto.

### 4. Valutazione eventuale beta pubblica
- Non è autorizzata automaticamente da questa roadmap.
- Richiede consenso esplicito, modello utenti/ruoli, privacy e gestione dati, onboarding, monitoraggio, assistenza e procedure di incident response.
- Ripetere i test su browser/dispositivi più ampi e valutare carico e costi.

### 5. Eventuale ricerca investitori
- Fase distinta e successiva, solo se i proprietari lo desiderano.
- Richiede validazione del prodotto e del modello di sostenibilità; non è un obiettivo di breve periodo.

## Screenshot e difetto visuale
Gli screenshot del 26 dicembre mostrano:
- Banner “Conferma chiusura della giornata” che si sovrappone visivamente alla parte superiore del contenuto della Schedina.
- Card Pronostico Volante percepita come affollata; campo “Codice personale” evidenziato dai proprietari come elemento da semplificare.
- Logo app non gradito: decisione esplicita di non modificarlo per ora.

Il codice CSS corrente posiziona il banner `#close-banner` in sticky sotto l’header; va provato su viewport e scroll reali prima di cambiare il comportamento. Nessun CSS/layout è stato cambiato da questa nota.

## Sicurezza Pronostico Volante
Il campo Codice personale invia il codice a `derby-auth` (`participant_login`), che confronta con `DERBY_VALERIO_CODE` o `DERBY_CLARISSA_CODE` e rilascia un token HMAC di sessione di 12 ore. `use_volante` richiede il token e verifica che il partecipante del token coincida con quello richiesto, oltre a numero di utilizzi e partita live. Rimuovere il campo senza sostituire l’autenticazione permetterebbe di perdere una protezione server-side. Possibile miglioramento futuro: sessione personale persistente e login una sola volta, non codice ad ogni utilizzo, da progettare con revoca/scadenza/logout e test prima dell’implementazione.

## Verifiche e limiti
- Ispezione repository e codice: effettuata.
- Test automatici CI: eseguiti per i commit/PR di riferimento, da rieseguire dopo i futuri cambiamenti.
- Screenshot attuali: esaminati.
- Test reali su iPhone in questa sessione: non eseguiti. Richiesti ai proprietari per ogni variazione che interessi layout, zoom, touch o VoiceOver.
- Il logo, i dati di produzione e le funzioni API non sono stati modificati da questa roadmap.
