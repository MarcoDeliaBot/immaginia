import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 205 (voce 148, tranche 2): MAGIC START, dal prompt alla tela.
//
// La persona scrive «invito compleanno bambina 5 anni», preme Ctrl+Invio, e
// il foglio si riempie di livelli veri (textbox e rect) modificabili — TUTTO
// IN LOCALE: il contatore delle richieste /api/** durante il gesto resta a 0.
//
// CONTROLLO POSITIVO del contatore: prima del gesto la pagina ne ha già fatte
// almeno una (il monte delle letture): un contatore a 0 dappertutto è rotto.
//
// La textarea si legge anche a 390 px: font-size ≥ 16 px, misurato con
// getComputedStyle (le 36 lingue si leggono, non si indovinano).
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (d) => (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

// rotte registrate PRIMA della pagina (idioma barra-ai-due-fasi)
const pg = await context.newPage();
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

await pg.goto(`${BASE_URL}/demo?strumento=ai`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
const contatorePre = await pg.evaluate(() =>
  performance.getEntriesByType("resource").filter((r) => r.name.includes("/api/")).length,
);
check(
  contatorePre >= 1,
  `CONTROLLO POSITIVO contatore: prima del gesto la pagina ha già chiamato /api/** (${contatorePre} volte)`,
);

// apre Magic Start
await pg.locator('[data-testid="ai-entra-magic-start"]').click();
await pg.waitForSelector('[data-testid="magic-start-prompt"]', { timeout: 20_000 });
check(true, "la vista Magic Start si apre col prompt");

// ── VOCE 148, tranche 3 (249): LE TRE VESTI ──
// il fetch delle coppie del database parte al montaggio della vista: lo si
// lascia assestare PRIMA di armare il contatore del gesto
await pg.waitForTimeout(800);
const vestiInfo = () =>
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
      return {
        ariaChecked: card.getAttribute("aria-checked"),
        titleFont: card.getAttribute("data-title-font"),
        sfondo: anteprima ? hexDi(getComputedStyle(anteprima).backgroundColor) : null,
        coloreTitolo: aa ? hexDi(getComputedStyle(aa).color) : null,
        etichetta: (card.querySelector("p")?.textContent ?? "").trim(),
      };
    });
  });
check(
  (await pg.locator('[data-testid^="magic-start-veste-"]').count()) === 3,
  "tre vesti sono visibili sotto il prompt",
);
check(
  (await vestiInfo())[0]?.ariaChecked === "true",
  "la veste 0 è preselezionata",
);
check(
  !(await vestiInfo())[0]?.etichetta.includes("Brand Kit"),
  "senza Brand Kit la card 0 non dice «Brand Kit» (controllo positivo)",
);

// il contatore guarda SOLO il gesto (dal fill al Ctrl+Invio incluso)
const oggettiPrima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
let durante = 0;
const telemetria = [];
const ascolto = (r) => {
  const u = r.url();
  if (!u.includes("/api/")) return;
  // la telemetria degli eventi non è la funzione: si conta e si nomina a parte
  if (u.includes("/api/analytics/")) {
    telemetria.push(u.replace(BASE_URL, ""));
    return;
  }
  durante += 1;
};
pg.on("request", ascolto);

await pg.locator('[data-testid="magic-start-prompt"]').fill("invito compleanno bambina 5 anni");
// la scelta con le FRECCE: la 0 è accesa, destra accende la 1
await pg.locator('[data-testid="magic-start-veste-0"]').click();
await pg.locator('[data-testid="magic-start-vesti"]').press("ArrowRight");
await pg.waitForTimeout(200);
const dopoFreccia = await vestiInfo();
check(dopoFreccia[1]?.ariaChecked === "true", "la freccia destra accende la veste 1");
check(dopoFreccia[0]?.ariaChecked === "false", "e spegne la veste 0");
await pg.locator('[data-testid="magic-start-prompt"]').press("Control+Enter");
await pg.waitForTimeout(800);
pg.off("request", ascolto);

// il foglio si riempie di livelli veri
const dopo = await pg.evaluate(() => {
  const objs = window.__ed.canvas.getObjects();
  const nuovi = objs.filter((o) => String(o.name ?? "").startsWith("magic-start:"));
  return {
    tot: objs.length,
    nuovi: nuovi.length,
    tipi: nuovi.map((o) => o.type),
    nomi: nuovi.map((o) => o.name),
  };
});
check(dopo.tot - oggettiPrima >= 3, `i livelli crescono di ≥ 3 (${oggettiPrima} → ${dopo.tot})`);
check(dopo.tipi.every((t) => t === "textbox" || t === "rect"), `tipi veri: ${dopo.tipi.join(", ")}`);
check(dopo.nomi.every((n) => n.startsWith("magic-start:")), `ogni livello porta magic-start: (${dopo.nomi.join(", ")})`);

