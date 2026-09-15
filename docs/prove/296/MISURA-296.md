# MISURA 296 — Cornici e Collage sono DUE SCHEDE (14/9/2026)

**Incarico 3 (voce 296 — la decisione di Marco del 9/9: «Casa A», due
schermate completamente separate)** · verificato su
`origin/main`@`12c48a1b`. **Zero righe di codice toccate.**

## Il Passo 0 urgente, risposto

La griglia di tessere (fusa il 14/9 con `256a0260`) e la SEPARAZIONE delle
due schede (fusa il 14/9 con `df71b4f6` — «Cornici e Collage: DUE SCHEDE,
non più la stessa pagina») sono **entrambe già in main**. L'incarico è
chiuso da solo: la misura qui sotto lo dimostra al vivo.

## Le prove (scripts/prova-due-schede-296.mjs, build di produzione)

```
✅ la griglia ha la tessera Cornici
✅ la griglia ha la tessera Collage fotografico
✅ le DUE TAB esistono nella scheda (cornici/collage)
✅ dalla tessera Collage: la tab collage è attiva e cornici no
✅ il torna (frames-back-elements) riporta alla griglia
✅ dalla tessera Cornici: tab cornici attiva e collage spenta
✅ la schermata cornici mostra «Sagome da riempire con le tue foto»
✅ la vista collage NON è attiva nella schermata cornici
prova due schede 296: 8 OK, 0 FAIL
```

La vecchia pagina condivisa non c'è più: le due TESSERE aprono la scheda
con la vista giusta pre-selezionata (le tab `cornici-tab-cornici` /
`cornici-tab-collage`, aria-pressed), e il torna riporta alla griglia.

## Le schermate

- `home-tessere-1440.png` — la griglia di 12 tessere
- `scheda-cornici-1440.png` — la schermata Cornici
- `scheda-collage-1440.png` — la schermata Collage

## Nota (fatti, non cure)

- Le tab marcano l'attiva con `aria-pressed` (non `aria-selected`).
- Il resto dell'ecosistema cornici («griglie stampabili» in Sfondi, voce 56)
  è un dominio diverso e non è stato toccato.
