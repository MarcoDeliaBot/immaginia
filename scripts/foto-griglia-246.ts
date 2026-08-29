// ─────────────────────────────────────────────────────────────────────────────
// LE FOTO AI DEI 20 TEMPLATE (voce 246 §3, Fase 3).
//
//   HF_TOKEN=hf_xxx npx tsx scripts/foto-griglia-246.ts
//
// Legge `scripts/griglia-246-specifiche.json` (dallo stesso prompt del
// generatore) e per ognuno chiama LA STESSA STRADA DEL PRODOTTO:
// `generaConSpace` in `lib/server/flux-space` — niente strade parallele, la
// generazione ha un solo contratto in casa. Le foto atterrano in
// `public/templates/foto/` coi nomi che i JSON dei template citano già.
//
// ⚠️ Serve HF_TOKEN (è gratuito, tipo «Inference»): senza, il programma
// fallisce alla prima foto con un messaggio che lo dice, non dopo ventidue.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from "node:fs";

import { SPACE } from "@/lib/fornitori-immagine";
import { generaConSpace } from "@/lib/server/flux-space";

const token = process.env.HF_TOKEN ?? "";
if (!token.trim()) {
  console.error(
    "Manca HF_TOKEN: export HF_TOKEN=hf_… prima di rilanciare. Il token è gratuito (huggingface.co/settings/tokens).",
  );
  process.exit(1);
}

type Specifica = { id: string; file: string; prompt: string };

const specifiche: Specifica[] = JSON.parse(
  readFileSync("scripts/griglia-246-specifiche.json", "utf8"),
);

let ok = 0;
let gia = 0;
let no = 0;
for (const s of specifiche) {
  const destinazione = `public/templates/foto/${s.file}`;
  if (existsSync(destinazione)) {
    gia += 1;
    continue;
  }
  // Il rapporto della banda è 16:9 in tutti i layout: lo Space decide la
  // misura esatta esprimibile, come fa la rotta del prodotto.
  const parametri = SPACE.misuraIn({ width: 1024, height: 576 });
  if (!parametri) {
    console.error(`${s.id}: misura non esprimibile per lo Space`);
    no += 1;
    continue;
  }
  const esito = await generaConSpace(
    { prompt: s.prompt, token, width: parametri.width, height: parametri.height },
    { fetch },
  );
  if (esito.stato !== "arrivata") {
    console.error(`${s.id}: NON arrivata (${esito.motivo}) ${esito.tempi?.totaleMs ?? "?"} ms`);
    no += 1;
    continue;
  }
  writeFileSync(destinazione, esito.dati);
  ok += 1;
  console.log(`${s.id}: ok, ${esito.dati.length} byte (${esito.tempi.totaleMs} ms)`);
}
console.log(`fine: ${ok} generate, ${gia} già presenti, ${no} fallite`);
process.exit(no > 0 ? 1 : 0);
