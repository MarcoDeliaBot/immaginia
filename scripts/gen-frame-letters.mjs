// Genera i path SVG delle lettere A-Z e cifre 0-9 da Montserrat 900
// per le cornici porta-immagine ("Frames", stile LidoJS).
// Output: src/features/editor/data/frame-letters.json
// Uso: node scripts/gen-frame-letters.mjs
import opentype from "opentype.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

// opentype.js legge WOFF (non WOFF2): usiamo il .woff di @fontsource
const fontPath = join(
  root,
  "node_modules/@fontsource/montserrat/files/montserrat-latin-900-normal.woff",
);
const font = opentype.parse(
  readFileSync(fontPath).buffer.slice(0), // ArrayBuffer
);

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
const SIZE = 400; // altezza nominale del glifo sul foglio

const out = [];
for (const ch of CHARS) {
  const glyph = font.charToGlyph(ch);
  if (!glyph || glyph.index === 0) continue;
  const path = glyph.getPath(0, 0, SIZE); // baseline a y=0, unità già in px
  const bb = path.getBoundingBox();
  const w = bb.x2 - bb.x1;
  const h = bb.y2 - bb.y1;
  // Trasla in modo che il path parta da (0,0): fabric.Path gestisce da sé
  // l'offset, ma un path normalizzato rende thumbnails e cover-fit banali.
  let d = "";
  for (const cmd of path.commands) {
    switch (cmd.type) {
      case "M":
        d += `M ${(cmd.x - bb.x1).toFixed(2)} ${(cmd.y - bb.y1).toFixed(2)} `;
        break;
      case "L":
        d += `L ${(cmd.x - bb.x1).toFixed(2)} ${(cmd.y - bb.y1).toFixed(2)} `;
        break;
      case "C":
        d += `C ${(cmd.x1 - bb.x1).toFixed(2)} ${(cmd.y1 - bb.y1).toFixed(2)} ${(cmd.x2 - bb.x1).toFixed(2)} ${(cmd.y2 - bb.y1).toFixed(2)} ${(cmd.x - bb.x1).toFixed(2)} ${(cmd.y - bb.y1).toFixed(2)} `;
        break;
      case "Q":
        d += `Q ${(cmd.x1 - bb.x1).toFixed(2)} ${(cmd.y1 - bb.y1).toFixed(2)} ${(cmd.x - bb.x1).toFixed(2)} ${(cmd.y - bb.y1).toFixed(2)} `;
        break;
      case "Z":
        d += "Z ";
        break;
    }
  }
  out.push({
    id: /[0-9]/.test(ch) ? `digit-${ch}` : `letter-${ch}`,
    label: ch,
    path: d.trim(),
    w: +w.toFixed(2),
    h: +h.toFixed(2),
  });
}

const outPath = join(root, "src/features/editor/data/frame-letters.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(out));
console.log(`OK — ${out.length} glifi scritti in ${outPath}`);
