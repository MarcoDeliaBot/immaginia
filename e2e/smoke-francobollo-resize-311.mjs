// ─────────────────────────────────────────────────────────────────────────────
// IL FRANCOBOLLO SI RICOMPONE AL RESIZE (voce 311 — incarico 239).
//
// Il `seal` allungato a 300×100: a fine gesto la scala torna 1, il rettangolo
// resta 300×100 e — sui pixel — la profondità dei denti sul bordo lungo è
// quella del bordo corto (su main: 23 px contro 8). Un secondo francobollo
// lasciato quadrato non si muove di un pixel. Screenshot a 1440 e 390.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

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
};

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  for (const [larghezza, tema] of [["1440", "giorno"], ["390", "giorno"]]) {
    const ctx = await b.newContext({
      viewport: { width: Number(larghezza), height: larghezza === "390" ? 844 : 900 },
      colorScheme: tema === "notte" ? "dark" : "light",
    });
    const pg = await ctx.newPage();
    finte(pg);
    await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

    // la demo si svuota: i pixel da misurare sono quelli del francobollo
    await pg.evaluate(() => {
      const ed = window.__ed;
      ed.canvas.getObjects().forEach((o) => ed.canvas.remove(o));
      ed.addCatalogShape("seal");
      ed.addCatalogShape("seal");
      const [primo, secondo] = ed.canvas.getObjects();
      // il primo si allunga, il secondo resta quadrato
      primo.set({ scaleX: 0.75, scaleY: 0.25, left: 120, top: 160 });
      primo.setCoords();
      secondo.set({ left: 700, top: 700 });
      secondo.setCoords();
      ed.canvas.requestRenderAll();
    });

    // il gesto: object:modified con la scala non uniforme
    await pg.evaluate(() => {
      const obj = window.__ed.canvas.getObjects()[0];
      window.__ed.canvas.fire("object:modified", { target: obj });
    });
    await pg.waitForTimeout(300);

    // (a) scala 1 e misura 300×100
    const stato = await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects()[0];
      return {
        sx: o.scaleX,
        sy: o.scaleY,
        w: Math.round(o.width),
        h: Math.round(o.height),
        punti: o.points.length,
      };
    });
    check(
      stato.sx === 1 && stato.sy === 1,
      `(a) la scala torna 1 (${stato.sx}×${stato.sy}) · ${larghezza}`,
    );
    // il rettangolo VISIVO: il bounding del seal di base è 392×392 (il
    // contorno lascia 4 di margine per lato, dall'8/7); allungato 0.75×0.25
    // l'utente lo vede 294×98 e il ricomposto ridisegna 286×90 (+/-6: il
    // campionamento d'arco non mette una punta esatta sull'asse)
    check(
      Math.abs(stato.w - 286) <= 8 && Math.abs(stato.h - 90) <= 6,
      `(a) il rettangolo resta allungato ~294×98 (${stato.w}×${stato.h}) · ${larghezza}`,
    );
    check(stato.punti >= 40, `(a) i denti si sono ridisegnati (${stato.punti} punti) · ${larghezza}`);

    // (b) PIXEL: profondità del dente sul bordo alto contro il bordo sinistro.
    // I punti dell'oggetto (pari = punte, dispari = valli) si portano in
    // coordinate della tela con la matrice, poi si leggono le prime righe
    // (o colonne) d'inchiostro dal canvas di Fabric.
    const misure = await pg.evaluate(() => {
      const cv = window.__ed.canvas;
      const o = cv.getObjects()[0];
      const tela = cv.getElement();
      const ctx = tela.getContext("2d");
      const dati = ctx.getImageData(0, 0, tela.width, tela.height).data;
      const inchiostro = (x, y) => {
        const i = (Math.round(y) * tela.width + Math.round(x)) * 4;
        return dati[i] < 220 && dati[i + 3] > 0;
      };
      const m = o.calcTransformMatrix();
      const trasformati = o.points.map((p) => {
        const v = window.__fabric.util.transformPoint(p, m);
        return [v.x, v.y];
      });
      // colonna/riga con la prima tinta non-fondo, scendendo da sopra / da sinistra
      const primaRiga = (col, yDa, yA) => {
        for (let y = Math.round(yDa); y <= Math.round(yA); y++)
          if (inchiostro(col, y)) return y;
        return -1;
      };
      const primaCol = (riga, xDa, xA) => {
        const passo = xDa <= xA ? 1 : -1;
        for (let x = Math.round(xDa); x !== Math.round(xA) + passo; x += passo)
          if (inchiostro(x, riga)) return x;
        return -1;
      };
      // i PROFILI del bordo: per ogni colonna del rettangolo la prima riga
      // d'inchiostro scendendo (bordo alto), per ogni riga la prima colonna
      // da sinistra (bordo sinistro). La profondità del dentellato è
      // max − min del profilo: robusta, non dipende dal trovare la colonna
      // «giusta» a mano.
      const xs = trasformati.map((p) => Math.round(p[0]));
      const ys = trasformati.map((p) => Math.round(p[1]));
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const yMin = Math.min(...ys);
      const yMax = Math.max(...ys);
      const profiloAlto = [];
      for (let x = xMin; x <= xMax; x++) {
        const y = primaRiga(x, yMin - 5, yMax);
        profiloAlto.push(y >= 0 ? y : yMax);
      }
      const profiloLato = [];
      for (let y = yMin; y <= yMax; y++) {
        const x = primaCol(y, xMin - 5, xMax);
        profiloLato.push(x >= 0 ? x : xMax);
      }
      // il profilo va lisciato (l'antialias sgranato farebbe minimi finti)
      const liscia = (profilo) =>
        profilo.map((v, i) => {
          const a = profilo[Math.max(0, i - 2)];
          const b = profilo[Math.min(profilo.length - 1, i + 2)];
          return (a + v + v + v + b) / 5;
        });
      // la profondità del dente = massimo locale meno i minimi adiacenti
      const profonditaProfilo = (profilo) => {
        let migliore = 0;
        for (let i = 2; i < profilo.length - 2; i++) {
          if (profilo[i] >= profilo[i - 1] && profilo[i] >= profilo[i + 1]) {
            let sx = i - 1;
            while (sx > 0 && profilo[sx] >= profilo[sx + 1]) sx--;
            let dx = i + 1;
            while (dx < profilo.length - 1 && profilo[dx] >= profilo[dx - 1]) dx++;
            const base = (profilo[sx] + profilo[dx]) / 2;
            migliore = Math.max(migliore, profilo[i] - base);
            i = dx;
          }
        }
        return Math.round(migliore);
      };
      const d_alto = profonditaProfilo(liscia(profiloAlto));
      const d_lato = profonditaProfilo(liscia(profiloLato));
      return { d_alto, d_lato };
    });
    check(
      Math.abs(misure.d_alto - misure.d_lato) <= 2,
      `(b) i denti: profondità alto ${misure.d_alto} px vs lato ${misure.d_lato} px (±2) · ${larghezza}`,
    );

    // (c) il francobollo quadrato non si muove di un pixel
    const prima2 = await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects()[1];
      return JSON.stringify({ c: o.getCenterPoint(), p: o.points });
    });
    await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects()[1];
      window.__ed.canvas.fire("object:modified", { target: o });
    });
    await pg.waitForTimeout(200);
    const dopo2 = await pg.evaluate(() => {
      const o = window.__ed.canvas.getObjects()[1];
      return JSON.stringify({ c: o.getCenterPoint(), p: o.points });
    });
    check(prima2 === dopo2, `(c) il francobollo quadrato non si muove · ${larghezza}`);

    // screenshot del francobollo allungato
    await pg.evaluate(() => {
      const cv = window.__ed.canvas;
      const o = cv.getObjects()[0];
      cv.setViewportTransform([1, 0, 0, 1, 0, 0]);
      const r = o.getBoundingRect(true, true);
      cv.setDimensions({ width: Math.ceil(r.width) + 40, height: Math.ceil(r.height) + 40 });
      cv.setViewportTransform([1, 0, 0, 1, -r.left + 20, -r.top + 20]);
      cv.requestRenderAll();
    });
    await pg.waitForTimeout(300);
    await pg.screenshot({
      path: `/home/immaginia/prove/239/francobollo-${larghezza}-${tema}.png`,
    });
    await ctx.close();
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
