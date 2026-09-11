import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const PNG_1x1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const makeWav = (seconds = 4, rate = 8000) => {
  const n = Math.floor(seconds * rate); const dataSize = n * 2;
  const b = Buffer.alloc(44 + dataSize);
  b.write("RIFF", 0); b.writeUInt32LE(36 + dataSize, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36);
  b.writeUInt32LE(dataSize, 40);
  return b;
};
const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1400, height: 950 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }) }));
await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60000 });
await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30000 });
await pg.evaluate(() => {
  localStorage.removeItem("immaginia.video.project");
  return new Promise((res) => { const r = indexedDB.deleteDatabase("immaginia-video"); r.onsuccess = r.onerror = r.onblocked = () => res(null); });
});
await pg.reload({ waitUntil: "domcontentloaded" });
await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30000 });
await pg.setInputFiles('[data-testid="video-add"] input[type=file]', { name: "sfondo.png", mimeType: "image/png", buffer: PNG_1x1 });
await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20000 });
await pg.setInputFiles('[data-testid="music-add"] input[type=file]', { name: "canzone.wav", mimeType: "audio/wav", buffer: makeWav(4) });
await pg.waitForSelector('[data-testid^="tl-audio-"]', { timeout: 20000 });
await pg.locator('[data-testid="video-scrub"]').fill("2");
await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
await pg.waitForTimeout(400);
console.log("scrub value:", await pg.locator('[data-testid="video-scrub"]').inputValue());
const barra = pg.locator('[data-testid^="tl-audio-"]:not([data-testid$="-start"]):not([data-testid$="-end"])').first();
console.log("barre:", await pg.evaluate(() => document.querySelectorAll('[data-testid^="tl-audio-"]').length));
await barra.click();
await pg.waitForTimeout(400);
const stato = await pg.evaluate(() => {
  const split = document.querySelector('[data-testid="video-split"]');
  const sel = [...document.querySelectorAll('[data-testid^="tl-audio-"]')].filter((e) => !/-start$|-end$/.test(e.getAttribute("data-testid")));
  return {
    splitDisabled: split?.hasAttribute("disabled"),
    splitAria: split?.getAttribute("aria-label"),
    barre: sel.map((e) => e.getAttribute("data-testid")),
    tempo: document.querySelector('[data-testid="video-scrub"]')?.value,
  };
});
console.log(JSON.stringify(stato, null, 1));
await b.close();
