// ─────────────────────────────────────────────────────────────────────────────
// GENERATORE DELLE GRIGLIE STAMPABILI (voce 56, incarico 137).
//
// Genera TRE modelli Fabric in A4 a 300 DPI (2480×3508 px — valore di
// prodotto), ognuno con UN SOLO oggetto: un rect a piena pagina il cui fill
// è un pattern SVG (data URL). Un oggetto, non 2.500 linee: leggero al
// caricamento e pulito in export PDF.
//
// Genera anche le TRE miniature SVG in public/templates/griglia-<nome>.svg:
// lo stesso pattern su una tavola piccola, scrittura DETERMINISTICA (stesso
// input, stessi byte — la prova le confronta).
//
// Conversione: 1 mm = 300/25.4 px = 11.811 px (300 DPI / 25.4 mm per pollice).
// Rilancio: node scripts/genera-griglie.mjs   (per 4 mm, A3 o varianti)
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const DPI = 300;
const MM = DPI / 25.4; // px per mm
const LARGHEZZA = Math.round(210 * MM); // 2480
const ALTEZZA = Math.round(297 * MM); // 3508

const GRIGLIE = [
  { id: "quadretti", nome: "Quadretti 5 mm — A4", passoMm: 5, tipo: "quadretti", colore: "#BFC5CE", spessore: 3 },
  { id: "puntinata", nome: "Puntinata 5 mm — A4", passoMm: 5, tipo: "puntinata", colore: "#9AA3AE", raggio: 2 },
  { id: "isometrica", nome: "Isometrica 10 mm — A4", passoMm: 10, tipo: "isometrica", colore: "#C9CED6", spessore: 1 },
];

const px = (mm) => Math.round(mm * MM);

// ── piastrella SVG del pattern (data URL per il fill Fabric) ──
function piastrella(g) {
  const p = px(g.passoMm);
  if (g.tipo === "quadretti")
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${p}" height="${p}"><path d="M ${p} 0 L 0 0 0 ${p}" fill="none" stroke="${g.colore}" stroke-width="${g.spessore}"/></svg>`;
  if (g.tipo === "puntinata")
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${p}" height="${p}"><circle cx="${g.raggio}" cy="${g.raggio}" r="${g.raggio}" fill="${g.colore}"/></svg>`;
  // isometrica: rombo (tre famiglie di linee a 60°)
  const h = Math.round(p * Math.sin((60 * Math.PI) / 180));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${p}" height="${h * 2}"><path d="M 0 0 L ${p / 2} ${h} L ${p} 0 M ${p / 2} ${h} L ${p / 2} ${h * 2} M 0 ${h * 2} L ${p / 2} ${h} L ${p} ${h * 2}" fill="none" stroke="${g.colore}" stroke-width="${g.spessore}"/></svg>`;
}

// ── miniatura: la stessa tavola in piccolo (300 px di larghezza) ──
function miniatura(g) {
  const w = 300;
  const h = Math.round((w * ALTEZZA) / LARGHEZZA);
  const p = px(g.passoMm);
  let tratti = "";
  if (g.tipo === "quadretti") {
    for (let x = p; x < w; x += p)
      tratti += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${g.colore}" stroke-width="1"/>`;
    for (let y = p; y < h; y += p)
      tratti += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${g.colore}" stroke-width="1"/>`;
  } else if (g.tipo === "puntinata") {
    for (let x = p / 2; x < w; x += p)
      for (let y = p / 2; y < h; y += p)
        tratti += `<circle cx="${x}" cy="${y}" r="${g.raggio}" fill="${g.colore}"/>`;
  } else {
    for (let y = p; y < h; y += p) {
      tratti += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${g.colore}" stroke-width="1"/>`;
      for (let x = 0; x < w; x += p) {
        tratti += `<line x1="${x}" y1="${y}" x2="${x + p / 2}" y2="${y + p}" stroke="${g.colore}" stroke-width="1"/>`;
        tratti += `<line x1="${x + p / 2}" y1="${y}" x2="${x + p}" y2="${y}" stroke="${g.colore}" stroke-width="1"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#ffffff"/>${tratti}</svg>`;
}

for (const g of GRIGLIE) {
  const piastrellaDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(piastrella(g)).replaceAll("'", "%27")}`;

  const json = {
    version: "5.3.0",
    objects: [
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width: LARGHEZZA,
        height: ALTEZZA,
        fill: {
          type: "pattern",
          source: piastrellaDataUrl,
          repeat: "repeat",
        },
        selectable: false,
        evented: false,
        name: `griglia-${g.id}`,
      },
    ],
    background: "#ffffff",
  };

  const percorsoJson = `src/features/editor/data/templates/griglia-${g.id}.json`;
  mkdirSync(dirname(percorsoJson), { recursive: true });
  writeFileSync(percorsoJson, JSON.stringify(json, null, 2) + "\n");

  const percorsoMiniatura = `public/templates/griglia-${g.id}.svg`;
  mkdirSync(dirname(percorsoMiniatura), { recursive: true });
  writeFileSync(percorsoMiniatura, miniatura(g));

  console.log(`generata griglia-${g.id}: json + miniatura svg`);
}
