// ─────────────────────────────────────────────────────────────────────────────
// i18n-conteggio — quante chiavi mancano, lingua per lingua (voce 40, incarico 169)
//
// ── PERCHÉ ESISTE ──
// La promessa pubblica (36 lingue parlate) e i 36 dizionari coincidono per
// costruzione: stesso elenco sorgente. Ma «c'è il dizionario» non dice QUANTE
// chiavi ha davvero dentro rispetto all'inglese. I due cancelli esistenti non
// lo misurano: `i18n-controlla.mjs` guarda i difetti di CONTENUTO (alfabeto,
// inglese di ripiego, segnaposto) delle chiavi che CI SONO, e `i18n-registro.mjs`
// guarda il tu/lei. Una chiave assente intera non la vede nessuno: qui si conta.
//
// ── NON È UN CANCELLO ──
// È una misura da leggere, non una guardia: esce 0 anche con cento chiavi
// mancanti, perché il numero serve per DECIDERE dove tradurre, non per bloccare.
// L'unica uscita rossa è la sonda rotta (vedi sotto).
//
// ── LA LETTURA È QUELLA DI `i18n-controlla.mjs` ──
// Stessa `RIGA` riga-per-riga, stesso merge dell'inglese da `en.ts` PIÙ tutti
// i file `en-*.ts` (l'inglese è spezzato su più file: confrontare con `en.ts`
// da solo mentirebbe sul totale), stessa variabile `I18N_DIR` per puntare a
// una copia dei dizionari.
//
//     node scripts/i18n-conteggio.mjs            # la tabella delle 35 lingue
//     node scripts/i18n-conteggio.mjs it         # le chiavi mancanti di UNA lingua
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR =
  process.env.I18N_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "i18n");
const RIGA = /^ {2}("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*\r?$/;

/** Legge un dizionario e torna chiave → valore (identica a i18n-controlla.mjs). */
const leggi = (file) => {
  const m = new Map();
  for (const r of readFileSync(join(DIR, file), "utf8").split("\n")) {
    const x = RIGA.exec(r);
    if (x) m.set(JSON.parse(x[1]), JSON.parse(x[2]));
  }
  return m;
};

/** Il riferimento: tutte le chiavi inglesi, da `en.ts` e dai file `en-*.ts`. */
const EN = new Map();
for (const f of readdirSync(DIR).filter((f) => f === "en.ts" || /^en-.*\.ts$/))
  for (const [k, v] of leggi(f)) EN.set(k, v);

const LINGUE = readdirSync(DIR)
  .filter((f) => /^[a-z]{2}\.ts$/.test(f) && f !== "en.ts")
  .map((f) => f.replace(".ts", ""))
  .sort();
const DIZ = new Map(LINGUE.map((l) => [l, leggi(`${l}.ts`)]));

// Una lettura che torna 0 non è «tutto completo», è una lettura rotta: i file
// ci sono per readdir, quindi 0 chiavi inglesi o 0 lingue è un guasto vero.
if (EN.size === 0 || DIZ.size === 0) {
  console.error(`✖ lettura rotta: ${EN.size} chiavi inglesi, ${DIZ.size} lingue in ${DIR}`);
  process.exit(1);
}

/** Le chiavi dell'inglese che il dizionario non ha. */
const mancanti = (d) => {
  const assenti = [];
  for (const k of EN.keys()) if (!d.has(k)) assenti.push(k);
  return assenti;
};

// ── LA SONDA ──
// «0 mancanti» è una buona notizia solo se il conteggio sa VEDERE una chiave
// mancante. Si aggiunge all'inglese una chiave finta: DEVE risultare mancante
// in TUTTE le lingue, compresa l'inglese dei dizionari. Se una sola non la
// vede, il conteggio esce rosso dicendo che la rotta è la sonda.
const SONDA = "__chiave_sonda_conteggio__";
EN.set(SONDA, "prova della sonda");
const sondaVista = LINGUE.every((l) => !leggi(`${l}.ts`).has(SONDA)) && !leggi("en.ts").has(SONDA);
EN.delete(SONDA);
if (!sondaVista) {
  console.error("✖ LA SONDA È ROTTA: una chiave finta nell'inglese non risulta mancante");
  process.exit(1);
}

// ── IL CONTEGGIO ──
const righe = LINGUE.map((l) => {
  const assenti = mancanti(DIZ.get(l));
  const extra = [...DIZ.get(l).keys()].filter((k) => !EN.has(k));
  return { l, totale: DIZ.get(l).size, assenti, extra };
});
const ordinate = [...righe].sort(
  (a, b) => b.assenti.length - a.assenti.length || a.l.localeCompare(b.l),
);

const richiesta = process.argv[2];
if (richiesta) {
  const r = righe.find((x) => x.l === richiesta);
  if (!r) {
    console.error(
      `✖ «${richiesta}» non è una lingua: esistono ${LINGUE.join(", ")}`,
    );
    process.exit(1);
  }
  console.log(`— chiavi mancanti di «${richiesta}» (${r.assenti.length}) —`);
  for (const k of r.assenti) console.log(k);
  process.exit(0);
}

const fileEn = readdirSync(DIR).filter((f) => f === "en.ts" || /^en-.*\.ts$/).length;
console.log(
  `riferimento: inglese = ${EN.size} chiavi uniche da ${fileEn} file (en.ts + en-*) · ${LINGUE.length} lingue\n`,
);
console.log("lingua  dizionario  mancanti  extra");
for (const { l, totale, assenti, extra } of ordinate)
  console.log(
    `${l.padEnd(6)} ${String(totale).padStart(10)}  ${String(assenti.length).padStart(8)}  ${String(extra.length).padStart(5)}`,
  );
const somma = righe.reduce((n, r) => n + r.assenti.length, 0);
const piene = righe.filter((r) => r.assenti.length === 0).map((r) => r.l);
const extraTotale = righe.reduce((n, r) => n + r.extra.length, 0);
console.log(
  `\ntotale mancanti: ${somma} · lingue complete: ${piene.length ? piene.join(" ") : "nessuna"} · chiavi extra non in inglese: ${extraTotale}`,
);
console.log("sonda: la chiave finta è stata vista mancante in tutte le lingue — conteggio fidabile");
