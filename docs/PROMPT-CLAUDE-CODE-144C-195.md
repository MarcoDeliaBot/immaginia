# INCARICO — Claude Code: voce 144-C (il cursore) + voce 195 (node/V8) — 31/8, ordine di Marco

> Due lavori, due ricevute separate. Ramo nuovo da `origin/main`:
> `claude/144c-cursore` per il primo, `claude/195-node-v8` per il secondo
> (rami separati: fusioni e verifiche indipendenti). Regola 23: la ricevuta è
> il commit pushato e ispezionabile. MAI fondere o pushare su `main`.
> Prerequisito come sempre: login valido (`claude auth status`) prima di partire.

## LAVORO 1 — voce 144-C: il cursore dell'editor testo non coincide col grafema

Il difetto: il punto di inserimento di Fabric non sta dove l'utente vede il
carattere, in condizioni particolari. Le condizioni da questa diagnosi
registrata: testo normale vs grassetto · font già caricato vs font lazy ·
zoom 25/50/100/200% · oggetto ridimensionato · riapertura del progetto.

### Il metodo (l'ordine non si negozia)
1. **RIPRODUZIONE MISURATA, non a occhio**: una prova che fotografa la
   geometria del caret e la confronta col rettangolo del grafema nelle
   condizioni sopra. Deve essere rossa su `main` in almeno una condizione.
   Se NON riesci a riprodurla in nessuna condizione: FERMATI, rapporto con
   le misure fatte — «non riproducibile» è un esito onesto e chiude il giro.
2. **Diagnosi scritta nel commit**: qual è la grandezza sbagliata (zoom
   applicato due volte? misura col font sostitutivo prima del
   `document.fonts.load`? scala dell'oggetto confusa con lo zoom della tela?).
3. **CURA MINIMA**: il minimo intervento che fa passare la prova. Vietato
   rifattorizzare il motore del testo, vietato toccare le altre voci.
4. **CONTROPROVA obbligatoria**: indebolita la cura, la prova torna rossa.
   Documentata nel commit.
5. **NON-REGRESSIONE**: le prove esistenti del testo devono restare verdi —
   `e2e/test-editor-keys.mjs`, `e2e/test-video-subtitles.mjs` per la scrittura,
   più `npm run test:unit` senza rossi nuovi.

⚠️ Questo è il difetto a più alto rischio di regressione della voce: chi usa
Immaginia scrive testo tutto il giorno. Una cura che sistemala il caso raro e
rompe la scrittura normale è PEGGIO del difetto. Se il tuo fix tocca più di
una manciata di righe del motore di misura, fermati e scrivi il rapporto.

## LAVORO 2 — voce 195: `node` muore dentro la garbage collection di V8

I crolli sono sulla TUA macchina: i due core dump in `/var/crash` (17 e 19
agosto, tutti e due da `next build`) mostrano che a morire è il raccoglitore
di rifiuti V8 in un thread di sfondo, senza righe nostre nella pila. Recente
un terzo episodio: il `lint` uscito 139 (SIGSEGV) nel worktree della bonifica,
poi verde con `--max-old-space-size=8192` — diagnosticato come esaurimento di
heap, non lo stesso difetto ma stesso quartiere.

### Il perimetro: INVESTIGAZIONE A TEMPO, non cura a occhi chiusi
1. **Tetto di tempo: mezza giornata di diagnosi.** Oltre, ti fermi e riporti.
2. Minimizza: riesci a riprodurre il crollo con un comando solo (build? lint?
   prove unitarie in parallelo?) e un input piccolo? Documenta la ricetta.
3. Versioni: quale versione di Node usi, il crollo si riproduce su una
   versione LTS adiacente (una sopra o una sotto)? Verifica se è noto upstream
   (issue V8/Node con la stessa firma: «SIGSEGV in background GC»).
4. Le tre cure candidate, in ordine di preferenza: **(a)** versione di Node
   che non crolla (documentata con la ricetta di riproduzione verde);
   **(b)** mitigazione operativa scritta in CLAUDE.md o nello script di prova
   (limiti di heap/parallellismo) col motivo; **(c)** se non è nostro: rapporto
   con il link all'issue upstream e la raccomandazione.
5. ⚠️ Non alzare tetti, non indebolire gate, non toccare gli 8 test rossi
   (altro incarico). Se la cura tocca `package.json` (versione Node via
   `engines`), dichiaralo nel commit: è una decisione che riguarda tutti.

## Ricevuta attesa (a Marco, verbatim)
- Lavoro 1: hash del ramo `claude/144c-cursore`, la condizione riprodotta, la
  diagnosi in una frase, la controprova, i gate verdi.
- Lavoro 2: hash del ramo `claude/195-node-v8`, la ricetta di riproduzione (o
  «non riproducibile» con le misure), la versione Node testata, la cura scelta
  fra (a)/(b)/(c) col motivo.
- La fusione e la pubblicazione sono di ZCode: tu non fondi.
