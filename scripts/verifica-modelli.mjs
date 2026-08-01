// ─────────────────────────────────────────────────────────────────────────────
// LE MISURE DEI MODELLI SI PRENDONO, NON SI RICORDANO (1/8).
//
//   npm run modelli:verifica
//
// ── PERCHÉ ESISTE ──
// Il 1/8 `verified-models.ts` è arrivato in produzione con **7 righe su 10**
// sbagliate: byte e sha256 che non corrispondevano a nessuna revisione — né a
// quella pinnata né a `main`. Non erano misure vecchie: erano numeri **mai
// presi**. Il risultato è che «rimuovi lo sfondo» e i sottotitoli automatici
// rifiutavano i propri modelli con «81 byte, attesi 82», cioè si rompevano
// esattamente per colpa del controllo che doveva proteggerli.
//
// Le tre righe giuste erano i tre `.onnx`: gli unici file che qualcuno aveva
// davvero scaricato.
//
// Questo script fa l'unica cosa che impedisce che si ripeta: **scarica dalla
// revisione pinnata e misura**. Non tocca il file — stampa e basta, così la
// correzione resta una decisione di chi guarda.
//
// ⚠️ NON sta in `npm run check`: vuole la rete e scarica ~140 MB. Va lanciato
// quando si aggiunge o si aggiorna un modello, che è l'unico momento in cui
// quei numeri cambiano.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { VERIFIED_MODELS } from "../src/lib/verified-models.ts";

const url = (repo, revisione, file) =>
  `https://huggingface.co/${repo}/resolve/${revisione}/${file}`;

let sbagliate = 0;
console.log("\n▶ Misure dei modelli, prese dalla revisione pinnata\n");

for (const [repo, modello] of Object.entries(VERIFIED_MODELS)) {
  console.log(`${repo} @ ${modello.revision.slice(0, 8)}`);
  for (const atteso of modello.assets) {
    const risposta = await fetch(url(repo, modello.revision, atteso.file));
    if (!risposta.ok) {
      sbagliate++;
      console.log(`  ROTTO  ${atteso.file}: HTTP ${risposta.status}`);
      continue;
    }
    const dati = Buffer.from(await risposta.arrayBuffer());
    const sha = createHash("sha256").update(dati).digest("hex");
    const byteOk = dati.length === atteso.bytes;
    const shaOk = sha === atteso.sha256;
    if (byteOk && shaOk) {
      console.log(`  ok     ${atteso.file}`);
      continue;
    }
    sbagliate++;
    console.log(`  SBAGL. ${atteso.file}`);
    if (!byteOk) console.log(`         bytes: ${atteso.bytes} → ${dati.length}`);
    if (!shaOk) console.log(`         sha256: "${sha}"`);
  }
}

console.log(
  sbagliate === 0
    ? "\n✓ ogni riga del manifesto corrisponde al file vero\n"
    : `\n✗ ${sbagliate} righe non corrispondono: sopra ci sono i valori misurati\n`,
);
process.exit(sbagliate === 0 ? 0 : 1);
