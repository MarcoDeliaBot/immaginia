# Provenienza e licenze dei dizionari

- **it.txt** — elenco di parole italiane (flessioni incluse) dal pacchetto
  npm `an-array-of-italian-words` v1.2.0 di Titus Wormer (wooorm),
  **licenza MIT** (verificata dal registry npm il 18/7/2026).
- **en.aff / en.dic** — dizionario Hunspell inglese dal pacchetto npm
  `dictionary-en` v4.0.0 (wooorm), **licenza (MIT AND BSD)** (verificata
  dal registry npm il 18/7/2026).
- Il pacchetto `dictionary-it` (GPL-3.0) è stato SCARTATO per rispettare
  la regola vincolante n°2 del progetto (niente GPL). L'italiano usa
  l'elenco MIT + suggerimenti a distanza-di-modifica calcolati in casa.
- Motore: `nspell` (MIT) solo per l'inglese; l'italiano usa un Set in
  memoria. Tutto self-hostato, zero CDN.

- **Tranche 2 della voce 144-E (lettera 381, 14/9/2026)** — +67 voci aggiunte
  a mano, su misura dell'italiano del progetto (il corpus delle 12 pagine di
  marketing, 14.348 parole: `docs/prove/381/corpus-italiano.txt`). Tre
  categorie: 24 parole con accento (il pacchetto sorgente NE HA ZERO, e sono
  le parole più frequenti del difetto: però, può, così, già, più, sì...),
  34 forme verbali usate dal prodotto (la categoria «E verbi» del TABELLONE),
  8 nomi propri e termini di prodotto (canva, immaginia, tiktok, visio, flux,
  lepetit, multiformato, puntinata). NESSUN corpus di terzi importato:
  revisione manuale una per una. Elenco: `docs/prove/381/aggiunte-381.txt` (67 voci);
  misura: `scripts/misura-t2-381.mjs` (653 sconosciute sul corpus prima, 587
  dopo — le residue sono artefatti di estrazione e identificatori tecnici,
  non parole italiane).
