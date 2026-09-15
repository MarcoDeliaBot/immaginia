import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 22-t1 (LETTERA-408) — «ANIMA UNA FOTO»: il Ken Burns del reel applicato
// a una clip immagine dello Studio Video, a costo zero.
//
// La foto si DISEGNA in pagina (niente file da fuori): si aggiunge al
// montaggio, si seleziona, e «Anima» deposita i keyframe del reel. La prova
// pretende: la sezione esiste solo sulle clip immagine; il gesto deposita i
// keyframe (la traccia keyframe compare); «Annulla» li toglie con UN passo;
// «Ripeti» li riporta; la rete non viene chiamata dal gesto.
// ─────────────────────────────────────────────────────────────────────────────

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

const BASE = process.env.E2E_BASE_URL || `${BASE_URL}`;
mkdirSync("docs/prove/408", { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});

// contatore delle chiamate al gestore dei sottotitoli (l'unica rete vicina):
// il gesto «Anima» non deve farne alcuna — e nessuna richiesta verso fal.
let chiamateAi = 0;
await page.route("**/api/**", (route) => {
  if (/segmenta|vettoriale|outpaint|kling|wan|i2v|image-to-video/.test(route.request().url())) {
    chiamateAi += 1;
  }
  return route.continue();
});

await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45_000 });
await page.evaluate(() => { try { localStorage.removeItem("immaginia.video.project"); } catch {} });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45_000 });

// la foto di prova: disegnata in pagina, caricata come File nel consueto input
const foto = await page.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 1280; c.height = 720;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1280, 720);
  g.addColorStop(0, "#D9A88C"); g.addColorStop(1, "#4A4258");
  x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
  x.fillStyle = "#2A2226";
  x.beginPath(); x.arc(640, 320, 120, 0, Math.PI * 2); x.fill();
  return c.toDataURL("image/png");
});
const base64 = Buffer.from(foto.split(",")[1], "base64");
await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
  name: "ritratto.png",
  mimeType: "image/png",
  buffer: base64,
});
await page.waitForSelector('[data-testid="video-clip"]', { timeout: 15_000 });
check(true, "la foto è sul montaggio come clip immagine");

// seleziona la clip: la sezione «Anima» compare (solo per le immagini)
await page.locator('[data-testid="video-clip"]').first().click();
await page.waitForTimeout(300);
check((await page.locator('[data-testid="anima-foto"]').count()) === 1, "la sezione «Anima» compare sulla clip immagine");
check((await page.locator('[data-testid="keyframe-traccia"]').count()) === 0, "prima del gesto non ci sono keyframe");

// IL GESTO: zoom
await page.locator('[data-testid="anima-zoom"]').click();
await page.waitForTimeout(800);
check((await page.locator('[data-testid="keyframe-traccia"]').count()) === 1, "il gesto deposita i keyframe (la traccia compare)");
await page.screenshot({ path: "docs/prove/408/408-anima-zoom.png" });

// UN gesto = UN passo: Annulla toglie, Ripeti rimette
await page.locator('[data-testid="video-undo"]').click();
await page.waitForTimeout(500);
check((await page.locator('[data-testid="keyframe-traccia"]').count()) === 0, "Annulla toglie i keyframe");
await page.locator('[data-testid="video-redo"]').click();
await page.waitForTimeout(500);
check((await page.locator('[data-testid="keyframe-traccia"]').count()) === 1, "Ripeti li rimette");

// il secondo movimento: pan
await page.locator('[data-testid="anima-pan"]').click();
await page.waitForTimeout(800);
check((await page.locator('[data-testid="keyframe-traccia"]').count()) === 1, "il movimento pan si applica sulla stessa clip");
await page.screenshot({ path: "docs/prove/408/408-anima-pan.png" });

check(chiamateAi === 0, `zero chiamate a rotte AI/modelli durante il gesto (${chiamateAi})`);

await browser.close();
console.log(`\nSMOKE 408: ${ko.length === 0 ? "VERDE" : "ROSSO"} — ${ok.length}/${ok.length + ko.length}`);
if (ko.length) process.exit(1);
