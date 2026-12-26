# PWA offline e base del design system

## Dipendenze esterne attuali

L'HTML carica Tailwind dal CDN `cdn.tailwindcss.com` e i font Google da `fonts.googleapis.com` / `fonts.gstatic.com`. Il service worker v57 non intercetta richieste cross-origin e non mette queste risorse nella cache. Non vanno rimosse finché non è stato generato e confrontato un CSS statico equivalente: l'app usa numerose utility Tailwind nell'HTML, quindi senza lo script CDN la struttura può perdere una parte rilevante della presentazione.

I font locali Inter e Barlow sono dichiarati in `style.css` e inclusi nel precache. Costituiscono il fallback offline tipografico, ma non sostituiscono Tailwind.

## Comportamento offline verificato dal codice

- Il documento di navigazione usa network-first e restituisce `index.html` dalla cache se la rete fallisce.
- Gli asset same-origin dichiarati usano cache-first.
- Le richieste con Authorization, cross-origin e non-GET non vengono intercettate.
- La prima installazione richiede la rete per scaricare gli asset del precache; offline non è garantito prima del completamento dell'installazione.
- Le chiamate di login, sync e provider restano dipendenti dalla rete e non vengono cacheate.

I test automatici verificano l'inventario delle dipendenze esterne, i font locali, il fallback navigazione e il bypass delle richieste autenticate/cross-origin. Una prova su dispositivo reale con cache già installata resta necessaria per certificare l'esperienza offline end-to-end.

## Design tokens: compatibilità prima del restyling

`style.css` espone alias semantici `--derby-*` sopra i token legacy esistenti. Gli alias non sono ancora applicati ai selettori: questo passaggio è intenzionale e non cambia la grafica attuale. Il nuovo linguaggio visivo potrà aggiornare i valori semantici e migrare i componenti per gruppi, senza toccare ID DOM, `rules.js`, `sync.js`, chiavi dati o flussi di competizione.

## Criteri prima di rimuovere CDN

1. Generare un CSS statico versionato a partire dalla configurazione Tailwind attuale.
2. Confrontare screenshot desktop/mobile delle schermate Login, Home, Schedina, Serie A, Albo d'Oro e Supercoppa.
3. Verificare che ogni utility usata nell'HTML sia inclusa nel CSS generato.
4. Solo dopo, aggiungere il CSS locale al precache e rimuovere il CDN in una PR separata con incremento versione del service worker.
