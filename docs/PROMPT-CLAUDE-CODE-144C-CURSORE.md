# INCARICO 2 di 2 — Claude Code: voce 144-C, il cursore dell'editor testo non coincide col grafema

> Assegnato il 31/8, ordine di Marco. **Parte SOLO dopo chiuso l'incarico 1**
> (voce 195, `docs/PROMPT-CLAUDE-CODE-195-NODE-V8.md`): prima si stabilizza la
> macchina, poi si cura il difetto più delicato. Ramo nuovo da `origin/main`:
> `claude/144c-cursore`. Regola 23: la ricevuta è il commit pushato. MAI fondere
> o pushare su `main`. Prerequisito: login valido (`claude auth status`).

## Il difetto

Il punto di inserimento (caret) di Fabric non sta dove l'utente vede il
carattere, in condizioni particolari. Le condizioni della diagnosi registrata:
testo normale vs grassetto · font già caricato vs font lazy · zoom
25/50/100/200% · oggetto ridimensionato · riapertura del progetto.

⚠️ **Perché è l'incarico più delicato in coda**: chi usa Immaginia scrive testo
tutto il giorno. Una cura che sistema il caso raro e rompe la scrittura normale
è PEGGIO del difetto. Il rischio non è la complessità del fix: è la regressione.

## Il metodo (l'ordine non si negozia)

1. **RIPRODUZIONE MISURATA, non a occhio**: una prova che fotografa la
   geometria del caret e la confronta col rettangolo del grafema nelle
   condizioni elencate. Rossa su `main` in almeno una condizione. Se non
   riesci a riprodurla in NESSUNA condizione: FERMATI, rapporto con le misure
   fatte — «non riproducibile» è un esito onesto e chiude il giro.
2. **Diagnosi scritta nel commit**: qual è la grandezza sbagliata? I sospetti
   naturali: zoom applicato due volte (zoom della tela × scala
   dell'oggetto) · misura fatta col font sostitutivo prima che l'`@font-face`
   vero sia caricato (`document.fonts.load` prima di misurare) · confusione
   fra scala dell'oggetto e zoom nel calcolo del punto.
3. **CURA MINIMA**: il minimo intervento che fa passare la prova. VIETATO
   rifattorizzare il motore del testo, vietato toccare altre voci. Se il fix
   supera una manciata di righe del motore di misura: fermati e scrivi il
   rapporto invece di procedere.
4. **CONTROPROVA obbligatoria**: indebolita la cura, la prova torna rossa.
   Documentata nel commit.
5. **NON-REGRESSIONE**: `e2e/test-editor-keys.mjs` e `e2e/test-video-subtitles.mjs`
   (la scrittura esistente) verdi, `npm run test:unit` senza rossi nuovi,
   `npm run test:budgets` verde.

## Ricevuta attesa (a Marco, verbatim)

Hash del ramo `claude/144c-cursore` · la condizione riprodotta · la diagnosi in
una frase · la controprova · i gate verdi. La fusione la fa ZCode.
