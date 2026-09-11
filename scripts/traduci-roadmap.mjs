// ─────────────────────────────────────────────────────────────────────────────
// TRADUCI-ROADMAP (voce 186) — il meccanismo per aprire un nuovo locale della
// roadmap pubblica, senza toccare a mano il TypeScript.
//
// ── I TRE COMANDI ──
//   npx tsx scripts/traduci-roadmap.mjs estrai  es
//       → scrive roadmap-bozze/es.json con TUTTE le stringhe della lingua
//         base (en): chi traduce riempie i valori, senza cercare le chiavi.
//   npx tsx scripts/traduci-roadmap.mjs applica es roadmap-bozze/es.json
//       → valida il JSON (tutte le chiavi, niente vuoti, array lunghi quanto
//         l'originale), genera il blocco TS con l'intestazione BOZZA e lo
//         inserisce in contenuti.ts: const + riga in CONTENUTI + codice in
//         BOZZE_NON_VERIFICATE.
//   npx tsx scripts/traduci-roadmap.mjs verifica es
//       → la revisione umana è fatta: il codice esce da BOZZE_NON_VERIFICATE.
//
// ── LA REGOLA DELLA BOZZA ──
// Una traduzione assistita (da un modello o da chiunque) entra SEMPRE come
// bozza: il codice del locale finisce in `BOZZE_NON_VERIFICATE` (contenuti.ts)
// finché una persona non la rilegge. Nessuna traduzione nasce verificata.
//
// Serve tsx perché importa il modulo TS dei contenuti per leggere la base:
//   npx tsx scripts/traduci-roadmap.mjs <comando> …
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const CONTENUTI_ROADMAP = join(RADICE, "src", "app", "(marketing)", "roadmap", "contenuti.ts");
// VOCE 183 T2 (lettera 236): `--modulo` punta il generatore a un altro file
// di contenuti con la stessa forma (default: la roadmap, com'era).
const idxModulo = process.argv.indexOf("--modulo");
const MODULO = idxModulo > 0 ? process.argv[idxModulo + 1] : null;
const CONTENUTI = MODULO
  ? join(RADICE, MODULO)
  : CONTENUTI_ROADMAP;
// il nome del tipo scritto nei blocchi e cercato nell'elenco CONTENUTI:
// la roadmap usa ContenutiRoadmap; altri moduli possono chiamarlo diversamente.
const idxTipo = process.argv.indexOf("--tipo");
const TIPO = idxTipo > 0 ? process.argv[idxTipo + 1] : "ContenutiRoadmap";
const CARTELLA_BOZZE = join(RADICE, "roadmap-bozze");

const rimuoviModulo = (argv) => {
  const i = argv.indexOf("--modulo");
  if (i > 0) argv.splice(i, 2);
  return argv;
};
rimuoviModulo(process.argv);

const COMANDO = process.argv[2];
const LOCALE = process.argv[3];
const PERCORSO_JSON = process.argv[4];

if (!COMANDO || !LOCALE) {
  console.error("Uso: npx tsx scripts/traduci-roadmap.mjs <estrai|applica|verifica> <locale> [bozza.json]");
  process.exit(1);
}

const contenutiModulo = await import(
  pathToFileURL(CONTENUTI).href
);
const { LINGUA_BASE, BOZZE_NON_VERIFICATE } = contenutiModulo;
const base = contenutiModulo.CONTENUTI[LINGUA_BASE];

const CHIAVI_STRINGA = Object.keys(base).filter((k) => typeof base[k] === "string");
const CHIAVI_LISTA = Object.keys(base).filter((k) => Array.isArray(base[k]));

const leggiFonte = () => readFileSync(CONTENUTI, "utf8");

if (COMANDO === "estrai") {
  mkdirSync(CARTELLA_BOZZE, { recursive: true });
  const destinazione = join(CARTELLA_BOZZE, `${LOCALE}.json`);
  if (existsSync(destinazione)) {
    console.error(`esiste già ${destinazione}: non lo sovrascrivo.`);
    process.exit(1);
  }
  const scheletro = { _locale: LOCALE, _verificato: false };
  for (const k of CHIAVI_STRINGA) scheletro[k] = base[k];
  for (const k of CHIAVI_LISTA) {
    scheletro[k] = Array.isArray(base[k][0])
      ? base[k].map((voce) => ({ title: voce.title, text: voce.text }))
      : [...base[k]];
  }
  writeFileSync(destinazione, JSON.stringify(scheletro, null, 2) + "\n");
  console.log(`scritto ${destinazione}: traduci i valori, poi applica.`);
  process.exit(0);
}

