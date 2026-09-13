// LA PROVA BROWSER della FASE 2 (lettera 373) sul pannello Ridimensiona.
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const SEGRETO = "segreto-373";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };
const token = await encode({ token: { id: "alice-373", sub: "alice-373" }, secret: SEGRETO, salt: "authjs.session-token", maxAge: 3600 });
const intest = { "Content-Type": "application/json", cookie: `authjs.session-token=${token}` };

const crea = await (await fetch(`${BASE_URL}/api/projects`, { method: "POST", headers: intest,
  body: JSON.stringify({ name: "A4 stampa 373", json: '{"v":2,"pages":[]}', width: 2480, height: 3508, unitaMisura: "cm", dpi: 300 }) })).json();
const idStampa = crea.data.id;
console.log("progetto di stampa:", idStampa);

const browser = await chromium.launch({ ...launchOptions, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([{ name: "authjs.session-token", value: token, url: BASE_URL }]);
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const pg = await ctx.newPage();

await pg.goto(`${BASE_URL}/editor/${idStampa}`, { waitUntil: "domcontentloaded", timeout: 120000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 180000 });
// l'onboarding parte da solo per i progetti non-demo: lo chiudo (il suo overlay
// a tutto schermo intercetta i clic del pannello)
await pg.locator('[data-testid="onboarding-card"] button').first().click().catch(() => {});
await pg.waitForTimeout(500);

// apre Ridimensiona dalla rail
await pg.locator('[aria-label="Ridimensiona"], button:has-text("Ridimensiona")').first().click();
await pg.waitForSelector('[data-testid="resize-sidebar"]', { timeout: 20000 });

// 1) il campo larghezza (in cm, unità del documento) mostra 21
const largo = await pg.locator('[data-testid="resize-width"]').inputValue();
check(largo === "21", `il campo larghezza legge 21 cm («${largo}»)`);

// 2) l'angolo per tecnici: DPI 300, cambio a 150
await pg.locator('[data-testid="resize-tecnico-toggle"]').click();
const dpiLetto = await pg.locator('[data-testid="resize-tecnico-dpi"]').inputValue();
check(dpiLetto === "300", `il documento dichiara 300 DPI («${dpiLetto}»)`);

const wsPx = () => pg.evaluate(() => { const w = window.__ed.getWorkspace(); return Math.round(w.width) + "x" + Math.round(w.height); });
const pxPrima = await wsPx();
await pg.locator('[data-testid="resize-dpi-150"]').click();
await pg.waitForTimeout(1000);
const pxDopo = await wsPx();
check(pxPrima === "2480x3508" && pxDopo === "1240x1754", `cambio 300→150: ${pxPrima} → ${pxDopo}`);

// 3) i centimetri NON si muovono
const largoDopo = await pg.locator('[data-testid="resize-width"]').inputValue();
check(largoDopo === "21", `la carta resta: il campo largo legge ancora 21 («${largoDopo}»)`);

// 4) l'undo rimette i pixel
await pg.keyboard.press("Control+z");
await pg.waitForTimeout(1000);
const pxUndo = await wsPx();
check(pxUndo === "2480x3508", `l'undo rimette i pixel (${pxUndo})`);

// 5) il DPI persistito
const doc = await (await fetch(`${BASE_URL}/api/projects/${idStampa}`, { headers: { cookie: `authjs.session-token=${token}` } })).json();
check(doc.data.dpi === 150 && doc.data.unitaMisura === "cm", `persistito: ${doc.data.dpi} DPI, unità ${doc.data.unitaMisura}`);

await browser.close();
console.log(`\nprova resize 373: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
