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
  // ── ⚠️ IL FINE RIGA SI LEGGE DAL FILE, NON SI DA' PER SCONTATO (15/8) ──
  // `en.ts` sta in **CRLF**, gli altri 35 dizionari in **LF**. Scrivendo "\n"
  // sempre, dentro `en.ts` finivano righe di tipo misto — e la prima chiave si
  // SALDAVA alla riga precedente («…"See all the plans",\r  "confronto.titolo"»).
  // Resta TypeScript valido, quindi `tsc` non dice niente: il guasto si vede
  // solo dopo, perche' `i18n-traduci.mjs` legge per righe e quella chiave per
  // lui «non esiste in inglese». Cioe' la chiave nasce non traducibile, in
  // silenzio, in tutte le altre lingue.
  // Si guarda la MAGGIORANZA delle righe, non la presenza: un singolo "\r\n"
  // capitato per sbaglio in un file LF non deve convertire tutto il resto.
  const aCapo =
    (src.match(/\r\n/g) || []).length > (src.split("\n").length - 1) / 2 ? "\r\n" : "\n";
  // E l'inserimento comincia sempre su una riga sua. Non basta CONTROLLARE che
  // ci sia gia' un a capo: quello che c'era era una `\r` orfana, che nessun
  // controllo su "\n" avrebbe visto. Quindi si toglie qualunque fine riga
  // davanti all'ancora e se ne rimette uno buono — conservando il rientro
  // dell'ancora, che in un dizionario annidato non e' detto sia a colonna zero.
  let prima = src.slice(0, idx);
  const coda = prima.match(/(?:\r\n|\r|\n)([ \t]*)$/);
  const rientro = coda ? coda[1] : "";
  if (coda) prima = prima.slice(0, prima.length - coda[0].length);
  src = prima + aCapo + additions.join(aCapo) + aCapo + rientro + src.slice(idx);
  writeFileSync(path, src);
  touched++;
}
console.log(`✔ ${keyList.length} chiave/i processate su ${files.length} dizionari (${touched} file modificati).`);
