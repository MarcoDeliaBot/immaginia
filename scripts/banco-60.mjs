// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO VTRACER (voce 60, 29/8) — imagetracerjs (il motore in produzione,
// src/lib/vectorizza.ts) contro VTracer (@visioncortex/vtracer, WASM), sugli
// STESSI byte di input, con le misure che servono per decidere se cambiare
// motore: fedeltà (scarto pixel medio e % di pixel «fuori»), peso dell'SVG
// (grezzo e gzippato), numero di tracciati, tempo.
//
// ── COME SI USANO I MOTORI IN CONFRONTO ──
// Entrambi ricevono lo stesso buffer RGBA8 (image-tracer via imagedataToSVG,
// vtracer via convertPixels): niente riscritture, niente scorciatoie. I tre
// preset imagetracerjs sono COPIA ESATTA di OPZIONI in src/lib/vectorizza.ts —
// se cambiano lì, cambiano qui (il banco misura quello che produce l'app).
//
// ── GLI INPUT ──
// Senza argomenti: 10 loghi SINTETICI generati qui, licenza-puliti per
// costruzione, che coprono le classi di densità vere (mono piatto → rumore).
// Con `--input=cartella/`: tutti i PNG/JPG della cartella (ridotti a lato
// lungo 512, stagliati su bianco) — così Marco può rilanciare il banco sui
// LOGHI VERI senza toccare una riga:
//   node scripts/banco-60.mjs --input=/cartella/con/loghi/
//
// ── DIPENDENZE SOLO PER LA PROVA ──
// vtracer NON entra nel bundle dell'app: è installabile a mano, senza salvare
// nulla nel package.json (zero nuove dipendenze):
//   npm install --no-save @visioncortex/vtracer
// ─────────────────────────────────────────────────────────────────────────────
import { createRequire } from "node:module";
import { readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";

import sharp from "sharp";

const require = createRequire(import.meta.url);

const tracer = require("imagetracerjs");
let vtracer;
try {
  vtracer = require("@visioncortex/vtracer");
} catch {
  console.error(
    "Manca @visioncortex/vtracer: installalo senza salvare\n" +
      "  npm install --no-save @visioncortex/vtracer\n" +
      "(resta fuori dal bundle dell'app: serve solo a questo banco)",
  );
  process.exit(1);
}

const LATO = 512;

// ── i preset del motore di produzione (copia esatta di vectorizza.ts) ───────
const PRESET_IMAGE_TRACER = {
  logo: {
    numberofcolors: 8,
    ltres: 1,
    qtres: 1,
    pathomit: 8,
    rightangleenhance: true,
    blurradius: 0,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
  disegno: {
    numberofcolors: 16,
    ltres: 1,
    qtres: 1,
    pathomit: 8,
    rightangleenhance: false,
    blurradius: 0,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
  foto: {
    numberofcolors: 48,
    ltres: 1,
    qtres: 1,
    pathomit: 4,
    rightangleenhance: false,
    blurradius: 2,
    blurdelta: 40,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
};

// ── i preset vtrainer, una intenzione per ciascuno di quelli nostri ─────────
// La mappa è volutamente minima e dichiarata TUTTA qui: ogni campo è
// riproducibile da chi rilegge il banco.
const PRESET_VTRACER = {
  logo: {
    clustering: "color-cluster",
    mode: "spline",
    filterSpeckle: 8,
    colorPrecision: 8,
    layerDifference: 16,
    cornerThreshold: 60,
    lengthThreshold: 4,
    spliceThreshold: 45,
    pathPrecision: 2,
    maxColors: 8,
    simplify: 1,
    optimize: 2,
  },
  disegno: {
    clustering: "color-cluster",
    mode: "spline",
    filterSpeckle: 4,
    colorPrecision: 16,
    layerDifference: 16,
    cornerThreshold: 60,
    lengthThreshold: 4,
    spliceThreshold: 45,
    pathPrecision: 2,
    maxColors: 16,
    simplify: 1,
    optimize: 2,
  },
  foto: {
    preset: "photo",
    pathPrecision: 2,
    maxColors: 48,
  },
};

// ── i 10 loghi sintetici: SVG scritti qui, rasterizzati con sharp ────────────
// Un generatore pseudo-casuale DETERMINISTICO: le stesse cifre a ogni giro.
const mulberry32 = (seme) => () => {
  seme |= 0;
  seme = (seme + 0x6d2b79f5) | 0;
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const cerchiRumore = (n, seme) => {
  const r = mulberry32(seme);
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = (r() * 512).toFixed(0);
    const y = (r() * 512).toFixed(0);
    const rad = (20 + r() * 90).toFixed(0);
    const h = (r() * 360).toFixed(0);
    s += `<circle cx="${x}" cy="${y}" r="${rad}" fill="hsl(${h},70%,${(30 + r() * 40).toFixed(0)}%)"/>`;
  }
  return s;
};

const lettere = (testo) => {
  // Parole finte a bastoni: lettere a blocchi, nessun font (determinismo).
  const barre = {
    a: [1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1],
    e: [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1],
    i: [1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1],
    m: [1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1],
    g: [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1],
    n: [1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1],
  };
  let x = 40;
  let out = "";
  for (const ch of testo) {
    const b = barre[ch] ?? barre.a;
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++)
        if (b[r * 3 + c])
          out += `<rect x="${x + c * 28}" y="${120 + r * 52}" width="26" height="50" fill="#111"/>`;
    x += 96;
  }
  return out;
};

const LOGHI_SINTETICI = {
  "01-mono": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    <circle cx="256" cy="256" r="140" fill="#0a7f5b"/></svg>`,
  "02-duo": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    <rect x="80" y="120" width="352" height="120" rx="18" fill="#123f8f"/>
    <rect x="80" y="280" width="352" height="120" rx="18" fill="#e8b21f"/></svg>`,
  "03-flat4": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    <circle cx="196" cy="200" r="110" fill="#d5382e"/>
    <rect x="240" y="120" width="180" height="180" fill="#1c4fa0"/>
    <path d="M120 320 L400 320 L260 460 Z" fill="#f0a92d"/>
    <circle cx="340" cy="390" r="55" fill="#2f8f4e"/></svg>`,
  "04-flat8": (() => {
    const palette = ["#d5382e", "#1c4fa0", "#f0a92d", "#2f8f4e", "#7b3fa0", "#e07b2f", "#1f9e9e", "#8a2f5c"];
    const r = mulberry32(7);
    let s = "";
    for (let i = 0; i < 16; i++) {
      s += `<circle cx="${(r() * 512).toFixed(0)}" cy="${(r() * 512).toFixed(0)}" r="${(30 + r() * 70).toFixed(0)}" fill="${palette[i % 8]}"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>${s}
    <rect x="140" y="140" width="232" height="232" fill="#fff" rx="24"/></svg>`;
  })(),
  "05-testo": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    ${lettere("imagem")}</svg>`,
  "06-dettaglio": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    ${Array.from({ length: 24 }, (_, i) => `<line x1="60" y1="${90 + i * 14}" x2="452" y2="${70 + i * 15}" stroke="#223" stroke-width="2"/>`).join("")}
    <circle cx="256" cy="256" r="80" fill="none" stroke="#c33" stroke-width="2"/></svg>`,
  "07-sfumato": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff5f6d"/><stop offset="1" stop-color="#5b2c8d"/></linearGradient></defs>
    <rect width="512" height="512" fill="#fff"/>
    <path d="M256 90 C 380 90 430 200 400 300 C 370 400 140 410 110 300 C 85 200 140 90 256 90 Z" fill="url(#g)"/></svg>`,
  "08-logo-su-foto": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#87a"/>
    ${cerchiRumore(30, 21)}
    <circle cx="256" cy="256" r="120" fill="#fff"/>
    <path d="M196 256 L246 306 L330 200" stroke="#0a7f5b" stroke-width="26" fill="none" stroke-linecap="round"/></svg>`,
  "09-foto": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8ec9ff"/><stop offset="1" stop-color="#e8f4ff"/></linearGradient></defs>
    <rect width="512" height="512" fill="url(#c)"/>
    ${cerchiRumore(40, 5)}
    <ellipse cx="256" cy="420" rx="300" ry="120" fill="#3f7d3a"/></svg>`,
  "10-rumore": `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    ${cerchiRumore(120, 99)}</svg>`,
};

// ── pipeline di misura ──────────────────────────────────────────────────────

/** SVG → buffer RGBA8 (RGBA pieno: entrambi i motori vogliono gli stessi byte). */
const svgARgba = async (svg) => {
  const { data, info } = await sharp(Buffer.from(svg))
    .resize(LATO, LATO)
    .flatten({ background: "#ffffff" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== LATO || info.height !== LATO)
    throw new Error(`dimensioni inattese ${info.width}x${info.height}`);
  return new Uint8Array(data);
};

/** File PNG/JPG della cartella di Marco → stesso identico formato. */
const fileARgba = async (file) => {
  const { data } = await sharp(file)
    .resize(LATO, LATO, { fit: "inside", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Uint8Array(data);
};

/** I pixel dell'SVG prodotto, per confrontarli con l'originale. */
const svgAPixel = async (svg) => {
  const { data } = await sharp(Buffer.from(svg))
    .resize(LATO, LATO)
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data;
};

/** Fedeltà: scarto medio per canale (0–100) e % di pixel con canale > 32.
 * `originale` è RGBA (passo 4), `confronto` è RGB (passo 3): si cammina
 * pixel per pixel, non byte per byte. */
const fedelta = (originale, confronto) => {
  let somma = 0;
  let fuori = 0;
  const n = originale.length / 4;
  for (let p = 0; p < n; p++) {
    const i4 = p * 4;
    const i3 = p * 3;
    const dr = Math.abs(originale[i4] - confronto[i3]);
    const dg = Math.abs(originale[i4 + 1] - confronto[i3 + 1]);
    const db = Math.abs(originale[i4 + 2] - confronto[i3 + 2]);
    somma += (dr + dg + db) / 3;
    if (Math.max(dr, dg, db) > 32) fuori++;
  }
  return { scarto: (somma / n / 255) * 100, fuori: (fuori / n) * 100 };
};

const contaTracciati = (svg) => (svg.match(/<path/g) ?? []).length;

const tracedImagetracer = (rgba, preset) =>
  tracer.imagedataToSVG(
    { width: LATO, height: LATO, data: rgba },
    PRESET_IMAGE_TRACER[preset],
  );

const tracedVtracer = (rgba, preset) =>
  vtracer.convertPixels(rgba, LATO, LATO, PRESET_VTRACER[preset]);

// ── raccolta input ──────────────────────────────────────────────────────────
const argInput = process.argv
  .find((a) => a.startsWith("--input="))
  ?.split("=")[1];

const input = [];
if (argInput) {
  const estensioni = new Set([".png", ".jpg", ".jpeg", ".bmp", ".gif"]);
  const file = readdirSync(argInput)
    .filter((f) => estensioni.has(path.extname(f).toLowerCase()))
    .sort();
  if (file.length === 0) {
    console.error(`In ${argInput} non c'è nessun PNG/JPG.`);
    process.exit(1);
  }
  for (const f of file) {
    input.push({
      nome: path.basename(f, path.extname(f)),
      rgba: await fileARgba(path.join(argInput, f)),
    });
  }
  console.log(`input da ${argInput}: ${input.length} file`);
} else {
  for (const [nome, svg] of Object.entries(LOGHI_SINTETICI)) {
    input.push({ nome, rgba: await svgARgba(svg) });
  }
  console.log(`input sintetici: ${input.length} loghi (${LATO}×${LATO})`);
}

// ── la matrice: input × {imagetracerjs, vtracer} × {logo, disegno, foto} ────
const PRESET = ["logo", "disegno", "foto"];
const righe = [];
for (const { nome, rgba } of input) {
  for (const preset of PRESET) {
    for (const [motore, traced] of [
      ["imagetracerjs", tracedImagetracer],
      ["vtracer", tracedVtracer],
    ]) {
      const t0 = performance.now();
      let svg;
      try {
        svg = traced(rgba, preset);
      } catch (e) {
        righe.push({ nome, motore, preset, errore: String(e.message ?? e) });
        continue;
      }
      const ms = performance.now() - t0;
      const pixel = await svgAPixel(svg);
      const { scarto, fuori } = fedelta(rgba, pixel);
      righe.push({
        nome,
        motore,
        preset,
        scarto: +scarto.toFixed(2),
        fuori: +fuori.toFixed(1),
        kb: +(Buffer.byteLength(svg) / 1024).toFixed(1),
        kbGzip: +(gzipSync(Buffer.from(svg)).length / 1024).toFixed(1),
        tracciati: contaTracciati(svg),
        ms: Math.round(ms),
      });
    }
  }
}

// ── il report ───────────────────────────────────────────────────────────────
const fmt = (v) => (v === undefined ? "—" : String(v));
const riga = (r) =>
  `| ${r.nome} | ${r.motore} | ${r.preset} | ${fmt(r.scarto)} | ${fmt(r.fuori)} | ${fmt(r.kb)} | ${fmt(r.kbGzip)} | ${fmt(r.tracciati)} | ${fmt(r.ms)} |`;

const medie = {};
for (const motore of ["imagetracerjs", "vtracer"]) {
  for (const preset of PRESET) {
    const g = righe.filter(
      (r) => r.motore === motore && r.preset === preset && !r.errore,
    );
    const media = (k) => g.reduce((s, r) => s + r[k], 0) / g.length;
    medie[`${motore}.${preset}`] = {
      scarto: +media("scarto").toFixed(2),
      fuori: +media("fuori").toFixed(1),
      kb: +media("kb").toFixed(1),
      kbGzip: +media("kbGzip").toFixed(1),
      tracciati: Math.round(media("tracciati")),
      ms: Math.round(media("ms")),
      n: g.length,
    };
  }
}

console.log("\n── MEDIE PER PRESET ──");
console.log(
  "| motore | preset | scarto medio % | pixel>32 % | KB | KB gzip | tracciati | ms |",
);
console.log("|---|---|---|---|---|---|---|---|");
for (const [k, m] of Object.entries(medie)) {
  const [motore, preset] = k.split(".");
  console.log(
    `| ${motore} | ${preset} | ${m.scarto} | ${m.fuori} | ${m.kb} | ${m.kbGzip} | ${m.tracciati} | ${m.ms} |`,
  );
}

const errori = righe.filter((r) => r.errore);
if (errori.length) {
  console.log("\n── ERRORI ──");
  for (const e of errori) console.log(`${e.nome} ${e.motore}/${e.preset}: ${e.errore}`);
}

console.log("\n── MATRICE COMPLETA ──");
console.log(
  "| input | motore | preset | scarto % | pixel>32 % | KB | KB gzip | tracciati | ms |",
);
console.log("|---|---|---|---|---|---|---|---|---|");
for (const r of righe) console.log(riga(r));
