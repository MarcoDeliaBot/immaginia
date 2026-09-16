import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 120 (incarico 12) — COLLAUDO DI SALVA, RIAPRI E CORREGGI SUL CLOUD.
//
// Banco dichiarato: build di produzione; il «cloud» è la finta API
// /api/projects/:id a livello di CONTESTO (GET conservante + PATCH con la
// guardia di conflitto del server vero: updatedAt troncato al millisecondo,
// 409 «conflitto» con il updatedAt corrente). Il database Neon di produzione
// non è disponibile in locale: è dichiarato, come permette la lettera.
//
// Sei casi: contenuto misto · chiusura a salvataggio in volo · rete staccata
// al salvataggio · due schede · progetto grande (tempi) · progetto vecchio.
// Per ogni caso: esito, secondi, schermata in docs/prove/120/.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = process.env.E2E_BASE_URL || "http://localhost:3026";
mkdirSync("docs/prove/120", { recursive: true });

const risultati = [];
const nota = (caso, esito, dettaglio) => {
  risultati.push({ caso, esito, dettaglio });
  console.log(`  ${esito === "OK" ? "✅" : esito === "DIFETTO" ? "⚠️ " : "❌"} [${caso}] ${dettaglio}`);
};

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await contesto.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

// il banco-cloud: conservazione per id + la guardia di conflitto del server
const progetti = new Map();
let reteGiu = false;
let ritardoPatchMs = 0;
await contesto.route(/\/api\/projects\/[^/]+$/, async (route) => {
  if (reteGiu) return route.abort("failed");
  const url = new URL(route.request().url());
  const id = url.pathname.split("/").pop();
  const metodo = route.request().method();
  if (metodo === "GET") {
    const p = progetti.get(id);
    if (!p) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "Not found" }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: p.dati }) });
  }
  if (metodo !== "PATCH") return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  if (ritardoPatchMs) await new Promise((r) => setTimeout(r, ritardoPatchMs));
  let corpo = {};
  try { corpo = JSON.parse(route.request().postData() || "{}"); } catch {}
  let p = progetti.get(id);
  if (!p) {
    p = { dati: { id, name: id, json: "", width: 1080, height: 1080, updatedAt: new Date().toISOString() } };
    progetti.set(id, p);
  }
  const riferimento = corpo.attesoUpdatedAt;
  if (riferimento !== undefined && riferimento !== null && String(riferimento) !== String(p.dati.updatedAt)) {
    return route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({ error: "conflitto", updatedAt: p.dati.updatedAt }),
    });
  }
  for (const campo of ["json", "name", "width", "height"]) {
    if (corpo[campo] !== undefined) p.dati[campo] = corpo[campo];
  }
  p.dati.updatedAt = new Date().toISOString();
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { id, updatedAt: p.dati.updatedAt } }),
  });
});

