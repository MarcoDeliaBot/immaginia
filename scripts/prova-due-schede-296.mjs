import { chromium } from "playwright";
const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60000 });
await pg.locator('[data-testid="sidebar-elements"], [data-testid="sidebar-shapes"]').first().click().catch(() => {});
await pg.waitForTimeout(700);

// la GRIGLIA di tessere: cornici e collage sono DUE tessere diverse
check((await pg.locator("[data-testid='cat-card-frames']").count()) === 1, "la griglia ha la tessera Cornici");
check((await pg.locator("[data-testid='cat-card-collage']").count()) === 1, "la griglia ha la tessera Collage fotografico");
await pg.screenshot({ path: "docs/prove/296/home-tessere-1440.png" });

// CLIC SULLA TESSERA COLLAGE → la scheda collage con le sue griglie
await pg.locator("[data-testid='cat-card-collage']").click();
await pg.waitForTimeout(800);
const tabCollageAttiva = await pg.evaluate(() => {
  const tab = document.querySelector('[data-testid="cornici-tab-collage"]');
  const tabCornici = document.querySelector('[data-testid="cornici-tab-cornici"]');
  return {
    tabEsiste: Boolean(tab && tabCornici),
    collageAttivo: tab?.getAttribute("aria-selected") ?? tab?.className ?? "",
    corniciAttivo: tabCornici?.getAttribute("aria-selected") ?? "",
    titolo: [...document.querySelectorAll("h3,h4")].map((e) => e.textContent?.trim()).filter(Boolean).slice(0, 3),
  };
});
check(tabCollageAttiva.tabEsiste, "le DUE TAB esistono nella scheda (cornici/collage)");
check(
  tabCollageAttiva.corniciAttivo !== "true",
  `dalla tessera Collage NON si atterra sulla vista cornici (cornici attiva: ${tabCollageAttiva.corniciAttivo})`,
);
await pg.screenshot({ path: "docs/prove/296/scheda-collage-1440.png" });

// torna alla griglia e apri CORNICI → la scheda cornici con le sagome
await pg.locator("[data-testid='frames-back-elements']").click();
await pg.waitForTimeout(600);
const homeDiNuovo = (await pg.locator("[data-testid='cat-card-frames']").count()) > 0;
check(homeDiNuovo, "il torna riporta alla griglia");
await pg.locator("[data-testid='cat-card-frames']").click();
await pg.waitForTimeout(800);
const cornici = await pg.evaluate(() => {
  const tab = document.querySelector('[data-testid="cornici-tab-cornici"]');
  const sagome = [...document.querySelectorAll("h3,h4,p")].some((e) => /Sagome da riempire/i.test(e.textContent ?? ""));
  const tabColl = document.querySelector('[data-testid="cornici-tab-collage"]');
  return { corniciAttiva: tab?.getAttribute("aria-pressed"), sagome: sagome, collageAttivo: tabColl?.getAttribute("aria-pressed") };
});
check(cornici.corniciAttiva === "true" && cornici.collageAttivo === "false", `dalla tessera Cornici: tab cornici attiva e collage spenta (aria-pressed ${cornici.corniciAttiva}/${cornici.collageAttivo})`);
check(cornici.sagome, "la schermata cornici mostra «Sagome da riempire con le tue foto»");
check(cornici.collageAttivo !== "true", "la vista collage NON è attiva nella schermata cornici");
await pg.screenshot({ path: "docs/prove/296/scheda-cornici-1440.png" });

await browser.close();
console.log(`\nprova due schede 296: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
