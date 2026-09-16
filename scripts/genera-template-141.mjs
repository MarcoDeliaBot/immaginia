// ─────────────────────────────────────────────────────────────────────────────
// GENERA I TEMPLATE DEL CATALOGO DAL GENERATORE PARAMETRICO (voce 141, t2).
//
// ⚠️ LA STRADA DI INGRESSO, NON AGGIRABILE: ogni template è prodotto da
// `generaLayout` e passa dal CANCELLO DI RESA (`verificaLayout`: contrasto
// WCAG ≥ 4,5 contro il fondo effettivo, nessuna sovrapposizione, tutto nei
// bordi). Se UNO solo fallisce, lo script MUORE senza scrivere niente — non
// esiste un interruttore per scrivere un template bocciato.
//
// Le miniature sono generate dallo STESSO motore: un SVG scritto dagli
// oggetti del layout (rettangoli e testi con le loro posizioni e i loro
// colori) — niente disegnato a mano.
//
// Uso: `node --import tsx scripts/genera-template-141.mjs` → scrive i JSON in
// `src/features/editor/data/templates/` e gli SVG in `public/templates/`.
// Deterministico: stesso lotto, stessi byte.
// ─────────────────────────────────────────────────────────────────────────────

import { writeFileSync, mkdirSync } from "node:fs";
import {
  FORMATI,
  PALETTE_VERIFICATE,
  generaLayout,
  verificaLayout,
} from "../src/features/editor/utils/generatore-layout.ts";

const PATTERNS = ["hero-testo", "centrato", "split-alto-basso", "tre-righe"];
const TITOLO = "Il tuo titolo qui";
const SOTTOTITOLO = "Un sottotitolo chiaro e visibile";
const CONTENUTO = "Questo è un testo di esempio: cliccalo e scrivi quello che vuoi.";

const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Il lotto: 4 formati × 5 palette (pattern a rotazione) = 20 template. */
export const LOTTO = [];
for (const [fi, formato] of FORMATI.entries()) {
  for (const [pi, palette] of PALETTE_VERIFICATE.entries()) {
    const pattern = PATTERNS[(fi + pi) % PATTERNS.length];
    LOTTO.push({ formato, palette, pattern });
  }
}

const fabricDefaults = (o) => ({
  version: "5.3.0",
  originX: "left",
  originY: "top",
  ...o,
});

/** Il render SVG del layout: gli stessi oggetti, disegnati dal motore. */
export const thumbnailSvg = (oggetti, larghezza, altezza) => {
  const parti = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${larghezza}" height="${altezza}" viewBox="0 0 ${larghezza} ${altezza}">`,
  ];
  for (const o of oggetti) {
    if (o.type === "rect") {
      parti.push(
        `<rect x="${o.left}" y="${o.top}" width="${o.width}" height="${o.height}" fill="${o.fill ?? "none"}"/>`,
      );
    } else if (o.type === "textbox" && o.text) {
      const x = o.left;
      const y = o.top + (o.fontSize ?? 16);
      parti.push(
        `<text x="${x}" y="${y}" font-family="sans-serif" font-size="${o.fontSize ?? 16}" font-weight="${o.fontWeight ?? "normal"}" fill="${o.fill ?? "#000"}">${o.text
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")}</text>`,
      );
    }
  }
  parti.push("</svg>");
  return parti.join("\n");
};

/** Genera il lotto: il cancello gira qui e non si aggira. */
export const generaLotto = () =>
  LOTTO.map(({ formato, palette, pattern }) => {
    const layout = generaLayout(
      formato,
      pattern,
      palette,
      TITOLO,
      SOTTOTITOLO,
      CONTENUTO,
    );
    // doppia lettura del cancello: quella interna al generatore E questa,
    // esplicita, così nessun refactoring futuro la può togliere in silenzio
    const esito = verificaLayout(
      layout.oggetti,
      formato.larghezza,
      formato.altezza,
      palette.fondo,
    );
    if (!esito.passa) {
      throw new Error(
        `CANCELLLO DI RESA: "${layout.nome}" bocciato — ${esito.violazioni.join("; ")}`,
      );
    }
    const slugBase = `${slug(formato.nome)}-${pattern}-${slug(palette.nome)}`;
    return {
      slug: slugBase,
      id: `builtin-gen-${slugBase}`,
      name: layout.nome,
      json: JSON.stringify({
        version: "5.3.0",
        objects: layout.oggetti.map(fabricDefaults),
      }),
      width: formato.larghezza,
      height: formato.altezza,
      thumbnailSvg: thumbnailSvg(layout.oggetti, formato.larghezza, formato.altezza),
    };
  });

const diretto = process.argv[1]?.includes("genera-template-141");
if (diretto) {
  const lotto = generaLotto();
  const dirJson = "src/features/editor/data/templates";
  const dirSvg = "public/templates";
  mkdirSync(dirJson, { recursive: true });
  mkdirSync(dirSvg, { recursive: true });
  let byteJson = 0;
  let byteSvg = 0;
  for (const t of lotto) {
    writeFileSync(`${dirJson}/gen-${t.slug}.json`, t.json);
    writeFileSync(`${dirSvg}/gen-${t.slug}.svg`, t.thumbnailSvg);
    byteJson += t.json.length;
    byteSvg += t.thumbnailSvg.length;
  }
  console.log(
    `scritti ${lotto.length} template (tutti passati dal cancello): ${byteJson} B di json, ${byteSvg} B di svg`,
  );
}
