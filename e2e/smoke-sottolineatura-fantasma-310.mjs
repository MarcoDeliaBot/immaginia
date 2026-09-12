// ─────────────────────────────────────────────────────────────────────────────
// LA SOTTOLINEATURA FANTASMA (voce 310 — incarico 238).
//
// Il percorso che riproduce i due difetti di Marco: testo «Pippo» (sconosciuto
// al dizionario) → correttore della barra flottante → «Pippo» sottolineato →
// il testo diventa «Casa» (nota al dizionario) col l'editing di Fabric
// (enterEditing/selectAll/insertChars: `text:changed` vero). Sul main:
//   (a) il pannello dice ancora «Pippo» (non riascolta),
//   (b) chiuso il pannello gli stili segati restano,
//   (c) il tasto Sottolineato OFF lascia il segno per carattere,
//   (d) i pixel: la fascia bassa del testo resta inchiostrata con OFF.
// Sul ramo: tutto verde. Più gli scatti del pannello prima/dopo.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

/** La quota di pixel «d'inchiostro» (luminanza < 0.5) nella fascia bassa
 *  (ultimo 15 % dell'altezza) del rettangolo del testo, letta da uno
 *  screenshot decodificato nel browser — niente getComputedStyle. */
const inchiostroBasso = async (pg) => {
  const base64 = await pg.evaluate(() => {
    const obj = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
    if (!obj) return null;
    const tela = window.__ed.canvas.getElement().getBoundingClientRect();
    const r = obj.getBoundingRect(false, true);
    return JSON.stringify({
      x: Math.max(0, tela.left + r.left),
      y: Math.max(0, tela.top + r.top),
      width: r.width,
      height: r.height,
    });
  });
  if (!base64) return -1;
  const zona = JSON.parse(base64);
  // la fascia e l'ultimo 15 % dell'altezza (come da lettera): con le soglie
  // calibrate sulle misure reali a scala ridotta (OFF ~8.6 % per antialias
  // delle basi, ON ~43.7 % per la riga) — vedi le asserzioni qui sotto
  const clip = {
    x: Math.round(zona.x),
    y: Math.round(zona.y + zona.height * 0.85),
    width: Math.max(4, Math.round(zona.width)),
    height: Math.max(4, Math.round(zona.height * 0.15)),
  };
  const buffer = await pg.screenshot({ clip });
  const b64 = buffer.toString("base64");
  return pg.evaluate(async (b) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b;
    await new Promise((fatto) => (img.onload = fatto));
    const cv = document.createElement("canvas");
    cv.width = img.width;
    cv.height = img.height;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    let inchiostro = 0;
    let tot = 0;
    for (let i = 0; i + 2 < d.length; i += 4) {
      const lum = 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]);
      if (lum < 0.5) inchiostro += 1;
      tot += 1;
    }
    return +(inchiostro / tot).toFixed(3);
  }, b64);
};