if (COMANDO === "verifica") {
  const src = leggiFonte();
  if (!src.includes(`"${LOCALE}"`) || !BOZZE_NON_VERIFICATE.includes(LOCALE)) {
    console.log(`"${LOCALE}" non risulta una bozza non verificata: niente da fare.`);
    process.exit(0);
  }
  const nuovaLista = BOZZE_NON_VERIFICATE.filter((l) => l !== LOCALE);
  const dopo =
    nuovaLista.length > 0
      ? `export const BOZZE_NON_VERIFICATE: readonly string[] = ${JSON.stringify(nuovaLista)};`
      : `export const BOZZE_NON_VERIFICATE: readonly string[] = [];`;
  const cercata = src.match(/export const BOZZE_NON_VERIFICATE: readonly string\[\] = \[[^\]]*\];/);
  if (!cercata) {
    console.error("non trovo BOZZE_NON_VERIFICATE in contenuti.ts");
    process.exit(1);
  }
  writeFileSync(CONTENUTI, src.replace(cercata[0], dopo));
  console.log(`"${LOCALE}" verificato da una persona: uscito dalle bozze.`);
  process.exit(0);
}

if (COMANDO === "applica") {
  if (!PERCORSO_JSON) {
    console.error("applica richiede il percorso del JSON: applica es roadmap-bozze/es.json");
    process.exit(1);
  }
  if (!/^[a-z]{2}(_[a-z]{2})?$/.test(LOCALE)) {
    console.error("codice locale non valido (usare `es` o `pt_br`)");
    process.exit(1);
  }
  const src = leggiFonte();
  if (src.includes(`const ${LOCALE}: ContenutiRoadmap`)) {
    console.error(`il blocco "${LOCALE}" esiste già: niente sovrascritture.`);
    process.exit(1);
  }
  const bozza = JSON.parse(readFileSync(PERCORSO_JSON, "utf8"));
  const mancantri = CHIAVI_STRINGA.filter((k) => typeof bozza[k] !== "string" || !bozza[k].trim());
  if (mancantri.length) {
    console.error("chiavi stringa mancanti o vuote:", mancantri.join(", "));
    process.exit(1);
  }
  for (const k of CHIAVI_LISTA) {
    if (!Array.isArray(bozza[k]) || bozza[k].length !== base[k].length) {
      console.error(`${k}: servono ${base[k].length} elementi (quanti nella base)`);
      process.exit(1);
    }
  }

  const tsStringa = (v) => JSON.stringify(v);
  // le chiavi con punti o trattini vanno QUOTATE nell'output
  const chiaveTs = (k) => JSON.stringify(k);
  const blocchiLista = CHIAVI_LISTA.map((k) => {
    const voce = base[k][0];
    if (typeof voce === "object" && voce !== null) {
      const inner = bozza[k]
        .map((v) => `    {\n      title: ${tsStringa(v.title)},\n      text: ${tsStringa(v.text)},\n    },`)
        .join("\n");
      return `  ${chiaveTs(k)}: [\n${inner}\n  ],`;
    }
    const inner = bozza[k].map((v) => `    ${tsStringa(v)},`).join("\n");
    return `  ${chiaveTs(k)}: [\n${inner}\n  ],`;
  }).join("\n");

  const campiStringa = CHIAVI_STRINGA.map((k) => `  ${chiaveTs(k)}: ${tsStringa(bozza[k])},`).join("\n");

  const blocco = `
// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "${LOCALE}" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ${LOCALE}
const ${LOCALE}: ${TIPO} = {
${campiStringa}
${blocchiLista}
};
`;

  let dopo = src;
  // il blocco va prima dell'elenco CONTENUTI
  const puntoInserzione = src.indexOf("/** Le lingue che hanno un testo scritto a mano.");
  if (puntoInserzione < 0) {
    console.error("non trovo il punto di inserzione (CONTENUTI) in contenuti.ts");
    process.exit(1);
  }
  dopo = src.slice(0, puntoInserzione) + blocco + "\n" + src.slice(puntoInserzione);
  // la chiave entra in CONTENUTI
  // la chiave entra in CONTENUTI (il tipo lo decide --tipo)
  dopo = dopo.replace(
    new RegExp("export const CONTENUTI: Record<string, " + TIPO + "> = \{ ([^}]*) \};"),
    (intera, interno) => `export const CONTENUTI: Record<string, ${TIPO}> = { ${interno.trim()}, ${LOCALE} };`
  );
  // e il codice entra nelle bozze non verificate
  const cercata = dopo.match(/export const BOZZE_NON_VERIFICATE: readonly string\[\] = \[[^\]]*\];/);
  if (!cercata) {
    console.error("non trovo BOZZE_NON_VERIFICATE in contenuti.ts");
    process.exit(1);
  }
  const lista = BOZZE_NON_VERIFICATE.filter((l) => l !== LOCALE);
  dopo = dopo.replace(
    cercata[0],
    `export const BOZZE_NON_VERIFICATE: readonly string[] = ${JSON.stringify([...lista, LOCALE])};`
  );
  writeFileSync(CONTENUTI, dopo);
  console.log(`"${LOCALE}" inserito come BOZZA: tocca a una persona rileggerlo (comando verifica).`);
  process.exit(0);
}

console.error(`comando sconosciuto: ${COMANDO}`);
process.exit(1);
