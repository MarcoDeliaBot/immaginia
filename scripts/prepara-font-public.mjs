// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 1 — prepara public/fonts/ dai pacchetti @fontsource.
//
// Per ogni famiglia del catalogo con pacchetto: scrive
//   public/fonts/<slug>/<peso>.css   (@font-face, solo pesi 400/700; subset
//   latini per tutti, con le cornici culturali di TRANCHE 2 che portano
//   anche i PROPRI subset — arabo, devanagari, cirillico, greco)
//   public/fonts/<slug>/files/*.woff2 (solo i file referenziati)
// e genera src/features/editor/utils/font-pesi.ts (famiglia → pesi), che il
// caricatore on-demand usa per iniettare i <link>. I woff2 NON stanno nel
// bundle dell'editor: sono file statici che il browser chiede solo se il
// font viene usato.
// Si rilancia dopo aver aggiunto famiglie o pesi (deterministico).
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ts = execSync(
  'node node_modules/tsx/dist/cli.mjs -e "const {fonts}=require(\'./src/features/editor/catalogs/fonts.ts\'); console.log(JSON.stringify(fonts))"',
  { cwd: process.cwd() },
).toString();
const fonts = JSON.parse(ts);

const DEST = path.join("public", "fonts");

// ── VOCE 37 · TRANCHE 2 — PESI LIMITATI E CORNICI CULTURALI ──
// Si generano SOLO i pesi 400 e 700: sono gli unici che il caricatore
// on-demand (carica-font.ts) chiede mai — gli altri file sarebbero peso morto
// nel repository e nel deploy, mai scaricati da nessuno.
const PESI_OK = ["400.css", "700.css"];
// Per le cornici culturali la regola «solo subset latini» escluderebbe
// esattamente i glifi per cui la famiglia è entrata nel catalogo: qui sotto
// la loro regola di inclusione (il nome del subset sta nel nome file dentro
// ogni blocco @font-face). Per TUTTE le altre resta il filtro latin + lista
// di esclusione di prima.
const SUBSET_FAMIGLIA = {
  amiri: /arabic|latin/,
  cairo: /arabic|latin/,
  tajawal: /arabic|latin/,
  vazirmatn: /arabic|latin/,
  "ibm-plex-sans-arabic": /arabic|latin/,
  "noto-naskh-arabic": /arabic|latin/,
  hind: /devanagari|latin/,
  "rozha-one": /devanagari|latin/,
  eczar: /devanagari|latin/,
  modak: /devanagari|latin/,
  "pt-sans": /cyrillic|latin/,
  "ruslan-display": /cyrillic|latin/,
  cardo: /greek|latin/,
  "gfs-didot": /greek|latin/,
  // LETTERA 451 (voce 121, decisione di Marco del 21/9): i tre alfabeti CJK
  // entrano con i PROPRI subset + il latino, a fette del dizionario.
  "noto-sans-jp": /.+/,
  "noto-sans-kr": /.+/,
  "noto-sans-sc": /.+/,
};
const ESCLUSIONI_PREDEFINITE =
  /(cyrillic|greek|vietnamese|devanagari|hebrew|arabic|tamil|thai|korean|japanese|chinese)/i;
const SUBSET_OK_DEFAULT = /latin/;
const CARTE = [];

for (const f of fonts) {
  const slug = f.toLowerCase().replace(/\s+/g, "-");
  const dir = path.join("node_modules", "@fontsource", slug);
  if (!fs.existsSync(path.join(dir, "400.css"))) continue; // font di sistema
  const subsetOk = SUBSET_FAMIGLIA[slug] ?? null;
  const pesiCss = PESI_OK.filter((x) => fs.existsSync(path.join(dir, x)));
  const destFamiglia = path.join(DEST, slug);
  fs.mkdirSync(path.join(destFamiglia, "files"), { recursive: true });
  const pesiScritti = [];
  for (const css of pesiCss) {
    const testo = fs.readFileSync(path.join(dir, css), "utf8");
    // ⚠️ si RIFILA prima di filtrare: il commento d'intestazione del subset
    // SUCCESSIVO sta in fondo al blocco precedente, e un filtro sul blocco
    // scuro includeva subset per il nome del vicino (il vietnamese passava
    // per il commento «…-latin-…» del blocco dopo lui).
    const blocchi = testo
      .split("@font-face")
      .slice(1)
      .map((b) => b.slice(0, b.lastIndexOf("}") + 1));
    const latini = blocchi
      .filter((b) =>
        subsetOk
          ? subsetOk.test(b) // cornice culturale: i SUOI subset + il latino
          : SUBSET_OK_DEFAULT.test(b) && !ESCLUSIONI_PREDEFINITE.test(b),
      )
      // solo woff2: il formato legacy raddoppia il peso a parità di glifi
      .map((b) =>
        "@font-face" +
        b.replace(/,?\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/, ""),
      );
    if (!latini.length) continue;
    const peso = css.replace(/\.css$/, "");
    let pulito = latini.join("\n");
    // riscrivi i percorsi dei file: ./files/ → /fonts/<slug>/files/
    pulito = pulito.replaceAll("./files/", `/fonts/${slug}/files/`);
    // copia i woff2 referenziati
    for (const m of pulito.matchAll(/\/fonts\/[^)"']+?\.woff2/g)) {
      const rel = m[0].replace(`/fonts/${slug}/files/`, "");
      const da = path.join(dir, "files", rel);
      const a = path.join(destFamiglia, "files", rel);
      if (!fs.existsSync(a)) fs.copyFileSync(da, a);
    }
    fs.writeFileSync(path.join(destFamiglia, `${peso}.css`), pulito);
    pesiScritti.push(peso);
  }
  if (pesiScritti.length) {
    CARTE.push({ famiglia: f, slug, pesi: pesiScritti });
  }
}

const pesiPerFamiglia = Object.fromEntries(
  CARTE.map((c) => [c.famiglia, c.pesi]),
);
const tsOut = `// ─────────────────────────────────────────────────────────────────────────────
// GENERATO da scripts/prepara-font-public.mjs (voce 37, TRANCHE 1).
// Famiglia → pesi disponibili come /fonts/<slug>/<peso>.css.
// ─────────────────────────────────────────────────────────────────────────────

export const FONT_PESI: Record<string, readonly string[]> = {
${CARTE.map((c) => `  ${JSON.stringify(c.famiglia)}: ${JSON.stringify(c.pesi)},`).join("\n")}
};

export const SLUG_FONT: Record<string, string> = {
${CARTE.map((c) => `  ${JSON.stringify(c.famiglia)}: ${JSON.stringify(c.slug)},`).join("\n")}
};
`;
fs.writeFileSync("src/features/editor/utils/font-pesi.ts", tsOut);
console.log("famiglie in public/fonts:", CARTE.length);
