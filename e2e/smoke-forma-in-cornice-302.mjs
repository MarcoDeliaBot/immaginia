// ─────────────────────────────────────────────────────────────────────────────
// «TRASFORMA IN CORNICE» (voce 302, tranche 1 — incarico 240).
//
// Una nuvola (path) e un sigillo (polygon) diventano cornici porta-foto; la
// foto entra; l'allungo NON la tira: il pattern è ridisegnato cover (i pixel
// della metà rossa restano ~la metà della cornice). Su un testo la
// promozione è rifiutata. Un SVG a un tracciato si promuove come le altre.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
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
  pg.route("**/api/images**", (route) => {
    const url = route.request().url();
    if (url.includes("/track"))
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [{ ...stock("f1"), urls: { small: PNG, regular: PNG, thumb: PNG } }] }),
    });
  });
};

// Il PNG 400×200 (metà nera, metà rossa) lo genera il browser dopo
// l'apertura: deterministico e senza rete. La metà rossa è la sonda del (d).
let PNG = null;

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
        localStorage.setItem("immaginia.lang", "it");
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    }, [tema]);
    await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
    const pg = await ctx.newPage();
    finte(pg);
    await apriEditorReale(pg);

    PNG = await pg.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 400;
      c.height = 200;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#111111";
      ctx.fillRect(0, 0, 200, 200);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(200, 0, 200, 200);
      return c.toDataURL("image/png");
    });

    await pg.evaluate(() => {
      const ed = window.__ed;
      ed.canvas.getObjects().forEach((o) => ed.canvas.remove(o));
      ed.addCatalogShape("cloud");
      ed.addCatalogShape("seal");
      ed.addText("Testo");
      const tutti = ed.canvas.getObjects();
      const nuvola = tutti.find((o) => o.type === "path");
      const sigillo = tutti.find((o) => o.type === "polygon");
      const testo = tutti.find((o) => o.type === "textbox");
      nuvola.set({ left: 60, top: 60 });
      sigillo.set({ left: 600, top: 400 });
      testo.set({ left: 150, top: 150 });
      for (const o of [nuvola, sigillo, testo]) o.setCoords();
      // i riferimenti alle tre forme per i passi della prova
      window.__reel = { nuvola, sigillo, testo };
      ed.canvas.requestRenderAll();
    });

    // ── (a) la promozione: a 1440-giorno col menu VERO (tasto destro), le
    // altre combinazioni via API (lo stesso metodo che il menu chiama)
    const centroDi = async (tipo) =>
      pg.evaluate((tipo2) => {
        const canvas = window.__ed.canvas;
        const obj = canvas.getObjects().find((o) => o.type === tipo2 && !o.isFrame);
        if (!obj) return null;
        obj.setCoords();
        const tela = canvas.getElement().getBoundingClientRect();
        const r = obj.getBoundingRect(false, true);
        return {
          x: tela.left + r.left + r.width / 2,
          y: tela.top + r.top + r.height / 2,
        };
      }, tipo);
    if (larghezza === "1440" && tema === "giorno") {
      const centroNuvola = await centroDi("path");
      await pg.mouse.click(centroNuvola.x, centroNuvola.y, { button: "right" });
      await pg.locator('[data-testid="ctx-make-frame"]').waitFor({ state: "visible", timeout: 10_000 });
      await pg.click('[data-testid="ctx-make-frame"]');
    } else {
      await pg.evaluate(() => {
        window.__ed.trasformaInCornice(window.__reel.nuvola);
      });
    }
    await pg.waitForTimeout(300);
    const stato = await pg.evaluate(() => {
      const cornice = window.__ed.canvas.getObjects().find((o) => o.isFrame);
      return {
        isFrame: Boolean(cornice?.isFrame),
        fillPattern: Boolean(cornice && typeof cornice.fill === "object" && cornice.fill !== null),
        srcAssente: !cornice?.frameImageSrc,
        nome: cornice?.name,
      };
    });
    check(
      stato.isFrame && stato.fillPattern && stato.srcAssente && stato.nome === "picture-frame",
      `(a) la nuvola è cornice: pattern segnaposto, foto non ancora dentro · ${larghezza} · ${tema}`,
    );

    // ── (b) la foto entra VIA API (il pannello Media chiama lo stesso) ────
    const riempita = await pg.evaluate(
      (url) => window.__ed.fillFrameWithImage(url, window.__reel.nuvola) !== null,
      PNG,
    );
    await pg.waitForTimeout(400);
    check(Boolean(riempita), `(b) la foto riempie la cornice via API · ${larghezza} · ${tema}`);

    // ── (c)+(d) l'allungo: scala 1 e pixel COVER ──────────────────────────
    await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects().find((f) => f.isFrame);
      o.set({ scaleX: 0.75, scaleY: 0.25 });
      o.setCoords();
      window.__ed.canvas.fire("object:modified", { target: o });
    });
    await pg.waitForTimeout(400);
    const dopo = await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects().find((f) => f.isFrame);
      const tela = window.__ed.canvas.getElement();
      const ctx = tela.getContext("2d");
      const r = o.getBoundingRect(false, true);
      const dati = ctx
        .getImageData(
          Math.round(r.left),
          Math.round(r.top),
          Math.max(2, Math.round(r.width)),
          Math.max(2, Math.round(r.height)),
        )
        .data;
      let rossi = 0;
      let tot = 0;
      for (let i = 0; i + 3 < dati.length; i += 4) {
        if (dati[i + 3] > 0) {
          if (dati[i] > 140 && dati[i + 1] < 110 && dati[i + 2] < 110) rossi += 1;
          tot += 1;
        }
      }
      return {
        sx: o.scaleX,
        sy: o.scaleY,
        rossi: tot ? Math.round((rossi / tot) * 100) : -1,
      };
    });
    check(dopo.sx === 1 && dopo.sy === 1, `(c) la scala torna 1 dopo il ridimensionamento · ${larghezza} · ${tema}`);
    check(
      dopo.rossi >= 30 && dopo.rossi <= 70,
      `(d) la cornice allungata mostra la foto COVER: ${dopo.rossi} % rossi (attesa 30–70) · ${larghezza} · ${tema}`,
    );
    await pg.screenshot({
      path: `/home/immaginia/prove/240/cornice-${larghezza}-${tema}.png`,
    });

    // ── (e) il sigillo: polygon promosso diventa path ─────────────────────
    const sigilloDopo = await pg.evaluate(() => {
      const cornice = window.__ed.trasformaInCornice(window.__reel.sigillo);
      return cornice ? { tipo: cornice.type, isFrame: !!cornice.isFrame } : null;
    });
    check(
      Boolean(sigilloDopo) && sigilloDopo.tipo === "path",
      `(e) il sigillo promosso è un PATH e è cornice · ${larghezza} · ${tema}`,
    );

    // ── (f) su un TESTO la promozione è rifiutata ─────────────────────────
    const rifiuto = await pg.evaluate(() => {
      const cornice = window.__ed.trasformaInCornice(window.__reel.testo);
      return {
        cornice: cornice === null ? "null" : "oggetto",
        eraFrame: Boolean(window.__reel.testo?.isFrame),
      };
    });
    check(
      rifiuto.cornice === "null" && !rifiuto.eraFrame,
      `(f) su un testo la promozione è rifiutata (${JSON.stringify(rifiuto)}) · ${larghezza} · ${tema}`,
    );

    // ── (g) un SVG a un tracciato (fuori catalogo) si promuove ────────────
    const svgDopo = await pg.evaluate(() => {
      const svg = new window.__fabric.Path("M950 500 L 1150 500 L 1050 700 Z", {
        left: 950,
        top: 500,
      });
      window.__ed.canvas.add(svg);
      const cornice = window.__ed.trasformaInCornice(svg);
      return cornice ? { tipo: cornice.type, isFrame: !!cornice.isFrame, frameId: cornice.frameId } : null;
    });
    check(
      Boolean(svgDopo) && svgDopo.tipo === "path" && svgDopo.isFrame,
      `(g) un SVG a un tracciato si promuove (${JSON.stringify(svgDopo)}) · ${larghezza} · ${tema}`,
    );

    await ctx.close();
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
