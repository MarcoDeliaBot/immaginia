// ─────────────────────────────────────────────────────────────────────────────
// VOCE 156 — IL PULSANTE «TRADUCI IL TESTO DELL'IMMAGINE», DALLA UI ALLA TELA.
//
// ── CHE COSA SI PROVA ──
// Un'immagine con TRE scritte vere (l'OCR vero di magic-layers le legge):
//   SUMMER SALE / DO NOT MISS IT / ENDS JULY 21
// La rotta di traduzione È IN SCATOLA (risposte nostre, così il traduttore
// può SBAGLIARE su misura):
//   SUMMER SALE    → SALDI ESTIVI   (fedele: entra)
//   DO NOT MISS IT → Non perderlo   (la negazione resta: entra)
//   ENDS JULY 21   → Fine luglio    (il 21 SPARISCE: verificaFedelta la
//                                     respinge e la casella mostra l'ORIGINALE)
//
// Verifiche: le caselle tradotte compaiono come testo modificabile, quella
// infedele resta in originale, e il ponte spedisce il quaderno alla rotta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await context.newPage();
const guasti = [];
pg.on("pageerror", (e) => guasti.push(String(e).slice(0, 160)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

// il traduttore IN SCATOLA: la fedeltà si mette alla prova con uno che sbaglia
let quaderno = null;
await pg.route("**/api/traduzione-immagine**", (r) => {
  try { quaderno = JSON.parse(r.request().postData() || "{}"); } catch {}
  const testi = quaderno?.testi ?? {};
  const traduzioni = {};
  for (const [id, testo] of Object.entries(testi)) {
    const t = String(testo);
    if (/sale/i.test(t)) traduzioni[id] = "SALDI ESTIVI";
    else if (/miss/i.test(t)) traduzioni[id] = "Non perderlo";
    else if (/july/i.test(t)) traduzioni[id] = "Fine luglio"; // il 21 sparisce: infedele
    else traduzioni[id] = t;
  }
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ traduzioni, servizioAssente: false }),
  });
});
const jsonOk = (corpo) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
await pg.route("**/api/subscriptions/**", jsonOk({ data: { active: true } }));
await pg.route("**/api/admin/me**", jsonOk({ role: "user" }));
await pg.route("**/api/brand/**", jsonOk([]));
await pg.route("**/api/quality/**", jsonOk({}));
await pg.route("**/api/activity**", jsonOk({}));

await pg.goto(`${BASE_URL}/demo?strumento=ai`, {
  waitUntil: "domcontentloaded",
  timeout: 90_000,
});
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });

// l'immagine di banco: tre scritte NETTE, grandi e lontane (l'OCR legge vero)
await pg.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 900;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 900, 900);
  x.fillStyle = "#000000";
  x.textAlign = "center";
  x.font = "bold 120px sans-serif";
  x.fillText("SUMMER SALE", 450, 220);
  x.font = "bold 100px sans-serif";
  x.fillText("DO NOT MISS IT", 450, 470);
  x.fillText("ENDS JULY 21", 450, 730);
  window.__ed.addImage(c.toDataURL("image/png"));
});
await pg.waitForFunction(
  () => {
    const o = window.__ed.canvas.getActiveObject();
    return o && o.type === "image";
  },
  undefined,
  { timeout: 20_000 },
);

// la voce del menu → il pannello → la lingua → via
await pg.click('[data-testid="ai-entra-traduci"]');
await pg.waitForSelector('[data-testid="traduci-panel"]', { timeout: 15_000 });
check(true, "la voce «Traduci il testo dell'immagine» apre il suo pannello");
await pg.locator('[data-testid="traduci-lingua"]').selectOption("italiano");
await pg.locator('[data-testid="traduci-avvia"]').click();

// l'OCR vero lavora (paddle/tesseract, prima istallazione più lenta): si aspetta
// il risultato sulla tela, non un finto «fatto»
await pg.waitForFunction(
  () =>
    window.__ed.canvas
      .getObjects()
      .filter((o) => o.type === "textbox").length >= 3,
  undefined,
  { timeout: 180_000 },
);

const letto = await pg.evaluate(() => {
  const canvas = window.__ed.canvas;
  return {
    testi: canvas.getObjects().filter((o) => o.type === "textbox").map((o) => String(o.text)),
    immagini: canvas.getObjects().filter((o) => o.type === "image").length,
  };
});
check(letto.testi.length >= 3, `tre caselle di testo sulla tela (${letto.testi.length})`);
check(letto.testi.some((t) => /saldi estivi/i.test(t)), "la traduzione fedele entra: «SALDI ESTIVI»");
check(letto.testi.some((t) => /non perderlo/i.test(t)), "la negazione preservata entra: «Non perderlo»");
check(!letto.testi.some((t) => /fine luglio/i.test(t)), "l'infedele NON entra: «Fine luglio» (il 21 era sparito) è respinta");
check(
  letto.testi.some((t) => /july/i.test(t) && /21/i.test(t)),
  `la casella infedele mostra l'ORIGINALE: «${letto.testi.find((t) => /july/i.test(t)) ?? "—"}»`,
);
check(
  quaderno && Object.keys(quaderno.testi ?? {}).length >= 3,
  `il ponte ha spedito il quaderno alla rotta (${quaderno ? Object.keys(quaderno.testi).length : 0} caselle)`,
);
check(guasti.length === 0, `nessun pageerror${guasti.length ? `: ${guasti.slice(0, 2).join(" | ")}` : ""}`);

await browser.close();
console.log(ok ? "\nVERDE · e2e-traduzione-immagine-156" : "\nROSSO · e2e-traduzione-immagine-156");
process.exit(ok ? 0 : 1);