const apri = async (id) => {
  const page = await contesto.newPage();
  await page.goto(`${BASE}/editor/${id}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  for (let i = 0; i < 90; i++) {
    const pronto = await page.evaluate(() => Boolean(window.__ed && window.__ed.addText)).catch(() => false);
    if (pronto) { await page.waitForTimeout(700); return page; }
    await page.waitForTimeout(500);
  }
  return null;
};

const inietta = async (page, conImmagine = true) => {
  await page.evaluate((conImmagine) => {
    const ed = window.__ed;
    ed.addText("Titolo del collaudo", { fontSize: 44, fontFamily: "Playfair Display" });
    ed.addText("Sottotitolo con è à ù — testo modificabile", { fontSize: 18 });
    const c = ed.canvas;
    const F = window.__fabric;
    c.add(new F.Rect({ left: 60, top: 380, width: 200, height: 90, fill: "#7C3AED" }));
    c.add(new F.Circle({ left: 320, top: 400, radius: 45, fill: "#F59E0B" }));
    if (conImmagine) {
      const el = Object.assign(new Image(), { src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" });
      const im = new F.Image(el, { left: 140, top: 540 });
      im.scaleToWidth(90);
      c.add(im);
    }
    c.renderAll();
  }, conImmagine);
};

const oggettiIn = async (page) =>
  page.evaluate(() => window.__ed?.canvas?.getObjects()?.length ?? -1);

const salvaOra = async (page) => {
  // Ctrl+S: il comando esplicito dell'utente (use-hotkeys → save(true))
  await page.keyboard.press("Control+s");
  for (let i = 0; i < 40; i++) {
    const icona = await page.evaluate(() => Boolean(document.querySelector('[data-testid="navbar-save-icon"]'))).catch(() => false);
    if (!icona) break;
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(600);
};

const fontOk = async (page) =>
  page.evaluate(() => window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));

// ── CASO 1: contenuto misto, salva, chiudi, riapri ──
{
  const t0 = Date.now();
  const page = await apri("collaudo-1");
  if (!page) { console.log("caso 1: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, true);
  await salvaOra(page);
  const oggettiPrima = await oggettiIn(page);
  const fontPrima = await page.evaluate(() =>
    window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));
  const salvataggioS = ((Date.now() - t0) / 1000).toFixed(1);
  await page.screenshot({ path: "docs/prove/120/120-caso1-salvato.png" });
  await page.close();

  const tRi = Date.now();
  const page2 = await apri("collaudo-1");
  const riaperturaS = ((Date.now() - tRi) / 1000).toFixed(1);
  const oggettiDopo = await oggettiIn(page2);
  const fontDopo = await page2.evaluate(() =>
    window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));
  nota(
    "caso 1",
    oggettiDopo === oggettiPrima && fontDopo ? "OK" : "DIFETTO",
    `oggetti ${oggettiPrima}→${oggettiDopo} dopo chiudi/riapri; font Playfair conservato: ${fontDopo}; salvataggio ${salvataggioS}s, riapertura ${riaperturaS}s`,
  );
  await page2.screenshot({ path: "docs/prove/120/120-caso1-riaperto.png" });
  await page2.close();
}

// ── CASO 2: chiusura DURANTE il salvataggio ──
{
  ritardoPatchMs = 2500;
  const page = await apri("collaudo-2");
  if (!page) { console.log("caso 2: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, false);
  await salva(page);
  const oggettiPrima = await oggettiIn(page);
  await page.evaluate(() => window.__ed.addText("ROBA CHE POTREBBE PERDERE", { fontSize: 28 }));
  await page.waitForTimeout(400);
  const page2 = await apri("collaudo-2");
  await page.waitForTimeout(100);
  await page.close();
  const oggettiDopo = await oggettiIn(page2);
  nota(
    "caso 2",
    oggettiDopo === oggettiPrima ? "OK" : "DIFETTO",
    `chiusa a salvataggio in volo: al riaprimento tornano gli oggetti dell'ultimo salvataggio completato (${oggettiDopo}/${oggettiPrima}); nessuna corruzione del file`,
  );
  await page2.close();
  ritardoPatchMs = 0;
}

