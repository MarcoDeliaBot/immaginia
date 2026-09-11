import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { writeFileSync } from "node:fs";

const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const info = { ricerche: 0, licenze: [], usato: null, mp4: null, crediti: null };

pg.on("response", (r) => {
  if (r.url().includes("/api/musica-libera/")) {
    console.log("·", r.status(), r.url().replace(BASE_URL, "").slice(0, 90));
  }
});

await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });

// una clip immagine dà durata
await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
  name: "sfondo.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"),
});
await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20000 });

// RICERCA VERA su Openverse
info.ricerche += 1;
await pg.locator('[data-testid="musica-libera-cerca"]').fill("piano");
await pg.waitForFunction(() => {
  const btn = document.querySelector('[data-testid="musica-libera-vai"]');
  return btn && !btn.disabled;
}, undefined, { timeout: 60000 });
await pg.locator('[data-testid="musica-libera-vai"]').click();
// la ricerca VERA con la rete del box può metterci qualche secondo
await pg.waitForTimeout(12000);
const diag = await pg.evaluate(() => ({
  ml: !!document.querySelector('[data-testid="musica-libera"]'),
  errore: document.querySelector('[data-testid="musica-libera-errore"]')?.textContent ?? null,
  risultati: document.querySelectorAll('[data-testid="musica-libera-risultati"] li').length,
}));
console.log("diag:", JSON.stringify(diag));
info.licenze = await pg.locator('[data-testid="musica-libera-licenza"]').allTextContents();
console.log("licenze:", JSON.stringify(info.licenze));
await pg.screenshot({ path: "/home/immaginia/prove/212/collaudo-risultati.png" });

// scelgo una CC-BY (attribuzione vera), se c'è
const indiceCcBy = info.licenze.findIndex((l) => l.includes("CC BY"));
if (indiceCcBy === -1) {
  console.log("NESSUNA CC-BY nei risultati: export rimandato");
  await pg.screenshot({ path: "/home/immaginia/prove/212/collaudo-fine.png" });
  await browser.close();
  process.exit(0);
}

await pg.locator('[data-testid="musica-libera-usa"]').nth(indiceCcBy).click();
await pg.waitForSelector('[data-testid="music-name"]', { timeout: 30000 });
info.usato = await pg.locator('[data-testid="music-name"]').textContent();
info.crediti = (await pg.locator('[data-testid="music-crediti"]').textContent()) ?? "";
console.log("usato:", info.usato, "| crediti:", info.crediti.slice(0, 120));
await pg.screenshot({ path: "/home/immaginia/prove/212/collaudo-traccia.png" });

// EXPORT MP4 (ffmpeg.wasm: ci può metterci un minuto)
await pg.locator('[data-testid="video-export"]').click();
try {
  await pg.waitForSelector('[data-testid="video-out"]', { timeout: 240_000 });
  const out = await pg.evaluate(() => ({
    nome: document.querySelector('[data-testid="video-out"]')?.textContent?.slice(0, 80),
    crediti: document.querySelector('[data-testid="video-out-crediti"]')?.textContent?.slice(0, 120) ?? null,
  }));
  info.mp4 = out;
  console.log("EXPORT:", JSON.stringify(out));
  await pg.screenshot({ path: "/home/immaginia/prove/212/collaudo-export.png" });
} catch (e) {
  console.log("EXPORT: timeout/fallito —", String(e).slice(0, 120));
}

writeFileSync("/home/immaginia/prove/212/collaudo.json", JSON.stringify(info, null, 1));
console.log("COLLAUDO FINITO");
await b.close();
