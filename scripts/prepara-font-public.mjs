// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 1 — prepara public/fonts/ dai pacchetti @fontsource.
//
// Per ogni famiglia del catalogo con pacchetto: scrive
//   public/fonts/<slug>/<peso>.css   (@font-face, solo subset latin+latin-ext)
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
const SUBSET_OK = /latin/;
const CARTE = [];

for (const f of fonts) {
  const slug = f.toLowerCase().replace(/\s+/g, "-");
  const dir = path.join("node_modules", "@fontsource", slug);
  if (!fs.existsSync(path.join(dir, "400.css"))) continue; // font di sistema
  const pesiCss = fs
    .readdirSync(dir)
    .filter((x) => /^\d+-?(italic)?\.css$/.test(x))
    .sort();
  const destFamiglia = path.join(DEST, slug);
  fs.mkdirSync(path.join(destFamiglia, "files"), { recursive: true });
  const pesiScritti = [];
  for (const css of pesiCss) {
    const testo = fs.readFileSync(path.join(dir, css), "utf8");
    // tieni solo i blocchi @font-face dei subset latini (il resto farebbe
    // 404: i suoi woff2 non vengono copiati)
    const blocchi = testo.split("@font-face").slice(1);
    const latini = blocchi
      .filter((b) => SUBSET_OK.test(b) && !/(cyrillic|greek|vietnamese|devanagari|hebrew|arabic|tamil|thai|korean|japanese|chinese)/i.test(b))
      .map((b) => "@font-face" + b.slice(0, b.lastIndexOf("}") + 1))
      // solo woff2: il formato legacy raddoppia il peso a parità di glifi
      .map((b) => b.replace(/,?\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/, ""));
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
