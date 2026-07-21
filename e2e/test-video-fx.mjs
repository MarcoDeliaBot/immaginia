import { chromium } from "playwright";

// FILTRI VIDEO per-clip (stile CapCut, notte 21/7): ogni clip (video o
// immagine) può avere un filtro colore. Anteprima in tempo reale via
// ctx.filter/CSS; baking in export via ffmpeg -vf (con fallback). Qui
// verifichiamo la UI e lo stato (l'export ffmpeg si valida sul live).

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// PNG 1×1 rosso valido (per creare una clip immagine deterministica)
const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1400, height: 950 } });
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }),
  }),
);

try {
  await pg.goto("http://localhost:3000/video", { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-add"]', { timeout: 30_000 });
  check(true, "la pagina /video si carica");

  // 1) carica un'immagine → nasce una clip
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  const clip = pg.locator('[data-testid="video-clip"]').first();
  await clip.waitFor({ state: "visible", timeout: 20_000 });
  check((await pg.locator('[data-testid="video-clip"]').count()) === 1, "l'immagine caricata diventa una clip in timeline");

  // 2) di default il filtro è 'none'
  check((await clip.getAttribute("data-filter")) === "none", "il filtro di default è 'none' (Originale)");

  // 3) selezionando la clip compare il pannello filtri con 8 opzioni
  await clip.click();
  await pg.waitForSelector('[data-testid="clip-filters"]', { timeout: 8_000 });
  const fxCount = await pg.locator('[data-testid="clip-filters"] button').count();
  check(fxCount === 8, `il pannello mostra 8 filtri (trovati ${fxCount})`);

  // 4) applica 'B/N' → lo stato della clip diventa 'bw'
  await pg.locator('[data-testid="fx-bw"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-filter") === "bw",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "cliccando B/N il filtro della clip diventa 'bw'");

  // 5) l'anteprima della miniatura riflette il filtro (CSS grayscale)
  const thumbFilter = await clip.locator("img").first().evaluate((el) => el.style.filter || "");
  check(/grayscale/.test(thumbFilter), `la miniatura applica il filtro CSS (${thumbFilter || "vuoto"})`);

  // 6) il bottone attivo è evidenziato (aria-pressed) e si può tornare a Originale
  check((await pg.locator('[data-testid="fx-bw"]').getAttribute("aria-pressed")) === "true", "il filtro attivo è marcato aria-pressed");
  await pg.locator('[data-testid="fx-none"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-filter") === "none",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "si può tornare a 'Originale' (none)");

  // 7) la canvas di anteprima esiste (il motore di preview è montato)
  check((await pg.locator('[data-testid="video-canvas"]').count()) === 1, "la canvas di anteprima è presente");

  // 8) SPLIT al playhead: col cursore a metà (1.5s su 3s) la clip si divide in due
  check(await pg.locator('[data-testid="video-split"]').isDisabled(), "il pulsante Dividi è disattivo col cursore all'inizio");
  await pg.$eval('[data-testid="video-scrub"]', (el) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    set.call(el, "1.5");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await pg.waitForTimeout(200);
  check(!(await pg.locator('[data-testid="video-split"]').isDisabled()), "il pulsante Dividi è attivo col cursore a metà clip");
  await pg.locator('[data-testid="video-split"]').click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="video-clip"]').length === 2,
    undefined,
    { timeout: 8_000 },
  );
  check((await pg.locator('[data-testid="video-clip"]').count()) === 2, "lo split crea due clip");
  const durs = await pg.locator('[data-testid="video-clip"]').allInnerTexts();
  check(durs.every((tx) => /1\.5s/.test(tx)), `le due metà durano ~1.5s ciascuna (${durs.map((d) => d.replace(/\s+/g, " ").trim()).join(" | ")})`);
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await browser.close();
console.log(`\n${failures.length ? "✗" : "✓"} video-fx: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
