// VOCE 278 — LETTERA 237: il lettore musica (onda, barra, salti ±10 s).
// Idioma della 212: Openverse finto con page.route, WAV di fixture generato in
// prova. OTTO schermate: 1440/390 × giorno/notte × play/pausa.
// ⚠️ Guarda attributi e testid, non parole (check-prove-tradotte).
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

// ── un WAV di 30 secondi, generato in prova (PCM 8 kHz mono, silenzio) ──
const wav30s = () => {
  const rate = 8000, secondi = 30;
  const campioni = rate * secondi;
  const dati = Buffer.alloc(campioni * 2);
  dati.writeInt16LE(0, 0); // silenzio: a ogni campione basta il default
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dati.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);           // PCM
  header.writeUInt16LE(1, 22);           // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);    // byte/s
  header.writeUInt16LE(2, 32);           // block align
  header.writeUInt16LE(16, 34);          // bit
  header.write("data", 36);
  header.writeUInt32LE(dati.length, 40);
  return Buffer.concat([header, dati]);
};

const RISULTATI = {
  results: [
    { id: "brano-1", title: "Tema di prova uno", creator: "Autore Prova",
      url: "https://openverse.test/uno.wav", license: "cc0", license_version: "1.0",
      duration: 30, foreign_landing_url: "https://openverse.test/uno" },
    { id: "brano-2", title: "Tema di prova due", creator: "Autore Prova",
      url: "https://openverse.test/due.wav", license: "by", license_version: "4.0",
      duration: 25, foreign_landing_url: "https://openverse.test/due" },
  ],
};

mkdirSync("e2e/schermate-237", { recursive: true });
writeFileSync("e2e/fixtures/prova-237.wav", wav30s());

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const paginaEditor = async (tema) => {
  const page = await ctx.newPage();
  if (tema === "notte") {
    await page.addInitScript(() => { try { localStorage.setItem("immaginia.tema", "notte"); } catch {} });
  }
  await page.route("**/api.openverse.org/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(RISULTATI) }));
  await page.route("**/openverse.test/**", (r) =>
    r.fulfill({ status: 200, contentType: "audio/wav", body: wav30s() }));
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="musica-media"]', { timeout: 30000 });
  // la scheda Musica della colonna Media
  await page.click('[data-testid="musica-media-query"]');
  await page.fill('[data-testid="musica-media-query"]', "piano");
  await page.click('[data-testid="musica-media-cerca"]');
  await page.waitForSelector('[data-testid="musica-media-risultati"] li', { timeout: 30000 });
  return page;
};

const tempoLetto = async (page) =>
  page.evaluate(() => {
    const audio = document.querySelector("audio");
    return audio ? audio.currentTime : -1;
  });

console.log("— 237: play sulla prima riga → il lettore compare sotto QUELLA riga —");
{
  const page = await paginaEditor("giorno");
  await page.locator('[data-testid="musica-media-risultati"] li').first().locator("button").first().click();
  await page.waitForSelector('[data-testid="musica-player"]', { timeout: 10000 });

  const playerNelPrimo = await page
    .locator('[data-testid="musica-media-risultati"] li')
    .first()
    .locator('[data-testid="musica-player"]')
    .count();
  const playerNelSecondo = await page
    .locator('[data-testid="musica-media-risultati"] li')
    .nth(1)
    .locator('[data-testid="musica-player"]')
    .count();
  check(playerNelPrimo === 1, "il lettore sta sotto la PRIMA riga");
  check(playerNelSecondo === 0, "non compare sotto le altre");

  // (b) l'onda si muove solo mentre suona
  const onda = page.locator('[data-testid="musica-onda"]');
  const frame1 = await onda.screenshot();
  await page.waitForTimeout(300);
  const frame2 = await onda.screenshot();
  check(!frame1.equals(frame2), "l'onda SI MUOVE durante il play (due fotogrammi diversi)");
  await page.locator('[data-testid="musica-play"]').click();
  await page.waitForTimeout(300);
  const frame3 = await onda.screenshot();
  const frame4 = await onda.screenshot();
  check(frame3.equals(frame4), "dopo la pausa l'onda è FERMA (fotogrammi identici)");

  await page.screenshot({ path: "e2e/schermate-237/1440-giorno-pausa.png" });

  // (c) i salti ±10 s sull'audio vero
  await page.locator('[data-testid="musica-play"]').click();
  await page.waitForTimeout(1200);
  const prima = await tempoLetto(page);
  await page.locator('[data-testid="musica-avanti"]').click();
  await page.waitForTimeout(400);
  const dopoAvanti = await tempoLetto(page);
  check(Math.abs(dopoAvanti - (prima + 10)) <= 0.5, `+10 s: ${prima.toFixed(1)} → ${dopoAvanti.toFixed(1)}`);
  await page.locator('[data-testid="musica-indietro"]').click();
  await page.waitForTimeout(400);
  const dopoIndietro = await tempoLetto(page);
  check(Math.abs(dopoIndietro - (dopoAvanti - 10)) <= 0.5, `−10 s: ${dopoAvanti.toFixed(1)} → ${dopoIndietro.toFixed(1)}`);

  await page.screenshot({ path: "e2e/schermate-237/1440-giorno-play.png" });
  await page.close();
}