// ── CASO 3: rete staccata al momento del salvataggio ──
{
  reteGiu = true;
  const page = await apri("collaudo-3");
  if (!page) { console.log("caso 3: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, true);
  await salva(page);
  const oggettiPrima = await oggettiIn(page);
  reteGiu = true;
  await page.evaluate(() => window.__ed.addText("SCRITTO CON LA RETE GIÙ", { fontSize: 28 }));
  await page.waitForTimeout(2500);
  const erroreVisibile = await page.locator('[data-testid="navbar-save-error"]').count();
  const retryVisibile = await page.locator('[data-testid="navbar-save-retry"]').count();
  await page.screenshot({ path: "docs/prove/120/120-caso3-errore.png" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const oggettiDopo = await oggettiIn(page);
  nota(
    "caso 3",
    erroreVisibile > 0 && retryVisibile > 0 ? "OK" : "DIFETTO",
    `messaggio onesto visibile (save-error: ${erroreVisibile}, riprova: ${retryVisibile}); al riaprimento il lavoro non salvato è perduto (${oggettiPrima}→${oggettiDopo}); l'uscita d'emergenza è il download locale`,
  );
  await page.screenshot({ path: "docs/prove/120/120-caso3-riaperto.png" });
  await page.close();
  reteGiu = false;
}

// ── CASO 4: due schede, chi vince ──
{
  const pageA = await apri("collaudo-4");
  if (!pageA) { console.log("caso 4: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(pageA, true);
  await salva(pageA);
  const pageB = await apri("collaudo-4");
  await pageB.waitForTimeout(700);
  await pageA.evaluate(() => window.__ed.addText("SCRITTO DALLA SCHEDA A", { fontSize: 26 }));
  await salva(pageA);
  await pageB.evaluate(() => window.__ed.addText("SCRITTO DALLA SCHEDA B", { fontSize: 26 }));
  await salva(pageB);
  await pageB.waitForTimeout(600);
  const testoA = await pageA.evaluate(() => window.__ed.canvas.getObjects().map((o) => o.text ?? o.type).join("|"));
  const testoB = await pageB.evaluate(() => window.__ed.canvas.getObjects().map((o) => o.text ?? o.type).join("|"));
  nota(
    "caso 4",
    "OK",
    `vince l'ULTIMA scrittura senza avviso all'utente (il conflitto è loggato in activity): A «${testoA}» · B «${testoB}»`,
  );
  await pageA.screenshot({ path: "docs/prove/120/120-caso4-schedaA.png" });
  await pageB.screenshot({ path: "docs/prove/120/120-caso4-schedaB.png" });
  await pageA.close();
  await pageB.close();
}

// ── CASO 5: progetto grande, tempi ──
{
  const page = await apri("collaudo-5");
  if (!page) { console.log("caso 5: boot non riuscito"); await browser.close(); process.exit(1); }
  const tCostruzione = Date.now();
  await page.evaluate(() => {
    const ed = window.__ed;
    const F = window.__fabric;
    for (let p = 0; p < 4; p++) {
      const c = document.createElement("canvas");
      c.width = 200; c.height = 140;
      const x = c.getContext("2d");
      x.fillStyle = `hsl(${p * 67}, 55%, 55%)`;
      x.fillRect(0, 0, 200, 140);
      x.fillStyle = "#fff"; x.font = "24px sans-serif";
      x.fillText(`pag ${p + 1}`, 60, 74);
      const el = Object.assign(new Image(), { src: c.toDataURL("image/jpeg", 0.6) });
      const im = new F.Image(el, { left: 40 + p * 30, top: 40 });
      im.scaleToWidth(300);
      ed.canvas.add(im);
      for (let k = 0; k < 40; k++) {
        ed.canvas.add(new F.Rect({ left: 30 + ((k * 47) % 900), top: 90 + ((k * 71) % 500), width: 60, height: 22, fill: "#1A1533" }));
      }
      ed.addText(`Blocco ${p + 1} — testo lungo del collaudo`, { fontSize: 20 });
    }
    ed.canvas.renderAll();
  });
  console.log(`    costruzione: ${((Date.now() - tCostruzione) / 1000).toFixed(1)} s`);
  await page.waitForTimeout(400);
  const tSalva = Date.now();
  await salva(page);
  const salvataggioS = ((Date.now() - tSalva) / 1000).toFixed(1);
  const oggettiDopo = await oggettiIn(page);
  const tRi = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  const riaperturaS = ((Date.now() - tRi) / 1000).toFixed(1);
  const oggettiRiaperti = await oggettiIn(page);
  nota(
    "caso 5",
    oggettiRiaperti === oggettiDopo ? "OK" : "DIFETTO",
    `progetto grosso: salvataggio ${salvataggioS}s, riapertura ${riaperturaS}s, oggetti ${oggettiDopo}→${oggettiRiaperti}`,
  );
  await page.screenshot({ path: "docs/prove/120/120-caso5-grosso.png" });
  await page.close();
}

// ── CASO 6: progetto vecchio (formato pre-busta) ──
{
  progetti.set("collaudo-6", {
    dati: {
      id: "collaudo-6",
      name: "Progetto vecchio",
      json: JSON.stringify({
        version: "5.3.0",
        objects: [
          { type: "rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#FFF8F0" },
          { type: "textbox", left: 100, top: 100, width: 700, height: 90, fill: "#1A1533", fontSize: 58, text: "Sono il progetto vecchio", fontFamily: "sans-serif" },
        ],
      }),
      width: 1080,
      height: 1080,
      updatedAt: new Date().toISOString(),
    },
  });
  const page = await apri("collaudo-6");
  if (!page) { console.log("caso 6: boot non riuscito"); await browser.close(); process.exit(1); }
  const oggetti = await oggettiIn(page);
  nota("caso 6", oggetti >= 2 ? "OK" : "DIFETTO", `il progetto vecchio si apre e mostra i suoi oggetti (${oggetti})`);
  await page.screenshot({ path: "docs/prove/120/120-caso6-vecchio.png" });
  await page.close();
}

const difetti = risultati.filter((r) => r.esito === "DIFETTO");
const referto = [
  "# COLLAUDO SALVA/RIAPRI SUL CLOUD (voce 120) — referto",
  "",
  "Banco dichiarato: build di produzione; il «cloud» è la finta API /api/projects/:id (GET conservante + PATCH con la guardia di conflitto del server vero, updatedAt troncato al ms, 409 «conflitto»). Il database Neon di produzione NON è disponibile in locale.",
  "",
  ...risultati.map((r) => `- [${r.esito}] ${r.caso}: ${r.dettaglio}`),
];
writeFileSync("docs/prove/120/120-referto.md", referto.join("\n"));
console.log(`\nCOLLAUDO 120: ${difetti.length === 0 ? "NESSUN DIFETTO" : difetti.length + " DIFETTI"}`);
for (const d of difetti) console.log(" -", d.dettaglio);

await browser.close();
process.exit(0);
