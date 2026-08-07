// ── i18n-add — aggiunge chiavi a TUTTI i 32 dizionari (en.ts fonte + 31) ──
// Uso: node scripts/i18n-add.mjs keys.json
// keys.json = { "chiave": { "en": "...", "it": "...", <lang>: "..." }, ... }
// Regole: en è obbligatorio (fallback per le lingue non specificate).
// Idempotente: se la chiave è già presente in un file, la salta.
// en.ts: inserisce prima di "} as const;"  ·  altri: prima dell'ultimo "};"
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "i18n");
const payloadPath = process.argv[2];
if (!payloadPath) {
  console.error("Uso: node scripts/i18n-add.mjs keys.json");
  process.exit(1);
}
const KEYS = JSON.parse(readFileSync(payloadPath, "utf8"));
const keyList = Object.keys(KEYS);
for (const k of keyList) {
  if (!KEYS[k].en) {
    console.error(`Chiave "${k}" senza valore "en" (obbligatorio).`);
    process.exit(1);
  }
}

const files = readdirSync(DIR).filter((f) => f.endsWith(".ts") && f !== "index.ts");
let touched = 0;

for (const file of files) {
  const lang = file.replace(/\.ts$/, "");
  const path = join(DIR, file);
  let src = readFileSync(path, "utf8");
  // ── ⚠️ NON TUTTI I FILE QUI DENTRO SONO DIZIONARI (7/8) ──────────────────
  // `extra.ts` esporta una FUNZIONE (`export const testoExtra = (chiave) =>`),
  // e la sua parentesi di chiusura e' `};` esattamente come quella di un
  // dizionario. Senza questo controllo lo script ci infilava le chiavi
  // **dentro il corpo della funzione, dopo il `return`**: file rotto, `tsc` in
  // errore su quattro righe, e il guasto scoperto solo al typecheck — cioe'
  // lontano dalla causa. Successo davvero il 7/8 aggiungendo le chiavi del
  // cestino.
  // Il riconoscimento e' sulla FORMA: un dizionario esporta un oggetto che si
  // chiama come la lingua. `chiavi.ts` e `index.ts` cadono da soli.
  if (!new RegExp(`export const ${lang}\\b[^=]*=\\s*\\{`).test(src)) {
    console.error(`⚠ ${file}: non e' un dizionario (nessun \`export const ${lang} = {\`), salto.`);
    continue;
  }
  const isEn = lang === "en";
  const anchor = isEn ? "} as const;" : "};";
  const idx = src.lastIndexOf(anchor);
  if (idx === -1) {
    console.error(`⚠ ${file}: ancora "${anchor}" non trovata, salto.`);
    continue;
  }
  const additions = [];
  for (const k of keyList) {
    if (src.includes(`"${k}"`)) continue; // già presente
    const val = KEYS[k][lang] ?? KEYS[k].en;
    additions.push(`  ${JSON.stringify(k)}: ${JSON.stringify(val)},`);
  }
  if (!additions.length) continue;
  src = src.slice(0, idx) + additions.join("\n") + "\n" + src.slice(idx);
  writeFileSync(path, src);
  touched++;
}
console.log(`✔ ${keyList.length} chiave/i processate su ${files.length} dizionari (${touched} file modificati).`);
