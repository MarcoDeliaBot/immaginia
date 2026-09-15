import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// COLLAUDO 148 (incarico 14) — MAGIC START CON BRAND KIT, AL VIVO.
//
// Il kit arriva dal database via /api/brand: qui la risposta è STUBBATA con i
// kit che rompono (un colore grigio medio, un colore scuro, un kit completo)
// e l'interfaccia è quella VERA di produzione. Per ogni scenario:
//   · le tre vesti lette dall'anteprima HTML (colori calcolati dal browser);
//   · il rapporto di contrasto WCAG di titolo e corpo contro il loro sfondo;
//   · ogni veste APPLICATA alla tela, con i colori degli oggetti generati
//     misurati sugli oggetti Fabric veri;
//   · schermate in docs/prove/148/.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3014";
const PROVE = "docs/prove/148";
mkdirSync(PROVE, { recursive: true });

const fallite = [];
let tot = 0;
const check = (c, m) => {
  tot += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const cr = (a, b) => {
  const l1 = lum(a), l2 = lum(b);
  return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 1000) / 1000;
};

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

let kitStub = null;
await context.route("**/api/brand", (route) => {
  if (kitStub) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: kitStub }) });
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) });
});
await context.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }));

const pg = await context.newPage();
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

await pg.goto(`${BASE}/demo?strumento=ai`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });

const pulisci = async () => {
  await pg.evaluate(() => {
    const c = window.__ed?.canvas;
    c?.getObjects().slice().forEach((o) => { if ((o.name ?? "").startsWith("magic-start:")) c.remove(o); });
    c?.renderAll();
  });
};

const leggiVesti = () =>
  pg.evaluate(() => {
    const hexDi = (rgb) => {
      const m = rgb.match(/\d+/g);
      return m ? "#" + m.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, "0")).join("") : null;
    };
    return [0, 1, 2].map((i) => {
      const card = document.querySelector(`[data-testid="magic-start-veste-${i}"]`);
      if (!card) return null;
      const anteprima = card.querySelector("div");
      const aa = card.querySelector("span");
      const corpoEl = anteprima?.querySelector("div");
      return {
        etichetta: (card.querySelector("p")?.textContent ?? "").trim(),
        sfondo: anteprima ? hexDi(getComputedStyle(anteprima).backgroundColor) : null,
        titolo: aa ? hexDi(getComputedStyle(aa).color) : null,
        corpo: corpoEl ? hexDi(getComputedStyle(corpoEl).color) : null,
      };
    });
  });

const leggiTela = () =>
  pg.evaluate(() => {
    const c = window.__ed?.canvas;
    const foglio = c?.getObjects().find((o) => o.name === "clip");
    return (c?.getObjects() ?? []).filter((o) => (o.name ?? "").startsWith("magic-start:")).map((o) => {
      const r = o.getBoundingRect();
      return {
        tipo: o.name.replace("magic-start:", ""),
        fill: o.fill,
        sfondo: o.backgroundColor || undefined,
        fuori: foglio ? (r.x < foglio.left || r.y < foglio.top || r.x + r.width > foglio.left + foglio.width || r.y + r.height > foglio.top + foglio.height) : null,
      };
    });
  });

for (const scenario of [
  { nome: "kit-grigio-medio", kit: { colori: ["#777777"], fontTitoli: null, fontTesto: null } },
  { nome: "kit-un-colore-scuro", kit: { colori: ["#0F172A"], fontTitoli: null, fontTesto: null } },
  { nome: "kit-completo", kit: { colori: ["#0F172A", "#22D3EE", "#F59E0B"], fontTitoli: "Space Grotesk", fontTesto: "Inter" } },
]) {
  console.log(`\n═══ SCENARIO ${scenario.nome} (${JSON.stringify(scenario.kit)}) ═══`);
  kitStub = scenario.kit;
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
  await pg.locator('[data-testid="ai-entra-magic-start"]').click();
  await pg.waitForSelector('[data-testid="magic-start-prompt"]', { timeout: 20_000 });
  await pg.waitForTimeout(900);
  await pg.locator('[data-testid="magic-start-prompt"]').fill("invito compleanno bambina 5 anni");
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `${PROVE}/148-${scenario.nome}-pannello.png` });

  const vesti = await leggiVesti();
  for (const [i, v] of vesti.entries()) {
    check(v.sfondo && v.titolo && v.corpo, `veste ${i} (${v.etichetta}): colori letti sf ${v.sfondo} ti ${v.titolo} co ${v.corpo}`);
    const rt = cr(v.titolo, v.sfondo);
    check(rt >= 4.5, `veste ${i}: titolo/sfondo = ${rt} (≥ 4,5)`);
  }
  check(vesti[0].etichetta.includes("Brand Kit") === scenario.kit.colori.length > 0, `la veste 0 ${scenario.kit.colori.length ? "dice «Brand Kit»" : "non dice «Brand Kit»"} («${vesti[0].etichetta}»)`);

  // applica OGNI veste e misura i testi GENERATI sulla tela
  for (const [i] of vesti.entries()) {
    // dopo ogni generazione lo strumento torna a «select» e il pannello AI
    // si CHIUDE: si riattiva lo strumento AI e si rientra in Magic Start
    if ((await pg.locator('[data-testid="magic-start-prompt"]').isVisible()) === false) {
      await pg.locator('[data-testid="sidebar-ai"]').click();
      await pg.waitForTimeout(500);
      await pg.locator('[data-testid="ai-entra-magic-start"]').click();
      await pg.locator('[data-testid="magic-start-prompt"]').waitFor({ state: "visible", timeout: 20_000 });
      // al rientro il prompt si svuota (lo stato della barra si resetta):
      // lo si ricompila, che è anche il viaggio vero di chi prova le vesti
      await pg.locator('[data-testid="magic-start-prompt"]').fill("invito compleanno bambina 5 anni");
      await pg.waitForTimeout(600);
    }
    await pg.locator(`[data-testid="magic-start-veste-${i}"]`).click();
    await pg.locator('[data-testid="magic-start-prompt"]').focus();
    await pg.keyboard.press("Control+Enter");
    await pg.waitForTimeout(700);
    const oggetti = await leggiTela();
    const titolo = oggetti.find((o) => o.tipo === "titolo");
    const corpo = oggetti.find((o) => o.tipo === "sottotitolo");
    // Lo sfondo della proposta NON è un oggetto: va sul foglio (changeBackground).
    const bg = await pg.evaluate(() => {
      const c = window.__ed?.canvas;
      const foglio = c?.getObjects().find((o) => o.name === "clip");
      return foglio?.fill?.toUpperCase() ?? null;
    });
    const ct = titolo && bg ? cr(titolo.fill, bg) : null;
    const cc = corpo && bg && corpo.fill ? cr(corpo.fill, bg) : null;
    check(ct !== null && ct >= 4.5, `veste ${i} APPLICATA: titolo ${titolo.fill} su ${bg} = ${ct} (≥ 4,5)`);
    if (cc !== null) console.log(`        (corpo ${corpo.fill} su ${bg} = ${cc})`);
    await pulisci();
  }
  await pg.screenshot({ path: `${PROVE}/148-${scenario.nome}-tela.png` });
  await pg.keyboard.press("Escape");
}

await browser.close();
console.log(`\nCOLLAUDO 148 (kit): ${fallite.length === 0 ? "VERDE" : "ROSSO"} — ${tot - fallite.length}/${tot}`);
process.exit(fallite.length === 0 ? 0 : 1);
