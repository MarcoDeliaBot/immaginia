// ─────────────────────────────────────────────────────────────────────────────
// i18n-traduci — SOSTITUISCE il valore di chiavi gia' presenti in un dizionario
//
// ── PERCHE' ESISTE, ACCANTO A `i18n-add.mjs` ──
// `i18n-add.mjs` AGGIUNGE chiavi nuove e **salta quelle che ci sono gia'**: e'
// giusto cosi', ed e' esattamente il motivo per cui non serve qui. Il lavoro
// del 10/8 e' l'opposto: le chiavi ci sono tutte in tutti i 32 dizionari (il
// tipo `Record<TranslationKey, string>` lo garantisce), ma in 25 lingue il loro
// VALORE e' ancora la frase inglese messa come ripiego quando la chiave e'
// nata. Vanno riscritti i valori, non aggiunte le chiavi.
//
// ── LA REGOLA CHE RENDE L'OPERAZIONE SICURA ──
// Si riscrive **solo** una riga il cui valore attuale e' IDENTICO all'inglese.
// Se qualcuno (o un'altra sessione) ha gia' tradotto quella chiave, la
// traduzione resta dov'e': lo strumento non puo' calpestare lavoro altrui, e
// puo' essere rilanciato quante volte si vuole senza cambiare il risultato.
//
// ── I CONTROLLI, PRIMA DI SCRIVERE ──
// Un file viene toccato solo se TUTTE le sue traduzioni passano. Un errore
// qualsiasi ferma quel file e lo lascia com'era:
//  · chiave che non esiste nel dizionario (refuso nel nome);
//  · segnaposto perso — `{n}`, `{query}`, `{current}`: e' il difetto che non si
//    vede leggendo il file e si vede all'utente come «{n} progetti»;
//  · valore vuoto o di soli spazi.
// E stampa quante chiavi restano uguali all'inglese: non e' un errore (marchi,
// formati, endonimi: «PDF» resta «PDF»), ma va LETTO, non dedotto.
//
// Uso: node scripts/i18n-traduci.mjs <lingua> <payload.json> [altro.json ...]
//      payload.json = { "chiave": "traduzione", ... }
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// `I18N_DIR` serve per rifare lo stesso lavoro su una COPIA dei dizionari — per
// esempio quelli estratti da `origin/main` mentre un'altra sessione tiene la
// cartella di lavoro occupata: si traduce e si verifica la copia, e nessuno
// tocca i file aperti da qualcun altro.
const DIR = process.env.I18N_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "i18n");
const [lingua, ...payloads] = process.argv.slice(2);
if (!lingua || !payloads.length) {
  console.error("Uso: node scripts/i18n-traduci.mjs <lingua> <payload.json> [...]");
  process.exit(1);
}

// Una riga di dizionario: due spazi, chiave fra virgolette, valore fra
// virgolette, virgola. Il `\r` finale e' tollerato perche' su Windows il file
// puo' arrivare in CRLF, e una regex che non lo prevede non aggancia NIENTE
// restando silenziosamente a zero sostituzioni.
const RIGA = /^ {2}("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*\r?$/;

/** Legge un file-dizionario e torna la mappa chiave → valore.
 *
 * ⚠️ 12/8 — LE CHIAVI COL VALORE SULLA RIGA SOTTO ERANO INVISIBILI.
 * `RIGA` pretende chiave e valore sulla stessa riga, e in `en-ordine.ts` sei
 * valori lunghi stanno a capo (`ordine.spunta.pagare`, `ordine.disdetta`…).
 * Risultato: lo strumento le dichiarava «assenti in inglese» e — peggio —
 * rifiutava l'INTERO carico, quindi quelle sei chiavi erano intraducibili e si
 * portavano dietro tutte le altre. Qui le righe spezzate si riuniscono PRIMA
 * di leggerle. La scrittura resta riga per riga: se un giorno un dizionario
 * tradotto avesse un valore a capo, il controllo «attese N sostituzioni» lo
 * fermerebbe senza scrivere niente — che e' il fallimento giusto.
 */
const leggiDizionario = (file) => {
  const map = new Map();
  const testo = readFileSync(join(DIR, file), "utf8").replace(
    /^( {2}"(?:[^"\\]|\\.)*")\s*:\s*\r?\n\s*/gm,
    "$1: ",
  );
  for (const riga of testo.split("\n")) {
    const m = RIGA.exec(riga);
    if (m) map.set(JSON.parse(m[1]), JSON.parse(m[2]));
  }
  return map;
};

