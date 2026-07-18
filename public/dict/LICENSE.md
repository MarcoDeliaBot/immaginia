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
