// ─────────────────────────────────────────────────────────────────────────────
// IL GENERATORE A GRIGLIA (voce 246 §3, Fase 3 — richiesta Marco: «almeno 20,
// con immagini non solo testo»).
//
//   npx node scripts/griglia-246-genera.mjs
//
// Produce 20 template (4 layout × 5 temi, con coppia tipografica e palette che
// ruotano in modo deterministico) come JSON fabric in
// `src/features/editor/data/templates/griglia-*.json` e la lista dei prompt
// foto in `scripts/griglia-246-specifiche.json` (che `foto-griglia-246.ts`
// trasforma in immagini AI).
//
// ⚠️ UNA FOTO PER MODELLO, tutto il resto è testo modificabile: è la lezione
// della voce 227 (dieci slot foto = dieci ritagli che nessuno ha fatto).
// ⚠️ Le coordinate qui sotto diventano VERE solo al render: la prova è
// `scripts/renders-griglia-246.mjs`, che le carica nell'editor vero, fotografa
// la tela e fallisce se un oggetto esce dal foglio o il ritaglio è vuoto.
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync, writeFileSync } from "node:fs";

const LAYOUTS = [
  { id: "post", w: 1080, h: 1080 },
  { id: "storia", w: 1080, h: 1920 },
  { id: "scheda", w: 1200, h: 628 },
  { id: "poster", w: 1240, h: 1754 },
];

// Le sei tavolozze del pannello (palette-section.tsx) — [fondo, testo, accento]
const PALETTE = [
  { id: "notte", fondo: "#f8fafc", testo: "#0f172a", accento: "#7c3aed" },
  { id: "terra", fondo: "#efe0cd", testo: "#2f2115", accento: "#b07d52" },
  { id: "menta", fondo: "#ccfbf1", testo: "#0b3b38", accento: "#0f766e" },
  { id: "corallo", fondo: "#ffe4e6", testo: "#4c0519", accento: "#be123c" },
  { id: "grafite", fondo: "#f9fafb", testo: "#111827", accento: "#4b5563" },
  { id: "sole", fondo: "#fef3c7", testo: "#451a03", accento: "#b45309" },
];

// Cinque coppie fra i font bundled già usati dai template esistenti
const COPPIE = [
  { titolo: "Anton", corpo: "Inter" },
  { titolo: "Playfair Display", corpo: "Poppins" },
  { titolo: "Space Grotesk", corpo: "Inter" },
  { titolo: "Oswald", corpo: "Poppins" },
  { titolo: "Arial Black", corpo: "Georgia" },
];

const TEMI = [
  {
    id: "ristorazione",
    titolo: "La serata della pasta fresca",
    sotto: "Ogni venerdì dalle 19:00 · impasto fatto a mano",
    cta: "Prenota un tavolo",
    prompt:
      "fotografia professionale di piatti di pasta fresca italiana su tavolo in legno, luce calda da trattoria, profondità di campo morbida, nessun testo",
  },
  {
    id: "eventi",
    titolo: "Concerto sotto le stelle",
    sotto: "Piazza Grande · sabato 12 settembre · ingresso libero",
    cta: "Programma completo",
    prompt:
      "fotografia di palco all'aperto al tramonto con luci calde e folla in controluce, atmosfera di festival estivo, nessun testo",
  },
  {
    id: "saldi",
    titolo: "Saldi di fine stagione",
    sotto: "Fino al 50% su tutta la collezione · solo per una settimana",
    cta: "Approfittane ora",
    prompt:
      "fotografia di boutique moderna con abiti colorati su appendini e luce naturale intensa, stile editoriale, nessun testo",
  },
  {
    id: "bellezza",
    titolo: "Rituali di bellezza",
    sotto: "Trattamenti viso e corpo con prodotti naturali",
    cta: "Riserva il tuo",
    prompt:
      "fotografia spa di prodotti cosmetici naturali su pietra chiara con fiori e acqua, luce morbida e diffusa, nessun testo",
  },
  {
    id: "immobili",
    titolo: "Casa nuova, vita nuova",
    sotto: "Appartamenti luminosi nel centro storico · consegna immediata",
    cta: "Fissa una visita",
    prompt:
      "fotografia architettonica di soggiorno luminoso con grandi finestre, arredi moderni in toni caldi, luce del mattino, nessun testo",
  },
];

