# PROMPT — VOCE 256: Sottotitoli automatici nel video (Gemello, a rotazione)

> Dalla ricerca repo di Marco del 29/8, con le scelte già scritte nel registro:
> **faster-whisper (MIT)** per la trascrizione con timestamp + **WebAV (MIT)**
> per la composizione nel browser. Soglia browser dichiarata: Chrome 102+,
> ~50 KB gzip. Criterio del registro: il parlato diventa sottotitoli
> sincronizzati, modificabili, esportati col video. Ramo nuovo da `origin/main`:
> `gemello/256-sottotitoli`. Regola 23: commit pushati. MAI fondere su main.

## L'architettura decisa (nel registro — non riaprirla)

1. **Trascrizione**: faster-whisper gira come **servizio self-hosted nostro**
   (stessa strada dell'OCR vero usato dalla voce 115: cerca come
   `e2e/smoke-diapositiva-115.mjs` raggiunge il suo motore self-hostato —
   quel pattern è la casa). L'editor manda l'audio della timeline e riceve
   segmenti `{inizio, fine, testo}` con timestamp.
2. **Composizione**: WebAV nel browser scrive i sottotitoli nel video
   all'esportazione; nel canvas editor sono oggetti testo normali: **modificabili
   riga per riga, spostabili, ristilizzabili** (font, bordo, posizione — la
   forma che già usano i sottotitoli manuali: `test-video-subtitles.mjs`
   ti mostra lo stato esistente, che resta intatto).
3. **Soglia dichiarata**: Chrome 102+, ~50 KB gzip — il caricamento è pigro
   (differito come tesseract/VTracer) e la UI dice cosa succede sui browser
   sotto soglia (niente bug bianco: messaggio dignitoso).

## Le decisioni chiuse da ZCode

1. **L'utente vede SEMPRE la trascrizione prima di applicarla**: la finestra
   mostra i segmenti trovati (con orari), l'utente corregge il testo e poi
   conferma. Mai sottotitoli sparati in tela senza conferma.
2. **I crediti contano**: la trascrizione passa dal conteggio AI esistente
   (`smoke-quota-ai.mjs` e `smoke-consumi-ai.mjs` ti mostrano i binari). Se
   il servizio non risponde, messaggio onesto e zero addebito.
3. **Lingua**: partiamo dall'italiano (voce 257 è il TTS, non questa); il
   modello faster-whisper `small` va bene per la prima tranche, il multilingua
   è una decisione successiva di Marco.
4. **Privacy dichiarata nella UI**: «l'audio viene trascritto sul nostro
   server e non viene conservato» — e deve essere VERO: il servizio non
   persiste audio né trascrizioni (log esclusi).
5. i18n ×37 per ogni etichetta, traduzioni vere.

## Le tranches (una consegnata e provata per volta)

1. **Il servizio**: endpoint self-hosted faster-whisper + client nell'editor
   (unitarie sul client con server finto: risposta buona, lenta, rotta).
2. **Il flusso editor**: «Sottotitoli automatici» nel pannello video → invio
   → revisione segmenti → conferma → oggetti testo in timeline sincronizzati
   (spostabili, ristilizzabili). e2e con un video/audio di prova con parlato
   vero (file piccolo licenza libera, dichiarato).
3. **L'esportazione**: WebAV scrive i sottotitoli nell'MP4 (prova pixel:
   il testo si vede ai timestamp giusti).

## Cancelli finali
```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit && npm run test:budgets   # +50 KB pigri dichiarati: misura e riporta
node e2e/run.mjs <le tue prove nuove>
node e2e/run.mjs e2e/test-video-subtitles.mjs   # i sottotitoli manuali restano intatti
```
Ricevuta a Marco: hash dei commit, gate verbatim, e la dimensione reale del
caricamento pigro. NON toccare ROADMAP/STATO/DOVE-SIAMO, gli 8 rossi, i gate.
