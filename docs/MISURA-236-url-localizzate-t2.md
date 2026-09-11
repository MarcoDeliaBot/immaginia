# MISURA 236 — perché la tranche 2 della voce 183 non parte oggi

> Incarico 236 · voce **183** tranche 2 («le tre pagine-strumento prendono
> `/{locale}/…` come la roadmap») · misurato su `origin/main`@`ff3492c3`.
> **Verdetto: arresto alla misura**, sulla condizione scritta nella lettera:
> «Arresto se: **la 233 non è fusa e il suo ramo è sparito**». Entrambe le
> condizioni sono verificate.

## 1 · La dipendenza dalla 233, misurata

La tranche 2 costruisce sopra il meccanismo che la lettera 233 (voce 40,
tranche 3) doveva consegnare per prima:

- `src/lib/percorso-lingua.ts` — il modulo puro con `REDIRECT_PERCORSI`
  (26 voci spostate dal middleware) e `decisionePercorso`, su cui la 236
  aggiunge `PAGINE_LOCALIZZATE = ["roadmap","collage","diagrammi","sottotitoli"]`
  e `alternativePerPagina(slug)`. **Il file non esiste** su `origin/main`
  (`git ls-tree origin/main src/lib/`: nessuna voce `percorso-lingua`).
- Il ramo `gemello2/233-lingue-promesse` **non è su origin**
  (`git ls-remote --heads origin | grep 233`: nessun risultato) e **non è
  locale** (`git branch -a`: nessun ramo). Non c'è nulla da ribasare né da
  includere: il suo commit non esiste più da nessuna parte misurabile.
- Il middleware su main è ancora al formato tranche 1:
  `parti[1] === "roadmap"` (`src/middleware.ts:84`) — la 233 non è passata
  nemmeno in forma diversa.

Senza quel commit, il commit 1 della 236 («il meccanismo») dovrebbe prima
ricreare la 233 intera — che è una lettera a sé, con le sue prove (la sonda
«la home semina la lingua», il blocco redirect 26/26, `test:e2e:roadmap`).

## 2 · Lo stato della zona, misurato (così la tranche 2 riparte veloce)

- Le tre pagine-strumento sono dove la lettera le misura: `/collage`
  (83 righe), `/diagrammi` (94), `/sottotitoli` (80), tutte con `pagina=`
  e l'involucro `ToolLanding` che porta `lang="it"` cablato
  (`tool-landing.tsx:77`).
- La sitemap ha le tre pagine a voce singola (`sitemap.ts:73-75`) — da
  diventare 37 voci con `alternates` ciascuna.
- Il generatore `scripts/traduci-roadmap.mjs` ha il percorso dei contenuti
  cablato: serve il flag `--modulo` prima delle 34 bozze.
- La MISURA-173 (`claude/173-routing-lingua`, NON fusa, 1 commit) resta il
  quadro di classifica delle 12 candidate.

## 3 · Come si riapre

Rilanciare la **233** (una regola nel middleware + il modulo puro, un commit),
poi la **236** così com'è scritta: i tre commit (meccanismo → involucro →
bozze) hanno già il loro piano, i controlli positivi e i criteri di accettazione
nella lettera. In alternativa, se il cervello preferisce, la 236 può inglobare
la 233 come commit 0 — ma quella decisione è del cervello, non dell'esecutore:
i due incarichi hanno «fatto quando» diversi e le prove della 233 (la sonda
sulla home) andrebbero mantenute distinte.

---
*Misura consegnata da Gemello 2 (incarico 236). Nessun file di produzione
toccato; `package.json` e registri intatti.*
