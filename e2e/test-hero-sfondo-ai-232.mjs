// ─────────────────────────────────────────────────────────────────────────────
// HERO: LO SFONDO LO FA L'AI, I TESTI RESTANO OGGETTI
// (voce 12, tranche 1 — incarico 232).
//
// Il flusso vero: si apre l'editor su un progetto finto (`apriEditorReale`),
// si carica `builtin-hero-lancio` (il JSON vero della voce 15), si apre il
// pannello Hero e si genera. Il generatore è FINTO (idioma
// smoke-barra-ai-due-fasi): `/avvia` cattura il prompt, `/ritira` consegna un
// PNG 1920×1080 costruito nel browser. Quindi:
//   · il prompt spedito porta il divieto di scritte;
//   · i 5 Textbox sono ancora 5, con lo stesso testo di prima;
//   · 1 sola image, all'indice 1 (un passo sopra il clip, sotto tutto);
//   · il rettangolo di fondo non c'è più;
//   · UN solo Undo rimette il rettangolo.
// Più le quattro schermate: 1440 e 390, giorno e notte.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

const JSON_HERO = readFileSync(
  new URL("../src/features/editor/data/templates/hero-lancio.json", import.meta.url),
  "utf8",
);
const SUFFISSO = "Background only. No text";

let dataUrlScena = null;

/** Le finte del banco: sessione, abbonamento e il generatore DUE FASI. */
const finte = (pg) => {
  pg.route("**/api/auth/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "Hero Test", email: "hero@test.local" },
        expires: "2027-01-01T00:00:00Z",
      }),
    }),
  );
  pg.route("**/api/subscriptions/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true, beta: true } }),
    }),
  );
  let avvia = null;
  pg.route("**/api/ai/generate-image/avvia", (route) => {
    avvia = route.request().postData() ?? "";
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lavoro: "lavoro-232", attesaMassimaMs: 60_000 }),
    });
  });
  pg.route("**/api/ai/generate-image/ritira", (route) => {
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: dataUrlScena }),
    });
  });
  return () => avvia;
};

/** Il flusso d'import e generazione, su qualunque pagina. */
const preparaHero = async (pg) => {
  await apriEditorReale(pg);
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  // PNG 1920×1080 costruito nel browser: è la "scena" che il generatore finto
  // consegna — le misure native vere del fondo dell'hero (D della 179).
  dataUrlScena = await pg.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1920;
    c.height = 1080;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, 1920, 1080);
    return c.toDataURL("image/png");
  });
  await pg.evaluate((json) => window.__ed.loadJson(json), JSON_HERO);
  await pg.waitForFunction(
    () =>
      window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length === 5,
    undefined,
    { timeout: 30_000 },
  );
  await pg.click('[data-testid="sidebar-hero"]');
  await pg.waitForSelector('[data-testid="hero-sfondo-prompt"]', { timeout: 20_000 });
  await pg.fill('[data-testid="hero-sfondo-prompt"]', "apertura conferenza di fotografia");
};

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const avviaCorpo = finte(pg);
  await preparaHero(pg);

  const testiPrima = await pg.evaluate(() =>
    window.__ed.canvas
      .getObjects()
      .filter((o) => o.type === "textbox")
      .map((o) => o.text),
  );
  check(testiPrima.length === 5, `hero-lancio parte con 5 Textbox (${testiPrima.length})`);

  await pg.click('[data-testid="hero-sfondo-genera"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 45_000 },
  );

  // a) il divieto di scritte viaggia nella richiesta
  const corpo = avviaCorpo() ?? "";
  check(
    corpo.includes(SUFFISSO) && corpo.includes("apertura conferenza di fotografia"),
    "la richiesta al generatore porta il tema e il divieto di scritte",
  );

  // b) i testi sono ancora 5, e sono GLI STESSI
  const dopo = await pg.evaluate(() => ({
    testi: window.__ed.canvas
      .getObjects()
      .filter((o) => o.type === "textbox")
      .map((o) => o.text),
    immagini: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
    primo: window.__ed.canvas.getObjects()[0]?.name,
    indice1: window.__ed.canvas.getObjects()[1]?.type,
    grandiRimasti: window.__ed.canvas
      .getObjects()
      .filter(
        (o) =>
          o.name !== "clip" &&
          o.type === "rect" &&
          (o.width ?? 0) * (o.scaleX ?? 1) >= 1919,
      ).length,
  }));
  check(
    dopo.testi.length === 5 && JSON.stringify(dopo.testi) === JSON.stringify(testiPrima),
    "i 5 Textbox sono ancora 5, con lo stesso testo",
  );
  check(dopo.immagini === 1, `c'è 1 sola immagine sul foglio (${dopo.immagini})`);
  check(
    dopo.primo === "clip" && dopo.indice1 === "image",
    "l'immagine sta all'indice 1: sopra il clip, sotto tutto",
  );
  check(
    dopo.grandiRimasti === 0,
    "il rettangolo di fondo non c'è più",
  );

  // c) UN solo Undo rimette il rettangolo
  await pg.evaluate(() => window.__ed.onUndo());
  await pg.waitForTimeout(400);
  const ripristinato = await pg.evaluate(() => ({
    indice1: window.__ed.canvas.getObjects()[1]?.type,
    immagini: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
    testi: window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
  }));
  check(
    ripristinato.indice1 === "rect" && ripristinato.immagini === 0 && ripristinato.testi === 5,
    "un solo Undo rimette il rettangolo (e i testi restano)",
  );

  // ── LE QUATTRO SCHERMATE: rifacendo il flusso nel tema e nel viewport ────
  const contestoConTema = async (larghezza, tema) => {
    const c = await b.newContext({
      viewport: { width: larghezza, height: larghezza === 390 ? 844 : 900 },
      colorScheme: tema === "notte" ? "dark" : "light",
    });
    await c.addInitScript(([tema]) => {
      try {
        localStorage.setItem("immaginia.tema", tema);
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    }, [tema]);
    await c.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
    return c;
  };
  for (const [larghezza, tema] of [["1440", "giorno"], ["1440", "notte"], ["390", "giorno"], ["390", "notte"]]) {
    const c = await contestoConTema(Number(larghezza), tema);
    const p = await c.newPage();
    finte(p);
    await preparaHero(p);
    await p.click('[data-testid="hero-sfondo-genera"]');
    await p.waitForFunction(
      () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
      undefined,
      { timeout: 45_000 },
    );
    await p.waitForTimeout(300);
    await p.screenshot({
      path: `/home/immaginia/prove/232/hero-sfondo-${larghezza}-${tema}.png`,
    });
    await c.close();
  }
  await ctx.close();
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
