// ─────────────────────────────────────────────────────────────────────────────
// QUANTO PESA UN PROGETTO, E QUANTO PESAVA PRIMA (27/7, voce D3).
//
// Dal 26/7 il server toglie le immagini dal progetto quando lo salva: vanno in
// archivio e nel JSON resta il link. Il lavoro è fatto, ma **nessuno sa di
// quanto sia sceso il peso** — e una migliorìa che non si misura è
// indistinguibile da una che non c'è stata.
//
// Questo strumento lo dice con un numero. Prende uno o più file JSON di
// progetto — quelli che l'editor esporta con «Salva come file» — e stampa
// quante immagini porta dentro e quanti byte pesano.
//
//   node scripts/project-weight.mjs disegno.json
//   node scripts/project-weight.mjs cartella/*.json
//
// ── PERCHÉ DA FILE E NON DAL DATABASE ──
// Stessa ragione della misura del traffico: per contare quanto pesa il
// database bisognerebbe leggerlo, e leggerlo consuma esattamente la quota che
// si sta cercando di salvare. Un progetto esportato dice la stessa cosa senza
// costare niente.
//
// ── COSA SIGNIFICANO I NUMERI ──
// Il peso conta **una volta per immagine distinta**: la stessa foto usata in
// duecento pagine create in blocco viaggia una volta sola nel JSON solo se il
// server l'ha già spostata. Se compare duecento volte in linea, il rapporto lo
// dice — ed è la differenza fra due megabyte e quattrocento.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "src", "lib", "inline-assets.ts");
if (!existsSync(file)) {
  console.error("✗ src/lib/inline-assets.ts non trovato: sei nella cartella del progetto?");
  process.exit(1);
}

// Il modulo è TypeScript; qui serve solo la logica, quindi si riusa la stessa
// regola invece di riscriverla — riscriverla vorrebbe dire due definizioni di
// «immagine in linea» che col tempo divergono.
const SOGLIA = Number(
  readFileSync(file, "utf8").match(/SOGLIA_INLINE = ([\d_]+)/)?.[1].replace(/_/g, "") ?? 8000,
);

const CAMPI = ["src", "source"];

const trova = (nodo, viste) => {
  if (Array.isArray(nodo)) {
    for (const f of nodo) trova(f, viste);
    return;
  }
  if (!nodo || typeof nodo !== "object") return;
  for (const campo of CAMPI) {
    const v = nodo[campo];
    if (typeof v === "string" && v.startsWith("data:image/")) {
      viste.set(v, (viste.get(v) ?? 0) + 1);
    }
  }
  for (const v of Object.values(nodo)) {
    if (v && typeof v === "object") trova(v, viste);
  }
};

const peso = (dataUrl) => {
  const i = dataUrl.indexOf(",");
  if (i < 0) return 0;
  const b64 = dataUrl.length - i - 1;
  const pad = dataUrl.endsWith("==") ? 2 : dataUrl.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64 * 3) / 4) - pad);
};

const mb = (byte) => `${(byte / 1_048_576).toFixed(2)} MB`;

const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!files.length) {
  console.log(`
Uso: node scripts/project-weight.mjs <file.json> [altri.json...]

Prende i progetti esportati dall'editor e dice quante immagini portano dentro
e quanto pesano. Serve a vedere con un numero l'effetto dello spostamento delle
immagini in archivio, invece di doverlo credere.
`);
  process.exit(0);
}

console.log("\n▶ Quanto pesano questi progetti\n");

let totaleFile = 0;
let totaleInline = 0;
let totaleImmagini = 0;
let totaleCopie = 0;

for (const f of files) {
  if (!existsSync(f)) {
    console.log(`  ? ${f} — non trovato`);
    continue;
  }
  const testo = readFileSync(f, "utf8");
  let albero;
  try {
    albero = JSON.parse(testo);
  } catch {
    console.log(`  ✗ ${path.basename(f)} — non è un JSON leggibile`);
    continue;
  }

  const viste = new Map();
  trova(albero, viste);
  const distinte = [...viste.keys()].filter((u) => u.length >= SOGLIA);
  const byteInline = distinte.reduce((s, u) => s + peso(u), 0);
  const copie = distinte.reduce((s, u) => s + viste.get(u), 0);

  totaleFile += testo.length;
  totaleInline += byteInline;
  totaleImmagini += distinte.length;
  totaleCopie += copie;

  const quota = testo.length ? Math.round((byteInline / testo.length) * 100) : 0;
  const stato = distinte.length === 0 ? "✓" : quota > 50 ? "✗" : "·";
  console.log(
    `  ${stato} ${path.basename(f)} — ${mb(testo.length)} in tutto, ` +
      `${distinte.length} immagini in linea (${mb(byteInline)}, ${quota}% del file)` +
      (copie > distinte.length ? `, ripetute ${copie} volte` : ""),
  );
}

if (files.length > 1) {
  console.log(
    `\n  Totale: ${mb(totaleFile)}, di cui ${mb(totaleInline)} di immagini ` +
      `(${totaleImmagini} distinte, ${totaleCopie} occorrenze)`,
  );
}

console.log(`
── Come si legge ──
Un progetto SANO ha zero immagini in linea: le foto stanno in archivio e nel
file restano i collegamenti. Quel peso non viaggia piu' a ogni apertura e a ogni
salvataggio automatico.

Se una percentuale e' alta, quel progetto non e' ancora stato risalvato dopo il
26/7: si ripulisce da solo alla prima apertura e salvataggio, senza migrazioni.

Se le immagini distinte sono poche ma le occorrenze molte, e' un progetto creato
in blocco prima della correzione: la stessa foto ripetuta in ogni pagina.
`);
