// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
// CAMPAGNE MULTI-FORMATO (voce 1b).
//
// Due cose da verificare, e la seconda conta più della prima:
// 1. escono davvero i file, uno per formato;
// 2. il disegno TORNA COME PRIMA. La campagna cambia la misura del foglio per
//    ogni formato: se il progetto restasse in formato «storia», l'utente si
//    ritroverebbe il lavoro deformato — un danno peggiore del non avere la
//    funzione. Per questo il ripristino è in un `finally`, e per questo qui si
//    controlla la misura alla fine, non solo i download.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({
  viewport: { width: 1500, height: 950 },
  acceptDownloads: true,
});
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

const misura = () =>
  pg.evaluate(() => {
    const ws = window.__ed.getWorkspace();
    return { w: Math.round(ws?.width ?? 0), h: Math.round(ws?.height ?? 0) };
  });

try {
  const registroEditor = await apriEditorReale(pg);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const t = new window.__fabric.Textbox("Offerta", { left: 80, top: 80, width: 300, fontSize: 40 });
    c.add(t);
    c.requestRenderAll();
  });

  const partenza = await misura();
  check(partenza.w > 0, `misura di partenza letta (${partenza.w}×${partenza.h})`);

  const scaricati = [];
  pg.on("download", (d) => scaricati.push(d.suggestedFilename()));

  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  await pg.locator('[data-testid="command-palette-item"][data-command="campaign"]').click();

  // Quattro formati × (cambio misura + attesa + export): si aspetta il RISULTATO (i quattro file), non un tempo fisso: un'attesa a
  // orologio diventa rossa sul computer lento di qualcun altro.
  for (let i = 0; i < 60 && scaricati.length < 4; i += 1) await pg.waitForTimeout(500);

  check(scaricati.length === 4, `quattro file scaricati (${scaricati.join(", ") || "nessuno"})`);
  check(
    scaricati.some((n) => n.includes("story")) && scaricati.some((n) => n.includes("a4")),
    "i nomi dicono il formato: si riconoscono senza aprirli",
  );

  const finale = await misura();
  check(
    finale.w === partenza.w && finale.h === partenza.h,
    `il disegno è tornato come prima (${finale.w}×${finale.h})`,
  );
  check(errori.length === 0, `nessun errore JS (${errori.length})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ CAMPAGNA OK");
process.exit(fallite.length ? 1 : 0);