// il titolo sul foglio porta il carattere DELLA VESTE SCELTA (la 1)
const titoloVeste = await pg.evaluate(() => {
  const o = window.__ed.canvas
    .getObjects()
    .find((x) => x.name === "magic-start:titolo");
  return o ? { fontFamily: String(o.fontFamily ?? ""), fill: String(o.fill ?? "").toLowerCase() } : null;
});
check(
  titoloVeste?.fontFamily === dopoFreccia[1]?.titleFont,
  `il titolo ha il fontFamily della card 1 (${titoloVeste?.fontFamily} = ${dopoFreccia[1]?.titleFont})`,
);
check(
  Boolean(titoloVeste?.fill) && titoloVeste.fill === dopoFreccia[1]?.coloreTitolo,
  `e il fill è il colore della veste (${titoloVeste?.fill} = ${dopoFreccia[1]?.coloreTitolo})`,
);

// il pannello si chiude (torna allo strumento select)
const pannelloChiuso = await pg.locator('[data-testid="magic-start-prompt"]').count();
check(pannelloChiuso === 0, "il pannello si chiude dopo l'applicazione");

// le richieste API DURANTE il gesto: 0
check(durante === 0, `ZERO chiamate alle API durante il gesto (${durante})${telemetria.length ? " — telemetria a parte: " + telemetria.join(", ") : ""}`);

// ── con un BRAND KIT finto, la card 0 diventa «brand» (249) ──
await pg.route("**/api/brand**", json({
  data: { nome: "", logoUrl: null, colori: ["#0f172a", "#22d3ee"], fontTitoli: "Anton", fontTesto: null, email: null, telefono: null, sito: null },
}));
await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
await pg.waitForTimeout(800);
// con ?strumento=ai la barra AI è GIÀ aperta dopo il reload: cliccarla la
// chiuderebbe. Si entra dal menu solo se il prompt non si vede
if (!(await pg.locator('[data-testid="magic-start-prompt"]').isVisible().catch(() => false))) {
  if (!(await pg.locator('[data-testid="ai-entra-magic-start"]').isVisible().catch(() => false))) {
    await pg.locator('[data-testid="sidebar-aiuto"]').click().catch(() => {});
    await pg.locator('[data-testid="aiuto-ai"]').click().catch(() => {});
    await pg.waitForTimeout(600);
  }
  await pg.locator('[data-testid="ai-entra-magic-start"]').click().catch(() => {});
}
await pg.waitForSelector('[data-testid="magic-start-prompt"]', { timeout: 20_000 });
await pg.waitForTimeout(600);
const cardBrand = (await vestiInfo())[0];
check(
  cardBrand?.etichetta.includes("Brand Kit"),
  `col kit finto la card 0 dice «Brand Kit» (${cardBrand?.etichetta})`,
);
check(
  cardBrand?.sfondo === "#0f172a",
  `e il suo sfondo è il primario del kit (${cardBrand?.sfondo})`,
);

// 1440/390 × due temi: la vista si rimescola e si rilegge
for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
  for (const tema of ["chiaro", "scuro"]) {
    await pg.setViewportSize({ width: larghezza, height: 900 });
    await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
    await pg.waitForTimeout(300);
    // il gesto ha chiuso la barra (strumento select): la si riapre per
    // misurare la textarea a ogni larghezza e tema
    if (!(await pg.locator('[data-testid="magic-start-prompt"]').isVisible().catch(() => false))) {
      await pg.locator('[data-testid="sidebar-aiuto"]').click().catch(() => {});
      await pg.locator('[data-testid="aiuto-ai"]').click().catch(() => {});
      await pg.waitForTimeout(800);
      await pg.locator('[data-testid="ai-entra-magic-start"]').click().catch(() => {});
      await pg.waitForSelector('[data-testid="magic-start-prompt"]', { timeout: 20_000 });
    }
    const font = await pg.evaluate(() => {
      const el = document.querySelector('[data-testid="magic-start-prompt"]');
      return el ? parseFloat(getComputedStyle(el).fontSize) : -1;
    });
    check(font >= 16, `[${nome}/${tema}] textarea leggibile: font-size ${font}px`);
    // VOCE 148, tranche 3 (249): le misure del tocco sulle card
    const misureVesti = await pg.evaluate(() => {
      const card = document.querySelector('[data-testid="magic-start-veste-0"]');
      const testo = card?.querySelector("span");
      return {
        h: card ? card.getBoundingClientRect().height : 0,
        font: testo ? parseFloat(getComputedStyle(testo).fontSize) : 0,
      };
    });
    check(misureVesti.h >= 44, `[${nome}/${tema}] la card ha almeno 44 px di altezza (${misureVesti.h})`);
    check(misureVesti.font >= 13, `[${nome}/${tema}] i testi della card hanno almeno 13 px (${misureVesti.font})`);
    await pg.screenshot({ path: `/home/immaginia/prove/205/magic-start-${nome}-${tema}.png` });
    await pg.screenshot({ path: `/home/immaginia/prove/249/vesti-${nome}-${tema}.png` });
  }
}

await browser.close();
console.log(`SMOKE 205: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
