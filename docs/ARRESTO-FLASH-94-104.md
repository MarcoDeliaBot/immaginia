# ARRESTO — i sette incarichi «Flash» (94, 96, 99, 100, 101, 102, 104)

> Scritto dal cervello di cantiere (secondo cervello) la sera del 4/9/2026, su
> decisione di Marco: «dichiarali persi, scrivi l'arresto». È una consegna, non
> un rinvio: chiude un debito di scheda che nessuno poteva più pagare.

## Il debito

La lettera di ripartenza (`docs/PROMPT-CERVELLO-CANTIERE-RIPARTENZA.md`,
commit 44c49185) elenca fra i debiti di scheda: «le ricevute dei Flash (94, 96,
99, 100, 101, 102, 104) non sono mai state incollate».

## La misura (4/9 sera, su `origin/main` a 44c49185)

Tre misure, come vuole la regola 4 — sui file e sui commit, non sulle liste.

1. **La serie degli incarichi.** Tutti i numeri d'incarico citati nei messaggi
   di commit di `origin/main` (soggetto e corpo, `git log --grep=incarico`):
   6 10 11 12 15 23 24 28 33 34 36 38 40 44 47 72 75 80 82 84 86 87 89 90
   **95 97 98 103** 105 106 107 108 111 112 113 114 115 119 120 122 124 125
   126 127 130 131 162 248. Presenti 95, 97, 98 e 103; **assenti 94, 96, 99,
   100, 101, 102 e 104**. Il buco combacia con la lista della lettera, uno per
   uno.
2. **Le lettere.** In `docs/` non esiste alcun `PROMPT-*` numerato 94-104;
   l'unico file che nomina i sette è la lettera di ripartenza stessa. Le
   lettere dei Flash non sono mai state file.
3. **Il nome.** «Flash» compare in tre commit di `origin/main` (44c49185,
   0363de2d, 72526d7f): nessuno è una ricevuta — i primi due lo citano di
   passaggio, il terzo è l'importazione di un template del 17/7.

Nessun ramo remoto vivo porta uno di quei numeri nel nome. Non c'è quindi un
commit, un ramo o una lettera da cui ricostruire cosa fossero, chi li ha
eseguiti e cosa hanno consegnato.

## Le strade e la decisione

| strada | costo | esito |
|---|---|---|
| Marco fornisce le lettere dalla chat del primo cervello | pulita, ricevute vere | non scelta |
| ricostruire dal contenuto (commit del 3-4/9 senza numero d'incarico) | mezza giornata, esito incerto | scartata |
| **dichiararli persi** | un'ora, e la scheda torna onesta | **scelta da Marco il 4/9** |

## Cosa vuol dire «persi»

- I sette incarichi si chiudono **senza ricevuta**: per la regola 23 non sono
  consegne. Nella scheda Cantiere restano come righe chiuse, con questo
  arresto come riferimento.
- **Nessuna voce di ROADMAP si considera fatta** sulla forza di uno di questi
  sette. Se una voce era stata marcata chiusa perché «l'aveva fatta un Flash»,
  quella chiusura non ha ricevuta: ZCode verifichi nel registro quali voci
  erano coperte dai sette e lo dichiari; il cervello le rimisura sui file prima
  di qualunque conferma.
- Non si riscrivono lettere con gli stessi numeri: se un lavoro va rifatto,
  nasce un incarico nuovo, misurato, con numero nuovo.

## Cosa si chiede a ZCode

1. La corrispondenza incarico → voce per 94, 96, 99, 100, 101, 102 e 104, se la
   possiede (la lettera li nominava: la lista viene da lì).
2. Che nessuna riga di registro venga chiusa citando uno di questi numeri.

## La lezione

Una ricevuta è un commit spinto e leggibile. Sette incarichi passati per una
chat sono sette incarichi che, a chat chiusa, non sono mai esistiti.
