import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 201 — l'intestazione del pannello d'aiuto segue il tema.
//
// La fascia dell'intestazione aveva `from-violet-50 to-fuchsia-50`: due colori
// Tailwind FISSI, senza variante scura, dentro un pannello `bg-card` che di
// notte è scuro. Di notte il titolo (text-foreground) su quella fascia chiara
// misurava 1,01 — invisibile.
//
// La prova accende il tema nei DUE posti che legge `src/lib/tema/nucleo.ts`
// (localStorage + cookie), apre il pannello coi testid veri, e misura il
// contrasto WCAG di ogni testo della fascia contro il fondo della fascia
// stesso, compositando l'alfa se il fondo è semitrasparente. Criteri della
// voce: titolo e secondario sopra 4,5 in ENTRAMBI i temi.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (c, m) => { console.log(c ? "  OK" : "  FAIL", m); if (!c) fallite.push(m); };

const parseRgba = (s) => {
  const m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
};
const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
const componi = (sopra, sotto) => ({
  r: sopra.r * sopra.a + sotto.r * (1 - sopra.a),
  g: sopra.g * sopra.a + sotto.g * (1 - sopra.a),
  b: sopra.b * sopra.a + sotto.b * (1 - sopra.a),
  a: 1,
});
const rapporto = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

for (const tema of ["giorno", "notte"]) {
  await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
  await pg.addInitScript((t) => {
    try {
      localStorage.setItem("immaginia.tema", t);
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  }, tema);

  try {
    await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
    await pg.waitForFunction(() => !!window.__ed, { timeout: 60000 });
    await pg.waitForTimeout(800);

    await pg.click('[data-testid="sidebar-aiuto"]');
    await pg.click('[data-testid="aiuto-tutorial"]');
    await pg.waitForSelector('[data-testid="help-panel"]', { timeout: 10000 });

    const esito = await pg.evaluate(() => {
      const rgb = (s) => {
        const m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
        return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
      };
      const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
      const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      const componi = (sopra, sotto) => ({
        r: sopra.r * sopra.a + sotto.r * (1 - sopra.a),
        g: sopra.g * sopra.a + sotto.g * (1 - sopra.a),
        b: sopra.b * sopra.a + sotto.b * (1 - sopra.a),
      });
      const rapporto = (a, b) => {
        const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
        return (l1 + 0.05) / (l2 + 0.05);
      };
      const pannello = document.querySelector('[data-testid="help-panel"]');
      if (!pannello) return null;
      const fascia = pannello.firstElementChild;
      const fs = getComputedStyle(fascia);
      const fondoPannello = rgb(getComputedStyle(pannello).backgroundColor);
      // un gradiente vive in backgroundImage, non in backgroundColor: si
      // misurano TUTTI gli stop e vince il peggiore (il contrasto che vedi
      // è quello dello stop più sfavorevole, non la media)
      const stop = [...fs.backgroundImage.matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)]
        .map((m) => ({ r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }));
      let fondo = rgb(fs.backgroundColor);
      if (fondo && fondo.a < 1) fondo = componi(fondo, fondoPannello);
      if (stop.length) {
        const fondi = stop.map((s) => (s.a >= 1 ? s : componi(s, fondo ?? fondoPannello)));
        fondo = fondi.sort((a, b) => lum(a) - lum(b))[0];
      }
      const testi = [...fascia.querySelectorAll("p")].map((p) => {
        const colore = rgb(getComputedStyle(p).color);
        return {
          frammento: (p.textContent || "").trim().slice(0, 26),
          rapporto: colore && fondo ? rapporto(colore, fondo) : 0,
        };
      });
      return {
        tema: document.documentElement.dataset.tema,
        fondoFascia: getComputedStyle(fascia).backgroundImage !== "none" ? getComputedStyle(fascia).backgroundImage : getComputedStyle(fascia).backgroundColor,
        testi,
      };
    });

    check(!!esito, `${tema}: pannello e fascia trovati`);
    if (esito) {
      check(esito.tema === tema, `${tema}: il documento dichiara il tema giusto (${esito.tema})`);
      console.log(`  ${tema}: fondo fascia = ${esito.fondoFascia}`);
      for (const t of esito.testi) {
        check(
          t.rapporto >= 4.5,
          `${tema}: "${t.frammento}" contrasto ${t.rapporto.toFixed(2)} >= 4,5`,
        );
      }
    }
  } catch (e) {
    console.log("ERRORE:", String(e).slice(0, 240));
    fallite.push("errore " + tema);
  } finally {
    await pg.evaluate(() => { try { document.querySelector('[data-testid="help-close"]')?.click(); } catch {} });
  }
}

await browser.close();
if (fallite.length) { console.error(`ROSSO: ${fallite.length} falliti`); process.exit(1); }
console.log("VERDE: l'intestazione dell'aiuto segue il tema in giorno e notte.");