const finte = (pg) => {
  pg.route("**/api/auth/session**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true } }),
    }),
  );
  pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
};

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  for (const [larghezza, tema] of [["1440", "giorno"], ["1440", "notte"], ["390", "giorno"], ["390", "notte"]]) {
    const ctx = await b.newContext({
      viewport: { width: Number(larghezza), height: larghezza === "390" ? 844 : 900 },
      colorScheme: tema === "notte" ? "dark" : "light",
    });
    await ctx.addInitScript(([tema]) => {
      try {
        localStorage.setItem("immaginia.tema", tema);
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    }, [tema]);
    await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
    const pg = await ctx.newPage();
    finte(pg);
    await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    const etichetta = `${larghezza} · ${tema}`;

    // il testo sconosciuto, selezionato e SPOSTATO in un angolo libero: al
    // centro della demo ci sono oggetti sovrastanti che ruberebbero il clic
    await pg.evaluate(() => {
      const ed = window.__ed;
      ed.addText("Pippo");
      const obj = ed.canvas.getObjects().find((o) => o.type === "textbox");
      // corpo grande e interlinea compatta: la fascia bassa del rettangolo
      // diventa la zona della riga di sottolineatura (misurabile), non un
      // vuoto di interlinea
      obj.set({ left: 60, top: 40, fontSize: 200, lineHeight: 1 });
      obj.setCoords();
      ed.canvas.setActiveObject(obj);
      ed.canvas.requestRenderAll();
    });
    // il correttore della barra flottante
    await pg.click('[data-testid="ft-spell"]');
    await pg.waitForSelector('[data-testid="ft-spell-word-pippo"]', { timeout: 20_000 });
    await pg.screenshot({
      path: `/home/immaginia/prove/238/pannello-prima-${larghezza}-${tema}.png`,
    });

    // il testo cambia come lo cambia una persona: si entra in modifica, si
    // seleziona tutto e si batte. ⚠️ insertChars programmatico NON emette
    // `text:changed` (lo emette l'input reale via hidden textarea): la cura
    // ascolta quello.
    await pg.evaluate(() => {
      const obj = window.__ed.canvas.getActiveObject();
      obj.enterEditing();
      obj.selectAll();
      window.__ed.canvas.requestRenderAll();
    });
    await pg.waitForTimeout(200);
    await pg.keyboard.press("Control+a");
    await pg.keyboard.type("Casa", { delay: 70 });
    await pg.waitForTimeout(400);

    // (a) il pannello segue il testo
    const pippoAncora = await pg.locator('[data-testid="ft-spell-word-pippo"]').count();
    const vuoto = await pg.locator('[data-testid="ft-spell-empty"]').count();
    check(
      pippoAncora === 0 && vuoto === 1,
      `(a) il pannello segue il testo: «Pippo» via, elenco vuoto · ${etichetta}`,
    );
    await pg.screenshot({
      path: `/home/immaginia/prove/238/pannello-dopo-${larghezza}-${tema}.png`,
    });

    // (b) chiuso il pannello: nessuna sottolineatura per carattere
    await pg.keyboard.press("Escape");
    await pg.waitForTimeout(350);
    const stili = await pg.evaluate(() => {
      const obj = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
      return JSON.stringify(obj.styles ?? {});
    });
    check(
      !stili.includes('"underline":true'),
      `(b) chiuso il pannello: nessuna sottolineatura per carattere · ${etichetta}`,
    );

    // (c)+(d) il tasto Sottolineato: OFF prima (pixel), poi ON (controllo
    // positivo della sonda), poi OFF di nuovo. La toolbar superiore sta con
    // un oggetto SELEZIONATO: dopo l'Escape si riseleziona.
    await pg.evaluate(() => {
      const obj = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
      window.__ed.canvas.setActiveObject(obj);
      window.__ed.canvas.requestRenderAll();
    });
    await pg.waitForSelector('[data-testid="toolbar-underline"]', { timeout: 10_000 });
    await pg.click('[data-testid="toolbar-underline"]');
    await pg.waitForTimeout(200);
    await pg.click('[data-testid="toolbar-underline"]');
    await pg.waitForTimeout(200);
    const stiliDopoOff = await pg.evaluate(() =>
      JSON.stringify(window.__ed.canvas.getObjects().find((o) => o.type === "textbox").styles ?? {}),
    );
    check(
      !stiliDopoOff.includes('"underline":true'),
      `(c) Sottolineato OFF è OFF anche per carattere · ${etichetta}`,
    );
    const lumOff = await inchiostroBasso(pg);
    check(
      lumOff >= 0 && lumOff < 0.15,
      `(d) con OFF la fascia bassa ha ${(lumOff * 100).toFixed(1)} % d'inchiostro (< 15 %) · ${etichetta}`,
    );
    await pg.click('[data-testid="toolbar-underline"]');
    await pg.waitForTimeout(250);
    const lumOn = await inchiostroBasso(pg);
    check(
      lumOn > 0.35,
      `(d) con ON la fascia bassa ha ${(lumOn * 100).toFixed(1)} % d'inchiostro (> 35 %) · ${etichetta}`,
    );
    await pg.click('[data-testid="toolbar-underline"]');
    await ctx.close();
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
