// ─────────────────────────────────────────────────────────────────────────────
// LA PROMOZIONE A CORNICE, IN FORME (voce 302, tranche 1 — incarico 240).
//
// «Trasforma in cornice» prende una forma chiusa e la consegna al motore
// delle cornici porta-foto. Le parti di GEOMETRIA stanno qui, pure: le coppie
// diventano tracciato scalato, i tracciati si dichiarano chiusi o aperti.
//
// LETTERA 463: i PREDICATI (`promuovibile`, `eGruppoSvgPromuovibile` e i tipi
// che servono loro) sono usciti in `cornici-leggero.ts` — devono rispondere
// senza scaricare il motore delle cornici, di cui questo modulo ora fa parte
// (lo importa solo `editor-frames.ts`). Qui li ri-esportiamo: le prove
// (`tests/forma-in-cornice-302.test.ts`, `tests/cornice-svg-t3-384.test.ts`)
// continuano a trovarli al loro indirizzo storico.
//
// Zero import da Fabric: stringhe e numeri, provabili senza canvas.
// Prova: tests/forma-in-cornice-302.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

export {
  eGruppoSvgPromuovibile,
  promuovibile,
  TIPI_PROMUOVIBILI,
} from "./cornici-leggero";
export type { FiglioGruppoSvg } from "./cornici-leggero";

/** Le coppie del poligono diventano comandi di tracciato, scalati: `M` la
 *  prima, `L` le altre, `Z` alla chiusura. Le coordinate sono quelle
 *  dell'oggetto (il pathOffset lo ricalcola Fabric con `_setPath`). */
export const tracciatoDaPunti = (
  points: readonly (readonly [number, number])[],
  sx = 1,
  sy = 1,
): string =>
  points
    .map(
      ([x, y], i) =>
        `${i === 0 ? "M" : "L"}${(x * sx).toFixed(2)} ${(y * sy).toFixed(2)}`,
    )
    .join(" ") + " Z";

/** Ogni sottotracciato deve finire con `z`/`Z`: una forma aperta non è una
 *  cornice, è un ghirigoro con dentro una foto che esce dai bordi. */
export const eChiusa = (comandi: string): boolean => {
  const pezzi = comandi
    .split(/M/i)
    .filter((pezzo) => pezzo.trim());
  if (!pezzi.length) return false;
  return pezzi.every((pezzo) => /Z\s*$/i.test(pezzo.trim()));
};

// ── L'SVG A PIÙ TRACCIATI (commit 2) ───────────────────────────────────────

/** Più tracciati figli diventano UN tracciato: ogni figlio trasformato con la
 *  sua matrice, i sottotracciati concatenati e chiusi. I figli con meno di
 *  tre coppie non sono un contorno e vengono ignorati. */
export const unisciTracciati = (
  figli: readonly { coppie: readonly (readonly [number, number])[]; matrice: readonly [number, number, number, number, number, number] }[],
): string =>
  figli
    .filter((figlio) => figlio.coppie.length >= 3)
    .map((figlio) => {
      const [a, b2, c, d2, e, f] = figlio.matrice;
      const coppie = figlio.coppie.map(
        ([x, y]): [number, number] => [
          a * x + c * y + e,
          b2 * x + d2 * y + f,
        ],
      );
      return tracciatoDaPunti(coppie);
    })
    .join(" ")
    .trim();

type Comandi = readonly (readonly (string | number)[])[];

/** Applica la matrice [a b c d e f] a OGNI coppia di coordinate di ogni
 *  comando (anche ai punti di controllo: una curva trasformata affine resta
 *  la stessa curva — niente approssimazioni a vista). */
export const applicaMatriceAComandi = (
  comandi: Comandi,
  matrice: readonly [number, number, number, number, number, number],
): Comandi => {
  const [a, b2, c, d2, e, f] = matrice;
  return comandi.map((comando) => {
    const fuori: (string | number)[] = [comando[0]];
    for (let i = 1; i < comando.length; i += 2) {
      const x = Number(comando[i]);
      const y = i + 1 < comando.length ? Number(comando[i + 1]) : 0;
      fuori.push(a * x + c * y + e);
      if (i + 1 < comando.length) fuori.push(b2 * x + d2 * y + f);
    }
    return fuori;
  });
};

/** I figli dell'SVG diventano UN tracciato: i comandi di ogni figlio
 *  trasformati con la sua matrice, poi concatenati nell'ordine. Il controllo
 *  «chiuso» resta a `eChiusa`, sul risultato. */
export const unisciComandiSvg = (
  figli: readonly { comandi: Comandi; matrice: readonly [number, number, number, number, number, number] }[],
): string =>
  figli
    .map((figlio) =>
      applicaMatriceAComandi(figlio.comandi, figlio.matrice)
        .map((comando) => comando.join(" "))
        .join(" "),
    )
    .join(" ")
    .trim();
