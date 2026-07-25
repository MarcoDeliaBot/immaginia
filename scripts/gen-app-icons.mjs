// ─────────────────────────────────────────────────────────────────────────────
// ICONE E SCHERMATE DI AVVIO per l'app mobile (Capacitor) — 25/7.
//
// Uso: node scripts/gen-app-icons.mjs
// Produce in `mobile/resources/` i sorgenti che `@capacitor/assets` ritaglia
// poi in tutte le misure di iOS e Android.
//
// Perché generarle e non disegnarle a mano: le misure sono tante, cambiano a
// ogni versione dei sistemi, e un'icona sbagliata di qualche pixel viene
// respinta in revisione. Qui c'è UNA fonte (il marchio vero) e un comando.
//
// Vincoli veri dei negozi, rispettati qui:
// · iOS 1024×1024 SENZA trasparenza e SENZA angoli arrotondati (li mette iOS);
// · Android adattiva: primo piano dentro il 66% centrale, il resto viene
//   ritagliato dalle maschere dei produttori;
// · schermata di avvio quadrata 2732×2732 con il marchio nel centro sicuro,
//   perché viene ritagliata in tutti i formati di schermo.
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const SPARK =
  "M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z";

const VIOLA = "#7C3AED";
const SCURO = "#1A1533";

const page = (body, style = "") => `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@1,600;1,700&display=swap" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{overflow:hidden}${style}</style>
</head><body>${body}</body></html>`;

// Icona piena: fondo pieno (niente trasparenza) e simbolo centrato.
const icon = (size, { flat = false } = {}) =>
  page(
    `<div class="i"><svg width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" viewBox="0 0 24 24" fill="#fff"><path d="${SPARK}"/></svg></div>`,
    `.i{width:${size}px;height:${size}px;display:grid;place-items:center;
      background:${flat ? VIOLA : "linear-gradient(135deg,#7C3AED 0%,#c026d3 55%,#fb923c 100%)"}}`,
  );

// Primo piano per l'icona adattiva Android: trasparente, simbolo entro il 66%.
const iconForeground = (size) =>
  page(
    `<div class="i"><svg width="${Math.round(size * 0.4)}" height="${Math.round(size * 0.4)}" viewBox="0 0 24 24" fill="#fff"><path d="${SPARK}"/></svg></div>`,
    `body{background:transparent}
     .i{width:${size}px;height:${size}px;display:grid;place-items:center}`,
  );

const iconBackground = (size) =>
  page(`<div class="i"></div>`, `.i{width:${size}px;height:${size}px;background:${VIOLA}}`);

// Schermata di avvio: quadrata, marchio nel centro sicuro (verrà ritagliata).
const splash = (size, dark) =>
  page(
    `<div class="s">
       <svg width="${Math.round(size * 0.1)}" height="${Math.round(size * 0.1)}" viewBox="0 0 24 24" fill="${dark ? "#fff" : VIOLA}"><path d="${SPARK}"/></svg>
       <div class="wm">immag<i>i</i>nia</div>
     </div>`,
    `.s{width:${size}px;height:${size}px;display:flex;flex-direction:column;align-items:center;
       justify-content:center;gap:${Math.round(size * 0.03)}px;
       background:${dark ? SCURO : "linear-gradient(135deg,#ffffff 0%,#f6f3ff 55%,#fdf1fb 100%)"}}
     .wm{font-family:'Fraunces',Georgia,serif;font-style:italic;font-weight:600;
       font-size:${Math.round(size * 0.075)}px;letter-spacing:-.02em;
       color:${dark ? "#fff" : "#1e1b2e"};line-height:1}
     .wm i{font-style:italic;color:${dark ? "#c4b5fd" : VIOLA}}`,
  );

// Immagine in evidenza del Play Store: misura fissa, orizzontale.
const feature = page(
  `<div class="f">
     <svg width="120" height="120" viewBox="0 0 24 24" fill="#fff"><path d="${SPARK}"/></svg>
     <div>
       <div class="wm">immag<i>i</i>nia</div>
       <div class="tag">Crea grafiche gratis, senza limiti</div>
     </div>
   </div>`,
  `.f{width:1024px;height:500px;display:flex;align-items:center;gap:40px;padding:0 72px;
     background:linear-gradient(135deg,#7C3AED 0%,#c026d3 60%,#fb923c 100%)}
   .wm{font-family:'Fraunces',Georgia,serif;font-style:italic;font-weight:600;
     font-size:88px;color:#fff;line-height:1}
   .wm i{font-style:italic;color:#fde68a}
   .tag{margin-top:16px;font-family:system-ui,sans-serif;font-size:32px;color:rgba(255,255,255,.92)}`,
);

mkdirSync("mobile/resources", { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const shot = async (html, width, height, path, transparent = false) => {
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.setContent(html, { waitUntil: "networkidle" }).catch(() => {});
  await tab.evaluate(() => document.fonts?.ready).catch(() => {});
  await tab.waitForTimeout(700);
  await tab.screenshot({
    path,
    omitBackground: transparent,
    clip: { x: 0, y: 0, width, height },
  });
  await tab.close();
  console.log("creato", path);
};

// iOS + Android, sorgenti per @capacitor/assets
await shot(icon(1024), 1024, 1024, "mobile/resources/icon.png");
await shot(iconForeground(1024), 1024, 1024, "mobile/resources/icon-foreground.png", true);
await shot(iconBackground(1024), 1024, 1024, "mobile/resources/icon-background.png");
await shot(splash(2732, false), 2732, 2732, "mobile/resources/splash.png");
await shot(splash(2732, true), 2732, 2732, "mobile/resources/splash-dark.png");
// Materiale di scheda per i negozi
await shot(icon(512, { flat: true }), 512, 512, "mobile/resources/play-icon-512.png");
await shot(feature, 1024, 500, "mobile/resources/play-feature-1024x500.png");

await browser.close();
console.log(
  "\nFatto. Passo successivo:\n" +
    "  npx @capacitor/assets generate --iconBackgroundColor '#7C3AED' --splashBackgroundColor '#FFFFFF' --splashBackgroundColorDark '#1A1533'\n" +
    "(vedi docs/CAPACITOR.md)",
);
