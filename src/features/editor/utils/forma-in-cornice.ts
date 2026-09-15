// ─────────────────────────────────────────────────────────────────────────────
// LA PROMOZIONE A CORNICE, IN FORME (voce 302, tranche 1 — incarico 240).
//
// «Trasforma in cornice» prende una forma chiusa e la consegna al motore
// delle cornici porta-foto. Le parti di GEOMETRIA stanno qui, pure: le coppie
// diventano tracciato scalato, i tracciati si dichiarano chiusi o aperti, e
// i tipi promuovibili sono un elenco che si legge e si discute.
//
// Zero import da Fabric: stringhe e numeri, provabili senza canvas.
// Prova: tests/forma-in-cornice-302.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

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

/** I tipi che possono diventare cornice. Fuori: `image` (è già una foto),
 *  i testi, i gruppi (dove i figli decidono). */
export const TIPI_PROMUOVIBILI = [
  "polygon",
  "path",
  "rect",
  "ellipse",
  "circle",
] as const;

export const promuovibile = (tipo: string): boolean =>
  (TIPI_PROMUOVIBILI as readonly string[]).includes(tipo);

// ── L'SVG A PIÙ TRACCIATI (commit 2) ───────────────────────────────────────

/** Un figlio dell'SVG già letto: le coppie del suo contorno in coordinate
 *  DEL FIGLIO e la matrice che lo mette nel sistema del gruppo. */
export interface FiglioTracciato {
  coppie: readonly (readonly [number, number])[];
  /** [a b c d e f] come `transformPath` di Fabric: x' = a·x + c·y + e. */
  matrice: readonly [number, number, number, number, number, number];
}

/** Più tracciati figli diventano UN tracciato: ogni figlio trasformato con la
 *  sua matrice, i sottotracciati concatenati e chiusi. I figli con meno di
 *  tre coppie non sono un contorno e vengono ignorati. */
export const unisciTracciati = (figli: readonly FiglioTracciato[]): string =>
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

// ── TRANCHE 3 (lettera 384): L'SVG CARICATO DALL'UTENTE ────────────────────
//
// Un SVG caricato entra come GRUPPO di tracciati figli (loadSVGFromString +
// groupSVGElements). La promozione a cornice accetta il gruppo solo se TUTTI
// i figli sono tracciati con i loro comandi: un figlio di altro tipo (testo,
// immagine, cerchio non convertito) dichiara l'SVG fuori portata — la porta
// del menu non compare e non si approssima niente in silenzio.

export interface FiglioGruppoSvg {
  type?: string;
  /** I comandi del tracciato, come li conserva Fabric: ["M", x, y, ...]. */
  path?: unknown;
}

export const eGruppoSvgPromuovibile = (
  figli: readonly FiglioGruppoSvg[],
): boolean =>
  figli.length > 0 &&
  figli.every(
    (f) =>
      f.type === "path" &&
      Array.isArray(f.path) &&
      (f.path as unknown[]).length >= 2 &&
      // gli archi («A») non si trasformano con una matrice affine: un SVG che
      // li usa resta fuori portata finché la conversione non esiste
      !(f.path as unknown[]).some(
        (comando) => String((comando as (string | number)[])[0]).toUpperCase() === "A",
      ),
  );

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
