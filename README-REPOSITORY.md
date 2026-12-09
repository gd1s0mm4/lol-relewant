# LOL – Office Edition · classifica Netlify (per gd1s0mm4/lol-relewant)

Questi file sono un aggiornamento del repository GitHub `gd1s0mm4/lol-relewant`, branch `main` osservato il 9 dicembre 2026. Il repository pubblicato contiene `index.html`, `game.js`, `assets/` nella radice. **Non sostituire gli asset esistenti**.

## Applicazione consigliata su un branch di prova

1. Clona il repository o aggiorna la copia locale: `git clone https://github.com/gd1s0mm4/lol-relewant.git` (se gia presente `git pull`).
2. Crea un branch: `git checkout -b feature/classifica-netlify`.
3. In una copia di lavoro, sposta i file **esistenti** `index.html`, `game.js` e la cartella `assets/` sotto `public/`, conservando tutte le immagini originali. La nuova directory dovra essere `public/assets/` con i PNG esistenti.
4. Sostituisci **solo** `public/index.html` e `public/game.js` con quelli qui inclusi; aggiungi `public/leaderboard.js`, `netlify/`, `netlify.toml`, `package.json` e `tests/`. Non copiare `COPIA-QUI-GLI-ASSET-ORIGINALI.txt`.
5. Netlify: nelle Environment variables crea `SCORE_SIGNING_SECRET` (almeno 32 caratteri casuali), con scope disponibile per **Functions**. Non aggiungere il segreto ai file Git.
6. In Netlify, verifica che la publish directory sia `public` come definito in `netlify.toml`. Evita di lasciare una seconda copia di `assets/` nella directory di pubblicazione se non necessaria.
7. Esegui `npm install` e `npm test`; quindi `git add .`, `git commit -m "Aggiungi classifica Netlify e responsive mobile"`, `git push -u origin feature/classifica-netlify`.
8. Apri la Deploy Preview di Netlify prima del merge. Verifica `/ .netlify/functions/leaderboard?period=all` rimuovendo lo spazio dopo lo slash; deve restituire JSON. Gioca una partita da un browser, poi verifica il record da un altro browser. Solo dopo fai merge nella branch di produzione.

## Funzioni e dati

- La classifica globale e quella degli ultimi 7 giorni salvano nickname, punteggio, esito, errori e data in Netlify Blobs, quindi tutti i giocatori vedono gli stessi risultati.
- Un token firmato identifica la partita e viene usato una sola volta; non e un anticheat completo. Non usare questo sistema per assegnare premi di valore.
- Il token non autentica una persona: chi usa lo stesso nickname partecipa allo stesso record di classifica.
- Il codice non e stato installato sul repository remoto: la connessione GitHub ha rifiutato la creazione di branch (HTTP 403). Nessun deploy o modifica in produzione sono stati eseguiti.

## Verifiche manuali importanti

Controlla che `public/assets/copertina.png` e `public/assets/giorgia_neutral.png` rispondano con HTTP 200 nella Deploy Preview; poi apri il gioco, registra un punteggio e verifica la classifica. Il salvataggio usa funzioni serverless, quindi non funzionera aprendo `index.html` localmente.

## Responsive smartphone (v3.1)

- In **orizzontale** e su smartphone il gioco viene visualizzato nella massima area 16:9 disponibile, con HUD compatto sotto il canvas. La classifica si adatta all'altezza dello schermo.
- In **verticale** compare un invito a ruotare il telefono; è comunque possibile premere **Continua in verticale**.
- Il pulsante **Schermo intero** richiede la modalità fullscreen e, se supportato, il blocco dell'orientamento landscape. Su iPhone Safari queste API possono essere limitate; ruota manualmente il dispositivo.
- Copia anche `public/mobile.js` nel progetto: non è necessario cambiare `game.js` o le API della classifica.
- Prova un iPhone e un Android in orizzontale e verticale, la tastiera per il nickname, la classifica scorrevole e i tap sulle figure.
