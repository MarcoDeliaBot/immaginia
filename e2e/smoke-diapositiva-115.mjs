// ─────────────────────────────────────────────────────────────────────────────
// VOCE 115 — LA DIAPOSITIVA TORNA MODIFICABILE, IL WIRING SUL PANNELLO.
//
// Una diapositiva (disegnata qui: fondo bianco, titolo e due punti neri)
// entra come immagine; dal pannello proprietà parte «Rendi modificabile»:
// l'OCR VERO (tesseract self-hostato in /public/tesseract) legge le righe,
// l'anteprima le mostra, la conferma crea le textbox SOPRA l'immagine — che
// resta fondo — ognuna al posto suo. Si modifica una riga, si salva, si
// riapre: la modifica è conservata.
//
// La conversione righe→textbox è il modulo PURO slide-editabile.ts (7/7,
// intoccato): qui si prova il cablaggio pannello → OCR → foglio → disco.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

let jsonSalvato = null;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});
await pg.route("**/api/projects/prova-115**", (r) => {
  const metodo = r.request().method();
  if (metodo === "GET") {
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "prova-115", name: "Prova 115", width: 1280, height: 720,
          isTemplate: null, thumbnailUrl: null,
          json: jsonSalvato ?? "",
          createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
        },
      }),
    });
  }
  if (metodo === "PATCH" || metodo === "PUT") {
    try { jsonSalvato = JSON.parse(r.request().postData() || "{}")?.json ?? null; } catch {}
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/editor/prova-115`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

  console.log("\n── 1. la diapositiva entra come immagine ──");
  await pg.evaluate(() => {
    const tela = document.createElement("canvas");
    tela.width = 1280;
    tela.height = 720;
    const c = tela.getContext("2d");
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#111111";
    c.font = "bold 84px Arial, sans-serif";
    c.fillText("Titolo della slide", 80, 160);
    c.font = "48px Arial, sans-serif";
    c.fillText("Primo punto della lista", 80, 380);
    c.fillText("Secondo punto della lista", 80, 520);
    void window.__ed.addImage(tela.toDataURL("image/png"));
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    { timeout: 30_000 },
  );
  const immagine = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { left: img.left, top: img.top, width: img.width * img.scaleX, height: img.height * img.scaleY };
  });
  check(immagine.width > 100, `l'immagine è sul foglio (${Math.round(immagine.width)}×${Math.round(immagine.height)})`);

  console.log("\n── 2. «Rendi modificabile»: l'OCR vero legge le righe ──");
  await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(img);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.click('[data-testid="sidebar-styles"]');
  await pg.waitForSelector('[data-testid="diapositiva-action"]', { timeout: 30_000 });
  await pg.click('[data-testid="diapositiva-action"]');
  // l'OCR vero (worker self-hostato + dizionari ita/eng) ha bisogno del suo tempo
  await pg.waitForSelector('[data-testid="diapositiva-anteprima"]', { timeout: 120_000 });
  const righe = await pg.locator('[data-testid="diapositiva-riga"]').count();
  check(righe >= 2, `l'anteprima mostra le righe trovate (${righe})`);
  const testoAnteprima = (await pg.textContent('[data-testid="diapositiva-anteprima"]'))?.toLowerCase() ?? "";
  check(
    testoAnteprima.includes("slide") || testoAnteprima.includes("titolo"),
    `l'anteprima contiene il titolo (${testoAnteprima.slice(0, 90)}…)`,
  );

  console.log("\n── 3. la conferma crea le textbox al posto loro ──");
  await pg.click('[data-testid="diapositiva-conferma"]');
  await pg.waitForTimeout(600);
  const dopo = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    const box = window.__ed.canvas.getObjects().filter((o) => o.type === "textbox");
    return {
      immagineCeo: Boolean(img),
      box: box.map((o) => ({
        testo: (o.text ?? "").slice(0, 40),
        left: o.left ?? 0,
        top: o.top ?? 0,
      })),
      bounds: img
        ? { left: img.left ?? 0, top: img.top ?? 0, width: (img.width ?? 1) * (img.scaleX ?? 1), height: (img.height ?? 1) * (img.scaleY ?? 1) }
        : null,
    };
  });
  check(dopo.immagineCeo, "l'immagine originale resta come fondo");
  check(dopo.box.length >= 2, `le textbox sono state create (${dopo.box.length})`);
  check(
    dopo.bounds && dopo.box.every(
      (b) =>
        b.left >= dopo.bounds.left - 8 &&
        b.top >= dopo.bounds.top - 8 &&
        b.left <= dopo.bounds.left + dopo.bounds.width &&
        b.top <= dopo.bounds.top + dopo.bounds.height,
    ),
    "ogni textbox sta DENTRO i confini dell'immagine",
  );
  const testiUniti = dopo.box.map((b) => b.testo).join(" ").toLowerCase();
  check(
    testiUniti.includes("slide") || testiUniti.includes("punto") || testiUniti.includes("titolo"),
    `i testi estratti sono quelli disegnati (${testiUniti.slice(0, 80)})`,
  );

  console.log("\n── 4. una riga si modifica, si salva, si riapre ──");
  await pg.evaluate(() => {
    const box = window.__ed.canvas
      .getObjects()
      .filter((o) => o.type === "textbox")
      .sort((a, b) => (a.top ?? 0) - (b.top ?? 0))[0];
    window.__ed.canvas.setActiveObject(box);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.evaluate(() => window.__ed.updateSelectedText("RIGA MODIFICATA NELLA PROVA"));
  await pg.evaluate(() => window.__ed.save());
  await pg.waitForTimeout(2000);
  check(
    Boolean(jsonSalvato && jsonSalvato.includes("RIGA MODIFICATA NELLA PROVA")),
    "il salvataggio contiene la riga modificata",
  );

  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.waitForTimeout(800);
  const riaperto = await pg.evaluate(() => {
    const testi = window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").map((o) => o.text ?? "");
    const immagineCeo = window.__ed.canvas.getObjects().some((o) => o.type === "image");
    return { testi, immagineCeo };
  });
  check(
    riaperto.testi.some((t) => t.includes("RIGA MODIFICATA NELLA PROVA")),
    "la riga modificata è conservata dopo la riapertura",
  );
  check(riaperto.immagineCeo, "l'immagine di fondo è conservata");
  check(
    riaperto.testi.length >= 2,
    `le altre righe estratte ci sono ancora (${riaperto.testi.length})`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

  console.log(fallite.length ? "\n❌ DIAPOSITIVA FALLITO" : "\n✅ DIAPOSITIVA OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
