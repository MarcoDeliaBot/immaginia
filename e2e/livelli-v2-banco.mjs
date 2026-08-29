// ─────────────────────────────────────────────────────────────────────────────
// IL DRIVER DEL BANCO LIVELLI MAGICI V2 (voce 250 — F0, 29/8)
//
// ⚠️ GATED: gira SOLO con `LIVELLI_V2_BANCO=1`. Senza, esce 0 in un secondo —
// perché il banco SCARICA MODELLI dal CDN di Hugging Face alla prima run
// (decine/centinaia di MB): non è lavoro da fare ad ogni staging, è lavoro da
// fare quando si valuta la V2. Il protocollo completo sta in
// `docs/BANCO-LIVELLI-V2-F0.md`; i numeri li legge `window.__bancoLivelli`.
//
// Uso:  LIVELLI_V2_BANCO=1 node e2e/livelli-v2-banco.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync } from "node:fs";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

if (process.env.LIVELLI_V2_BANCO !== "1") {
  console.log("skip: banco Livelli Magici V2 (servono modelli da CDN) — usa LIVELLI_V2_BANCO=1");
  process.exit(0);
}

const { chromium } = await import("playwright");

const browser = await chromium.launch(launchOptions);
try {
  const pg = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await pg.goto(`${BASE_URL}/dev/livelli-v2-banco`, { waitUntil: "networkidle", timeout: 90_000 });
  await pg.click('[data-testid="banco-esegui"]');

  // la prima run scarica i modelli: dieci minuti di tetto, non cinque.
  await pg.waitForFunction(() => Boolean(window.__bancoLivelli), null, {
    timeout: 600_000,
  });
  const metriche = await pg.evaluate(() => window.__bancoLivelli);
  console.log(JSON.stringify(metriche, null, 2));
  if (process.env.LIVELLI_V2_BANCO_OUT) {
    writeFileSync(process.env.LIVELLI_V2_BANCO_OUT, JSON.stringify(metriche, null, 2));
  }
  console.log("banco livelli-v2: misura completata");
} finally {
  await browser.close();
}
