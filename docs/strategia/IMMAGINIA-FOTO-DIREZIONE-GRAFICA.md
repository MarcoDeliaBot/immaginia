# PrismWick — direzione grafica P26, aggiornata P67/P68

25 settembre 2026. Decisione P67/P68 di Marco: **direzione e accettazione al Cervello/Codex; progettazione grafica al Cervello e Claude Code 5.5. GLM 5.3/ZCode è la produzione continua principale; Claude interviene sui problemi tecnici solo dopo difficoltà GLM irrisolte. Fable 5.1 escluso.** Questo documento stabilisce responsabilità e metodo; non è una schermata già realizzata.

## Identità e risultato

Compositor resta il riferimento scelto da Marco per ordine e familiarità dell'editor. La UI avrà identità Immaginia, coerente con [07-brief-design.md](../07-brief-design.md): inchiostro, carta calda, violetto dosato, accento ambra; angoli 10–14 px; ombre leggere; chiaro predefinito e scuro. I prezzi e gli slogan storici del brief non vengono riproposti: vale il [filtro commerciale](PRINCIPIO-COMMERCIALE-MARCO.md).

Il documento al centro deve dominare. Strumenti a sinistra, proprietà pertinenti e livelli ordinati a destra, comandi principali e nome del lavoro in alto. La disposizione precisa verrà disegnata e provata; non deve crescere per aggiunte casuali degli esecutori. Vietato reintrodurre pulsanti magici flottanti invadenti come quello che Marco ha chiesto di eliminare dal web.

Bellezza significa anche capire cosa fare: etichette brevi, selezione evidente, stati di attesa/errori leggibili, salvataggio comprensibile e nessun comando importante comunicato soltanto dal colore. La zona immediatamente attorno alla foto deve poter essere neutra, così gli accenti del marchio non disturbano il giudizio sui colori.

## Cosa consegna il Cervello

1. Prima della UI completa: schermata editor e percorso apri → modifica → salva/esporta, con gerarchia, misure, componenti e stati essenziali.
2. Specifica comune di colori, testo, spazi, raggi e icone. Le scelte vengono consegnate agli esecutori come dati e componenti riusabili, non come descrizioni da reinventare.
3. Varianti desktop compatto e ampio, chiaro/scuro. Per tablet e telefono, percorsi specifici: non ridurre soltanto il desktop.
4. Controllo visivo del risultato reale su sistemi e scale differenti, con tastiera, focus, ingrandimento del testo, etichette lunghe e lingue da destra a sinistra. Le icone e i font inclusi devono essere redistribuibili.

Ogni consegna UI viene confrontata dal Cervello con la specifica, attraverso schermate e percorso interattivo. Gli esecutori propongono migliorie motivate, ma non cambiano autonomamente la direzione grafica. Screenshot belli senza interazioni corrette non bastano; test funzionali verdi senza controllo visivo non chiudono la grafica.

## Ordine di lavoro

I banchi FOTO-000 e FOTO-001 conservano la loro UI minima. P68 autorizza una scocca grafica Flutter separata, costruita da Claude in parallelo ai comandi GLM: viewport e comandi sono widget ricevuti dal padre, nessun motore duplicato o banco modificato. La lettera ALPHA-GRAFICA-P68 nel repository PrismWick fissa palette compatibile con P64, spazi, stati, accessibilità e tre anteprime da rendering dei widget. Il collegamento e il controllo nell'app reale restano al Cervello, dopo le accettazioni. Nessuna anteprima viene presentata come beta già pronta.

Le novità grafiche di Compositor entrano nella [valutazione degli aggiornamenti](IMMAGINIA-FOTO-UPSTREAM.md). Non sostituiscono automaticamente il nostro disegno, né devono andare perse.
