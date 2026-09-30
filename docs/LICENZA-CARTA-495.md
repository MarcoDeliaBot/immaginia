# LICENZA DELLA CARTA STAMPABILE (lettera 495, voce 56)

## La dichiarazione scritta della fonte

La pagina https://incompetech.com/graphpaper/ dichiara nel proprio footer
(elemento `<p class="license">`), testo esatto in inglese come pubblicato:

> This file and the PDFs it produces are released under
> [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain).
> <BR>Based on the original Perl graph paper generators by Kevin MacLeod.

## Dati della verifica

- **Indirizzo**: https://incompetech.com/graphpaper/ (la pagina stessa contiene
  il codice dei generatori: funzioni pure senza DOM, nel tag
  `<script id="gp-engine">`, insieme a `dlToPdfOps` e al resto del motore).
- **Data della verifica**: 30 settembre 2026.
- **Licenza**: CC0 1.0 — pubblico dominio
  (https://creativecommons.org/publicdomain/zero/1.0/).
- **Attribuzione alla fonte** (obbligo morale, non legale): i generatori sono
  di **Kevin MacLeod / incompetech.com**, che a sua volta si basa sui
  generatori Perl originali. La dichiarazione è ripetuta in
  `src/features/carta/generatori-carta.ts` (intestazione) e nel pannello
  (chiave `carta.fonte`).

## Il testo completo della licenza CC0 1.0

CC0 1.0 Universal — Summary (dall'atto ufficiale, all'indirizzo citato):
«To the extent possible under law, the person who associated CC0 with this
work has dedicated the work to the commons by waiving all of his or her
copyright and related or neighboring rights to the work worldwide.» — il
testo legale integrale è pubblicato su
https://creativecommons.org/publicdomain/zero/1.0/legalcode.

## Conclusione

La licenza è **CC0 / pubblico dominio nero su bianco**: la condizione
d'arresto della lettera 495 («Se non è CC0 o pubblico dominio nero su
bianco, fermati») NON scatta. Il portamento in `src/features/carta/` è
consentito.
