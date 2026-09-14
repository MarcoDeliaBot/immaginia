// LA PASSEGGIATA NOTTURNA (lettera 378): ogni sezione della home, nei due
// temi, alle due larghezze — la prova fotografica sezione per sezione.
import { chromium } from "playwright";
const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const SEZIONI = [
  ["hero", "header.topnav, .hero"],
  ["benefits", ".benefits"],
  ["gratis", "#gratis, .sec .grid-3, section .grid-3"],
  ["magia", ".sec .grid-2, .sec"],
  ["template", "#template"],
  ["prezzi-home", ".price-wrap, .close-cta"],
  ["footer", ".pagefoot"],
];
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const presi = new Set();
for (const tema of ["notte", "giorno"]) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript((t) => { try { localStorage.setItem("immaginia.tema", t); } catch {} }, tema);
    await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE }]);
    const pg = await ctx.newPage();
    await pg.goto(`${BASE}/it_it`, { waitUntil: "networkidle", timeout: 120000 });
    await pg.waitForTimeout(1000);
    for (const [nome, selettori] of SEZIONI) {
      for (const sel of selettori.split(", ")) {
        const el = pg.locator(sel).first();
        if (await el.count() && await el.isVisible().catch(() => false)) {
          await el.scrollIntoViewIfNeeded().catch(() => {});
          await pg.waitForTimeout(250);
          await el.screenshot({ path: `docs/prove/378/${nome}-${tema}-${w}.png` }).catch(() => {});
          if (w === 1440) presi.add(`${nome} [${tema}]`);
          break;
        }
      }
    }
    // /prezzi intera di notte (le sue ombre sono curate qui)
    if (tema === "notte" && w === 1440) {
      await pg.goto(`${BASE}/prezzi`, { waitUntil: "networkidle", timeout: 120000 }).catch(() => {});
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: `docs/prove/378/prezzi-notte-1440.png`, fullPage: true }).catch(() => {});
    }
    await ctx.close();
  }
}
console.log("sezioni prese a 1440:", [...presi].sort().join(", "));
await browser.close();
