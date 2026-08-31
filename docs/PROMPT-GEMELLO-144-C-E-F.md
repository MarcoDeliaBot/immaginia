# PROMPT — VOCE 144, RESIDUI C/E/F: sei difetti di navigazione e scrittura (Gemello, a rotazione)

> La voce 144 ha già A (blocchi contenuto), B (persistenza sottocategorie) e D
> (anteprime template con onError) consegnati il 18/8. Restano tre difetti con
> diagnosi già registrata. Un commit per difetto, ognuno con le sue prove.
> Ramo nuovo da `origin/main`: `gemello/144-residui`. Regola 23: la ricevuta è
> il commit pushato. MAI fondere su main.

## C — il cursore dell'editor testo non coincide col grafema

**Difetto registrato**: il punto di inserimento (caret) di Fabric non sta dove
l'utente vede il carattere, in condizioni particolari. La diagnosi chiede
misura prima della cura: testo normale vs grassetto, font già caricato vs font
lazy, zoom 25/50/100/200%, ridimensionamento dell'oggetto.
1. Prima la PROVA che riproduce (rossa): fotografa la geometria del caret e
   confrontala col rettangolo del grafema sotto `measurementBasis` di Fabric
   nelle condizioni elencate.
2. Poi la cura minima: quasi sempre è il calcolo della scala applicato due
   volte (zoom × scaleX) o il font sostitutivo misurato prima che l'`@font-face`
   vero sia caricato (`document.fonts.load` prima della misura).
3. Controprova: indebolita la cura, la prova torna rossa.

## E — il correttore italiano non conosce parole comuni

**Difetto registrato**: `public/dict/it.txt` non contiene «elettricista», quindi
il motore la segnala davvero. ⚠️ Vietato inserire la singola parola a mano — la
diagnosi lo vieta esplicitamente.
1. Costruisci il corpus: parti da un elenco di parole italiane di frequenza
   comune con licenza libera (verifica la fonte PRIMA: niente liste senza
   licenza dichiarata), includi le forme flesse più comuni, fondi col file
   esistente senza duplicati, ordina, dichiara provenienza e licenza in
   testa al file.
2. Misura: precisione e falsi positivi su un campione di frasi vere (dieci
   frasi di lavoro reale bastano, scritte nella prova).
3. «Aggiungi al dizionario» dell'utente deve continuare a funzionare (prova).
4. Peso: il dizionario parte col primo pannello di testo? Se il file cresce
   molto, il caricamento va differito come gli altri motori pigri — misura con
   `npm run test:budgets` e riporta.

## F — «Tutti i formati» come vista, non come sesta copia

**Difetto registrato**: introdurre `all` come vista vera: gli stessi formati
raggruppati per destinazione, le cinque categorie esistenti, formato
personalizzato, accessibile da tastiera e lettore di schermo, telefono.
1. La mappa vista→sottocategorie della 144-B (`sottocategorie-elementi.ts`)
   è il modello da imitare: dati puri con testid, il render legge.
2. Prova: la vista `all` mostra TUTTI i formati delle cinque categorie senza
   duplicare i dati (stesso array sorgente), la navigazione da tastiera ci
   arriva e ci torna, i testid sono unici.

## Cancelli finali
```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit && npm run test:budgets
node e2e/run.mjs <le prove nuove>
```
Ricevuta a Marco: hash dei commit (uno per difetto), per ognuno la frase
«riprodotto → cura → controprova», i numeri dei gate verbatim.
NON toccare: ROADMAP/STATO/DOVE-SIAMO, gli 8 test rossi (altro incarico),
nessun gate indebolito.
