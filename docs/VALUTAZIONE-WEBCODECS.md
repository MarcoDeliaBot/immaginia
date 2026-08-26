# Valutazione WebCodecs per l'export video (voce 46)

> Valutazione, non lavoro: il risultato può essere «restiamo dove siamo».
> Scelta di motore — fuori dalla pagina pubblica. Da decidere INSIEME alle
> animazioni, come deciso il 26/7. Scritta il 26/8 da ZCode, che ha letto il
> codice e misurato i fatti qui sotto.

## Dove siamo oggi

L'export video passa da **ffmpeg.wasm self-hostato** (`public/ffmpeg/`, **31 MB**
scaricati solo quando si esporta, nessun file lascia il computer). Il comando
si costruisce in `src/app/video/page.tsx:1727` e tutto il lavoro creativo sta
nel **grafo dei filtri**: i keyframe animano *dove si guarda*
(`espressioneFFmpeg`, keyframe.ts:189), le transizioni sono `xfade`
(transizioni.ts), le didascalie sovrapposte sono segmenti `overlay`
(overlay-segments.ts, che già segnala il limite di `filter_complex`).
L'audio non è toccato da filtri.

## Che cosa è WebCodecs, onestamente

`VideoEncoder`/`VideoDecoder` nel browser: frame grezzi in, pacchetti fuori,
**accelerazione hardware**. NON è un grafo di filtri e NON è un contenitore:
codifica e basta. Il supporto ad agosto 2026 è largo (Chrome/Edge da sempre,
Safari 16.4+, Firefox 130+), in contesto sicuro.

## I tre conti, fatto per fatto

1. **Il grafo dei filtri va riscritto a mano.** È la parte che contiene il
   prodotto: zoom, pan, transizioni, overlay. Con WebCodecs ogni frame va
   composto su canvas (o WebGL) e poi dato all'encoder. Comodo: il renderer
   dell'anteprima GIÀ compone ogni frame in tempo reale con la stessa
   geometria (`renderer.ts`) — una strada WebCodecs riuserebbe il codice vivo
   dell'anteprima invece delle espressioni FFmpeg duplicate in due lingue
   (css/ff, page.tsx:281). Questo è l'argomento PIÙ forte a favore: oggi la
   stessa animazione è descritta due volte, e le due lingue possono divergere.
2. **Il contenitore manca.** WebCodecs produce pacchetti, non file: serve un
   muxer (webm-muxer/mp4-muxer, MIT, poche decine di KB). Costo piccolo ma è
   una dipendenza nuova da sorvegliare.
3. **L'audio è il problema vero.** `AudioEncoder` codifica Opus ovunque e AAC
   solo dove il sistema lo concede (niente AAC su alcuni Chrome/Linux): un
   MP4 con Opus non si apre sulle cose Apple. Oggi ffmpeg.wasm fa AAC e
   l'MP4 funziona ovunque. Con WebCodecs l'MP4 universale resta a rischio
   audio, oppure si tengono DUE motori.

## Il conto dei benefici

- 31 MB di core non si scaricano più (WebCodecs pesa zero);
- l'encoding in hardware è più veloce del wasm single-thread;
- una sola descrizione dell'animazione (l'anteprima) invece di due lingue.

## Il verdetto proposto a Marco

**Restiamo dove siamo ADESSO; si riapre con le animazioni.** Le animazioni
(voce 12/reel) chiederanno comunque il compositing per-frame su canvas, e in
quel momento la strada WebCodecs smette di essere una riscrittura e diventa
un riuso dell'anteprima — col muxer WebM (VP9/Opus) per cominciare, l'MP4
universalissimo solo se l'audio si risolve. Fino ad allora ffmpeg.wasm fa
il suo lavoro, self-hostato e prevedibile.

La decisione («restiamo» / «si va» / «si va, ma solo WebM») è di Marco.
