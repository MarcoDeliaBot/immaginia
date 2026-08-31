# INCARICO 1 di 2 — Claude Code: voce 195, `node` muore nella garbage collection di V8

> Assegnato il 31/8, ordine di Marco. **Questo è il PRIMO incarico: fallo prima
> del cursore (144-C).** Se la macchina crolla a caso, non può curare nulla con
> attenzione. Ramo nuovo da `origin/main`: `claude/195-node-v8`. Regola 23: la
> ricevuta è il commit pushato. MAI fondere o pushare su `main`.
> Prerequisito: login valido (`claude auth status`) prima di partire.

## Il fatto

Due core dump in `/var/crash` (17 e 19 agosto, tutti e due da `next build`)
mostrano che a morire è il **raccoglitore di rifiuti di V8 in un thread di
sfondo**, senza righe nostre nella pila. Terzo episodio recente: il `lint`
uscito 139 (SIGSEGV) in un worktree, poi verde con
`--max-old-space-size=8192` — esaurimento di heap, non identico ma stesso
quartiere. La voce 194 ha già smentito l'ipotesi dei «nove file di prova
nativi»: non è il nostro codice di prova.

## Il perimetro: INVESTIGAZIONE A TEMPO, non cura a occhi chiusi

1. **Tetto di tempo: mezza giornata di diagnosi.** Oltre, ti fermi e riporti.
   Una indagine che dura per sempre è essa stessa un difetto.
2. **Minimizza**: riesci a riprodurre il crollo con UN comando solo (build?
   lint? prove unitarie in parallelo?) e un input piccolo? Documenta la
   ricetta esatta — se non si riproduce, «non riproducibile» con le misure
   fatte è un esito onesto e chiude il giro.
3. **Versioni**: quale versione di Node usi? Il crollo si riproduce su una
   LTS adiacente (una sopra, una sotto)? Cerca la firma upstream (issue V8/Node:
   SIGSEGV in background GC durante build/lint) e linka quella che combacia.
4. **Le tre cure candidate, in ordine di preferenza**:
   - **(a)** una versione di Node che non crolla — documentata con la ricetta
     di riproduzione diventata verde;
   - **(b)** mitigazione operativa scritta dove serve (limiti di heap o
     parallelismo negli script di prova/build) col motivo;
   - **(c)** non è nostro: rapporto con il link all'issue upstream e la
     raccomandazione di attesa.
5. ⚠️ Divieti: niente tetti alzati, niente gate indeboliti, niente toccare gli
   8 test rossi (altro incarico). Se la cura tocca `package.json`
   (per esempio `engines` con la versione di Node), dichiaralo nel commit:
   riguarda tutti.

## Ricevuta attesa (a Marco, verbatim)

Hash del ramo `claude/195-node-v8` · la ricetta di riproduzione (o «non
riproducibile» con le misure) · la versione di Node testata · la cura scelta
fra (a)/(b)/(c) col motivo. La fusione la fa ZCode.