const FOTO_W = 1024;
const FOTO_H = 576; // 16:9: il rapporto della banda foto in ogni layout

const testo = (o) => ({
  type: "textbox",
  text: o.testo,
  originX: "left",
  originY: "top",
  fill: o.colore,
  fontFamily: o.font,
  fontSize: o.size,
  fontWeight: o.peso ?? "normal",
  textAlign: "left",
  width: o.larghezza,
  left: o.x,
  top: o.y,
  objectCaching: false,
  ry: 0,
  rx: 0,
});

const specifiche = [];
let n = 0;
for (const tema of TEMI) {
  for (const layout of LAYOUTS) {
    n += 1;
    const id = `griglia-${tema.id}-${layout.id}`;
    const pal = PALETTE[(n * 2) % PALETTE.length];
    const coppia = COPPIE[(n + 1) % COPPIE.length];
    const { w, h } = layout;

    // La banda foto: 16:9, a tutta larghezza (con margine sul poster/storia)
    const bandaW = Math.min(w, 1080);
    const bandaH = Math.round((bandaW * FOTO_H) / FOTO_W);
    const bandaX = Math.round((w - bandaW) / 2);
    const bandaY = layout.id === "scheda" ? Math.round((h - bandaH) / 2) : 0;
    const testoX = Math.round(w * 0.07);
    const testoW = w - testoX * 2;
    const yTesto = layout.id === "scheda" ? 24 : bandaY + bandaH + Math.round(h * 0.055);

    const oggetti = [
      {
        type: "rect",
        name: "clip",
        left: 0,
        top: 0,
        width: w,
        height: h,
        fill: pal.fondo,
        selectable: false,
        objectCaching: false,
      },
      {
        type: "image",
        name: "foto",
        left: bandaX,
        top: bandaY,
        width: FOTO_W,
        height: FOTO_H,
        scaleX: bandaW / FOTO_W,
        scaleY: bandaH / FOTO_H,
        src: `/templates/foto/${id}.jpg`,
        crossOrigin: "anonymous",
        objectCaching: false,
      },
      // La barretta d'accento: il tocco di colore della palette
      {
        type: "rect",
        name: "accento",
        left: testoX,
        top: yTesto,
        width: 64,
        height: 8,
        fill: pal.acento,
        objectCaching: false,
      },
      testo({
        testo: tema.titolo,
        colore: pal.testo,
        font: coppia.titolo,
        size: layout.id === "scheda" ? 44 : layout.id === "storia" ? 88 : 72,
        peso: "bold",
        larghezza: testoW,
        x: testoX,
        y: yTesto + 28,
      }),
      testo({
        testo: tema.sotto,
        colore: pal.testo,
        font: coppia.corpo,
        size: layout.id === "scheda" ? 20 : 30,
        larghezza: testoW,
        x: testoX,
        y: yTesto + (layout.id === "scheda" ? 88 : layout.id === "storia" ? 200 : 160),
      }),
    ];
    // Il bottone-CTA: pill con il colore d'accento e il testo sopra
    const ctaY = layout.id === "scheda" ? h - 96 : yTesto + (layout.id === "storia" ? 400 : 320);
    oggetti.push(
      {
        type: "rect",
        name: "cta",
        left: testoX,
        top: ctaY,
        width: 360,
        height: 72,
        rx: 36,
        ry: 36,
        fill: pal.acento,
        objectCaching: false,
      },
      testo({
        testo: tema.cta,
        colore: "#ffffff",
        font: coppia.corpo,
        size: 26,
        peso: "bold",
        larghezza: 340,
        x: testoX + 24,
        y: ctaY + 22,
      }),
    );
    const json = {
      version: "5.3.0",
      objects: oggetti,
      background: pal.fondo,
    };
    const percorso = `src/features/editor/data/templates/${id}.json`;
    mkdirSync("src/features/editor/data/templates", { recursive: true });
    writeFileSync(percorso, JSON.stringify(json, null, 1));
    specifiche.push({
      id,
      file: `${id}.jpg`,
      prompt: tema.prompt,
      layout: layout.id,
      tema: tema.id,
      nome: `${tema.titolo} — ${layout.id}`,
    });
  }
}
writeFileSync(
  "scripts/griglia-246-specifiche.json",
  JSON.stringify(specifiche, null, 1),
);
console.log(`scritti ${specifiche.length} template + specifiche foto`);