// L'inglese sta in en.ts PIU' i moduli en-*.ts estratti (voce 32): chi guarda
// solo en.ts non trova le chiavi di video, quest, ordine… e le dichiara
// «sconosciute» sbagliando.
const EN = new Map();
for (const f of readdirSync(DIR).filter((f) => f === "en.ts" || /^en-.*\.ts$/.test(f)))
  for (const [k, v] of leggiDizionario(f)) EN.set(k, v);

const TRAD = {};
for (const p of payloads) Object.assign(TRAD, JSON.parse(readFileSync(p, "utf8")));

const file = `${lingua}.ts`;
const path = join(DIR, file);
const originale = readFileSync(path, "utf8");
const attuale = leggiDizionario(file);

// ── controlli, prima di toccare qualsiasi cosa ──────────────────────────────
// ⚠️ I `{{doppi}}` NON sono segnaposto del runtime: sono il testo di esempio che
// l'utente scrive dentro il disegno per la creazione in blocco (`bulk.step1.hint`
// dice «scrivi {{nome}} oppure {{prezzo}}»), e VANNO tradotti — l'italiano lo fa
// gia'. Vanno tolti prima di contare, o la guardia boccia una traduzione giusta:
// successo al primo giro sul polacco.
const segnaposti = (s) =>
  (s.replace(/\{\{[^{}]*\}\}/g, "").match(/\{[a-zA-Z][a-zA-Z0-9_]*\}/g) ?? []).sort().join(",");
const errori = [];
const daScrivere = new Map();
let gia = 0;
let identiche = 0;

for (const [k, v] of Object.entries(TRAD)) {
  if (!attuale.has(k)) { errori.push(`chiave assente nel dizionario: ${k}`); continue; }
  if (typeof v !== "string" || !v.trim()) { errori.push(`valore vuoto: ${k}`); continue; }
  const en = EN.get(k);
  if (en === undefined) { errori.push(`chiave assente in inglese: ${k}`); continue; }
  if (segnaposti(en) !== segnaposti(v)) {
    errori.push(`segnaposto perso in ${k}: inglese «${segnaposti(en) || "nessuno"}», traduzione «${segnaposti(v) || "nessuno"}»`);
    continue;
  }
  if (attuale.get(k) !== en) { gia++; continue; } // gia' tradotta: non si tocca
  if (v === en) { identiche++; continue; }        // identita' legittima: niente da scrivere
  daScrivere.set(k, v);
}

if (errori.length) {
  console.error(`✖ ${lingua}: ${errori.length} problemi, il file NON e' stato toccato.`);
  for (const e of errori.slice(0, 25)) console.error(`   · ${e}`);
  if (errori.length > 25) console.error(`   · … e altri ${errori.length - 25}`);
  process.exit(1);
}

// ── scrittura, riga per riga ─────────────────────────────────────────────────
const righe = originale.split("\n");
let scritte = 0;
for (let i = 0; i < righe.length; i++) {
  const m = RIGA.exec(righe[i]);
  if (!m) continue;
  const chiave = JSON.parse(m[1]);
  if (!daScrivere.has(chiave)) continue;
  const cr = righe[i].endsWith("\r") ? "\r" : "";
  righe[i] = `  ${JSON.stringify(chiave)}: ${JSON.stringify(daScrivere.get(chiave))},${cr}`;
  scritte++;
}

if (scritte !== daScrivere.size) {
  console.error(`✖ ${lingua}: attese ${daScrivere.size} sostituzioni, ne ho fatte ${scritte}. Niente scritto.`);
  process.exit(1);
}

writeFileSync(path, righe.join("\n"), "utf8");
console.log(
  `✔ ${lingua}: ${scritte} tradotte · ${gia} gia' tradotte (non toccate) · ${identiche} identiche all'inglese di proposito`,
);
