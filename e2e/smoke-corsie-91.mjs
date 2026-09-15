// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — LE CORSIE VIDEO (voce 91, tranche 1).
//
// La tranche 1 dice: due tracce video COESISTONO, si VEDONO, si SELEZIONANO e
// si SPOSTANO — senza effetti nuovi e senza transizioni nuove. Il montaggio è
// la concatenazione delle corsie nell'ordine, quindi questa prova misura:
//   · una corsia sola = la timeline di sempre (altezza di una riga);
//   · «Sposta su nuova traccia» apre una RIGA con la clip dentro, e la riga
//     ha il suo nome sul posto;
//   · la clip sulla seconda riga si seleziona e si riporta indietro;
//   · Annulla e Ripeti coprono il gesto (un gesto = un passo);
//   · il salvataggio porta la struttura: ricaricata la pagina, le righe
//     tornano COM'ERANO.
// Misura GEOMETRIA (altezze e top in pixel), non l'esistenza degli elementi.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

const BASE = process.env.E2E_BASE_URL || `${BASE_URL}`;
const PROVE = "docs/prove/91";
mkdirSync(PROVE, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});
const errori = [];
page.on("pageerror", (e) => errori.push(String(e)));

await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });
await page.evaluate(() => { try { localStorage.removeItem("immaginia.video.project"); } catch {} });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const aggiungi = (name) =>
  page.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name,
    mimeType: "image/png",
    buffer: PNG,
  });

const geometriaTraccia = async () => {
  const b = await page.locator('[data-testid="track-video"]').boundingBox();
  return { h: Math.round(b.height), y: b.y };
};
const barre = async () => {
  const t = await page.locator('[data-testid="track-video"]').boundingBox();
  return page.evaluate(
    ({ yTraccia }) =>
      [...document.querySelectorAll('[data-testid="video-clip"]')].map((e) => {
        const r = e.getBoundingClientRect();
        return {
          nome: e.getAttribute("aria-label"),
          // il top RISPETTO ALLA TRACCIA: è la riga in cui la barra sta
          riga: Math.round(r.top - yTraccia),
        };
      }),
    { yTraccia: t.y },
  );
};

console.log("— una corsia sola: la timeline di sempre —");
await aggiungi("prima.png");
await page.waitForSelector('[data-testid="video-clip"]', { timeout: 15000 });
await aggiungi("seconda.png");
await page.waitForFunction(() => document.querySelectorAll('[data-testid="video-clip"]').length === 2, null, { timeout: 15000 });
await page.waitForTimeout(600);
const g0 = await geometriaTraccia();
check(g0.h === 46, `una corsia sola: la traccia video è alta una riga (${g0.h}px)`);
const b0 = await barre();
check(b0.length === 2 && b0.every((k) => !/Traccia video/.test(k.nome) && k.riga < 46), `due clip sulla riga principale, nessun tag di corsia (${b0.map((k) => k.nome).join(" | ")})`);

console.log("— «Sposta su nuova traccia»: la riga nuova si apre CON la clip dentro —");
// seleziona la PRIMA clip e apri il menu
await page.locator('[data-testid="video-clip"]').first().click();
await page.waitForTimeout(200);
await page.click('[data-testid="video-clip"] [data-testid="clip-menu"]');
await page.waitForSelector('[data-testid="clip-menu-panel"]', { timeout: 5000 });
check((await page.locator('[data-testid="clip-new-track"]').count()) === 1, "il menu ha la voce «Sposta su nuova traccia»");
await page.click('[data-testid="clip-new-track"]');
await page.waitForTimeout(600);

const g1 = await geometriaTraccia();
check(g1.h === 92, `la traccia video è alta DUE righe (${g1.h}px)`);
const b1 = await barre();
const inRiga2 = b1.filter((k) => k.riga >= 46);
check(inRiga2.length === 1, `una sola clip sulla seconda riga (${b1.map((k) => `${k.nome}@riga ${k.riga}`).join(" | ")})`);
check(/Traccia video 2/.test(inRiga2[0]?.nome ?? ""), "la barra della seconda riga dice «Traccia video 2»");
check((await page.locator("text=Traccia video 2").count()) >= 1, "la riga porta il suo nome sul posto");
await page.screenshot({ path: `${PROVE}/91-corsia-due-righe.png`, fullPage: false });

console.log("— la clip sulla seconda riga si seleziona e si riporta indietro —");
await page.locator('[data-testid="video-clip"]').nth(1).click();
await page.waitForTimeout(300);
await page.click('[data-testid="video-clip"] >> nth=1 >> [data-testid="clip-menu"]');
await page.waitForSelector('[data-testid="clip-menu-panel"]', { timeout: 5000 });
const sinistraSpenta = await page.locator('[data-testid="clip-move-left"]').isDisabled();
check(sinistraSpenta, "«sposta a sinistra» è spento: la clip è da sola nella sua riga (i bordi sono quelli della riga)");
await page.click('[data-testid="clip-prev-track"]');
await page.waitForTimeout(600);
const g2 = await geometriaTraccia();
check(g2.h === 46, `la riga si è ritirata: si torna a una corsia sola (${g2.h}px)`);
const b2 = await barre();
check(b2.length === 2 && b2.every((k) => k.riga < 46), `entrambe le clip sulla riga principale (${b2.map((k) => k.nome).join(" | ")})`);

console.log("— Annulla e Ripeti: un gesto, un passo —");
await page.click('[data-testid="video-undo"]');
await page.waitForTimeout(500);
const g3 = await geometriaTraccia();
check(g3.h === 92, `Annulla riporta la seconda riga (${g3.h}px)`);
await page.click('[data-testid="video-redo"]');
await page.waitForTimeout(500);
const g4 = await geometriaTraccia();
check(g4.h === 46, `Ripeti la ritira di nuovo (${g4.h}px)`);

console.log("— il salvataggio porta la struttura: ricaricata, le righe tornano —");
await page.click('[data-testid="video-undo"]'); // di nuovo in due corsie
await page.waitForTimeout(500);
await page.click('[data-testid="video-save"]');
await page.waitForTimeout(600);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });
await page.waitForFunction(() => document.querySelectorAll('[data-testid="video-clip"]').length === 2, null, { timeout: 15000 });
await page.waitForTimeout(600);
const g5 = await geometriaTraccia();
check(g5.h === 92, `riaperto il progetto, la seconda riga c'è ancora (${g5.h}px)`);
const b5 = await barre();
check(b5.filter((k) => k.riga >= 46).length === 1, "e la clip torna nella SUA riga, non tutte sulla principale");
await page.screenshot({ path: `${PROVE}/91-corsia-riaperta.png`, fullPage: false });

check(errori.length === 0, `nessun errore di pagina (${errori.length})`);

await browser.close();
console.log(`\nE2E 91-t1: ${ko.length === 0 ? "VERDE" : "ROSSO"} — ${ok.length}/${ok.length + ko.length}`);
if (ko.length) process.exit(1);
