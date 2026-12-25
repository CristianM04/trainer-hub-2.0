# Trainer Hub 2.0

L'ho fatta perché in palestra volevo qualcosa di veloce sul telefono, senza dover aprire un foglio o dipendere dalla rete. È una PWA in HTML, CSS e JavaScript puro, ospitata qui: https://cristianm04.github.io/trainer-hub-2.0/

## Cosa fa
- Gestisce schede, serie, ripetizioni, carichi (anche a step da 0,5 kg) e volume totale.
- Quando spunti l'ultimo esercizio, se l'opzione è attiva, fa sparire la lista con un'animazione, mostra "fine allenamento!" e resetta le spunte senza toccare storico o record.
- Salva uno storico giornaliero per esercizio (senza duplicati nello stesso giorno), calcola i PR e la stima `e1RM` (Epley), mostra il confronto con l'ultima sessione (`▲`, `▼`, `=`) e un mini grafico SVG nel modale.
- Salva tutto in `localStorage` (retrocompatibile con i vecchi backup v1) e permette di esportare/importare le schede in JSON.
- Ha un feedback audio con Web Audio API e si può installare sulla Home con Service Worker e icone dedicate.

## Com'è fatta
Niente framework né build step: mi serviva poterla modificare e pubblicare su GitHub Pages al volo. Col tempo ho separato dati e moduli JS (incluso `js/storico.js`) così è più facile metterci mano.

## Compromessi che ho accettato
- **Niente backend:** zero costi e dati subito lì, ma niente sync automatico tra dispositivi (si va di JSON).
- **Cache manuale nel Service Worker:** funziona bene offline, però ogni volta che cambio qualcosa devo ricordarmi di alzare `CACHE_NAME` (ora `trainer-hub-v4`) o chi l'ha già installata resta indietro.
