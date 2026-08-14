// ─────────────────────────────────────────────────────────────────────────────
// LA CATEGORIA DI UN FOGLIO, DEFINITA UNA VOLTA SOLA (voce 38).
//
// La galleria ha sempre dedotto la «categoria» dalla proporzione del foglio —
// niente colonna, niente migrazione. Le soglie pero' vivevano dentro `kindCond`
// come SQL scritto a mano, e il feed ne aveva bisogno anche in TypeScript per
// poter distribuire le categorie dentro una finestra. Due copie delle stesse
// soglie sarebbero derivate al primo formato nuovo: da qui in poi la tabella
// sta qui, e `kindCond` la traduce in SQL invece di riscriverla.
// ─────────────────────────────────────────────────────────────────────────────

export const CATEGORIE_FOGLIO = [
  "post",
  "story",
  "poster",
  "presentation",
  "card",
  "a4",
] as const;

export type CategoriaFoglio = (typeof CATEGORIE_FOGLIO)[number];

/**
 * Una categoria si riconosce o da una misura esatta (l'A4) o da una
 * proporzione con tolleranza. L'ordine conta: si prende la prima che combacia.
 */
export type RegolaCategoria =
  | { categoria: CategoriaFoglio; misura: { larghezza: number; altezza: number } }
  | { categoria: CategoriaFoglio; proporzione: number; tolleranza: number };

export const REGOLE_CATEGORIA: readonly RegolaCategoria[] = Object.freeze([
  { categoria: "a4", misura: { larghezza: 794, altezza: 1123 } },
  { categoria: "post", proporzione: 1, tolleranza: 0.02 },
  { categoria: "story", proporzione: 0.5625, tolleranza: 0.03 },
  { categoria: "presentation", proporzione: 1.7778, tolleranza: 0.03 },
  { categoria: "card", proporzione: 1.9108, tolleranza: 0.05 },
  { categoria: "poster", proporzione: 0.75, tolleranza: 0.03 },
]);

/**
 * La categoria di un foglio, o `null` se non somiglia a nessuna di quelle note
 * (succede: i fogli su misura esistono). `null` NON e' una categoria: due fogli
 * su misura diversi non devono contarsi come «la stessa cosa» nella diversita'.
 */
export const categoriaFoglio = (
  larghezza: number,
  altezza: number,
): CategoriaFoglio | null => {
  if (!(larghezza > 0) || !(altezza > 0)) return null;
  const proporzione = larghezza / altezza;
  for (const regola of REGOLE_CATEGORIA) {
    if ("misura" in regola) {
      if (
        larghezza === regola.misura.larghezza &&
        altezza === regola.misura.altezza
      ) {
        return regola.categoria;
      }
      continue;
    }
    if (Math.abs(proporzione - regola.proporzione) < regola.tolleranza) {
      return regola.categoria;
    }
  }
  return null;
};

/** La proporzione arrotondata: chiave del vincolo di FORMATO (piu' fine della categoria). */
export const chiaveFormato = (larghezza: number, altezza: number): string =>
  altezza > 0 ? (larghezza / altezza).toFixed(2) : "n/d";