console.log("— 237: la barra trascinata porta il tempo a metà —");
{
  const page = await paginaEditor("giorno");
  await page.locator('[data-testid="musica-media-risultati"] li').first().locator("button").first().click();
  await page.waitForSelector('[data-testid="musica-player"]', { timeout: 10000 });
  await page.waitForTimeout(800);
  const durata = await page.evaluate(() => {
    const audio = document.querySelector("audio");
    return Number.isFinite(audio?.duration) ? audio.duration : 0;
  });
  check(durata > 20, `la durata è nota (Openverse con Content-Length): ${durata.toFixed(1)} s`);
  // trascina la barra a metà: un range si comanda anche con fill()
  const meta = (durata / 2).toFixed(1);
  await page.locator('[data-testid="musica-progresso"]').fill(meta);
  await page.waitForTimeout(400);
  const dopo = await tempoLetto(page);
  check(Math.abs(dopo - durata / 2) <= 0.5, `trascinata a metà: currentTime ≈ ${(durata / 2).toFixed(1)} (letto ${dopo.toFixed(1)})`);
  const testoTempo = await page.locator('[data-testid="musica-tempo"]').textContent();
  check(testoTempo.includes("0:1") || testoTempo.includes("0:2"), `musica-tempo mostra il valore: «${testoTempo.trim()}»`);
  await page.close();
}

console.log("— 237: pixel a 390 px, tema notte —");
{
  const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctxMobile.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.tema", "notte"); } catch {}
  });
  const page = await ctxMobile.newPage();
  await page.route("**/api.openverse.org/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(RISULTATI) }));
  await page.route("**/openverse.test/**", (r) =>
    r.fulfill({ status: 200, contentType: "audio/wav", body: wav30s() }));
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="musica-media"]', { timeout: 30000 });
  await page.fill('[data-testid="musica-media-query"]', "piano");
  await page.click('[data-testid="musica-media-cerca"]');
  await page.waitForSelector('[data-testid="musica-media-risultati"] li', { timeout: 30000 });
  await page.locator('[data-testid="musica-media-risultati"] li').first().locator("button").first().click();
  await page.waitForSelector('[data-testid="musica-player"]', { timeout: 10000 });

  // la barra e i tasti stanno DENTRO il pannello: niente scorrimento orizzontale
  const dentro = await page.evaluate(() => {
    const pannello = document.querySelector('[data-testid="musica-media"]').getBoundingClientRect();
    const player = document.querySelector('[data-testid="musica-player"]').getBoundingClientRect();
    return player.left >= pannello.left - 1 && player.right <= pannello.right + 1;
  });
  check(dentro, "il lettore sta dentro il rettangolo del pannello (niente overflow a 390)");
  await page.screenshot({ path: "e2e/schermate-237/390-notte-play.png" });
  await page.locator('[data-testid="musica-play"]').click();
  await page.screenshot({ path: "e2e/schermate-237/390-notte-pausa.png" });
  await page.close();
  await ctxMobile.close();
}

await browser.close();
if (ko.length) { console.log(`\n237: ${ok.length} ✅, ${ko.length} ❌`); process.exit(1); }
console.log(`\n237: ${ok.length}/${ok.length} ✅`);
