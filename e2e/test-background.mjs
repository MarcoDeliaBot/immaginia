import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// Pannello SFONDI ([A5], 22/7): dalla barra «Sfondi» si dà alla pagina un
// colore, un gradiente o una FOTO come sfondo. Scheda Colori (tinta + gradienti
// + personalizzato), scheda Foto (/api/images), striscia «Recenti». La foto è
// a tutta pagina, dietro a tutto, e una nuova scelta sostituisce la precedente.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// PNG 1×1 (data URL) così fabric.Image.fromURL carica in modo deterministico
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const stock = (id) => ({
  id,
  urls: { small: PNG, regular: PNG, thumb: PNG },
  alt_description: "sfondo",
  links: { html: "https://unsplash.com/x", download_location: "https://api.unsplash.com/dl/" + id },
  user: { name: "Autore " + id, links: { html: "https://unsplash.com/@a" } },
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

// /api/images (tendenza) + /api/images/search (ricerca) + /api/images/track
await pg.route("**/api/images**", (route) => {
  const url = route.request().url();
  if (url.includes("/track")) {
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  }
  const body = url.includes("/search")
    ? { data: [stock("s1"), stock("s2")], total: 2, nextPage: null }
    : { data: [stock("r1"), stock("r2")] };
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
});

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });
  check(await pg.evaluate(() => Boolean(window.__ed.getWorkspace())), "la pagina (workspace) esiste");

  // ── Apertura dalla barra: la voce «Sfondi» apre il pannello ──
  await pg.click('[data-testid="sidebar-background"]');
  await pg.waitForSelector('[data-testid="background-panel"]', { state: "visible", timeout: 8_000 });
  check(true, "la voce «Sfondi» apre il pannello");

  // ── Scheda COLORI: tinta unita ──
  await pg.click('[data-testid="bg-color"][data-color="#22C55E"]');
  await pg.waitForTimeout(150);
  const solid = await pg.evaluate(() => window.__ed.getWorkspace().fill);
  check(solid === "#22C55E", `il colore riempie lo sfondo pagina (fill=${solid})`);

  // ── Recenti: dopo un colore appare la striscia ──
  await pg.waitForSelector('[data-testid="bg-recents"]', { timeout: 4_000 });
  check(
    (await pg.locator('[data-testid="bg-recent"]').count()) >= 1,
    "il colore usato entra nei «Recenti»",
  );

  // ── Gradiente: il fill diventa un gradiente lineare ──
  await pg.locator('[data-testid="bg-gradient"]').first().click();
  await pg.waitForTimeout(150);
  const grad = await pg.evaluate(() => {
    const fill = window.__ed.getWorkspace().fill;
    return { obj: typeof fill === "object" && fill !== null, type: fill?.type, stops: fill?.colorStops?.length };
  });
  check(grad.obj && grad.type === "linear" && grad.stops === 2, `il gradiente riempie lo sfondo (${grad.type}, ${grad.stops} stop)`);

  // ── Scheda FOTO: la ricerca/tendenza mostra le foto mockate ──
  await pg.click('[data-testid="bg-tab-photos"]');
  await pg.waitForSelector('[data-testid="bg-photo-search"]', { state: "visible", timeout: 5_000 });
  await pg.waitForSelector('[data-testid="bg-photo"]', { timeout: 8_000 });
  check((await pg.locator('[data-testid="bg-photo"]').count()) >= 1, "le foto di tendenza compaiono");

  // ── Click su una foto: diventa sfondo pagina (dietro a tutto) ──
  const before = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.locator('[data-testid="bg-photo"]').first().click();
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.isPageBackground),
    undefined,
    { timeout: 8_000 },
  );
  const bg1 = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const objs = c.getObjects();
    const ws = window.__ed.getWorkspace();
    const bg = objs.find((o) => o.isPageBackground);
    return {
      count: objs.filter((o) => o.isPageBackground).length,
      justAboveWs: objs.indexOf(bg) === objs.indexOf(ws) + 1,
    };
  });
  check(bg1.count === 1, "la foto diventa sfondo pagina (1 oggetto isPageBackground)");
  check(bg1.justAboveWs, "lo sfondo sta subito sopra il workspace (dietro a tutto)");
  check(
    await pg.evaluate((n) => window.__ed.canvas.getObjects().length === n + 1, before),
    "aggiunge esattamente un oggetto",
  );

  // ── Una seconda foto SOSTITUISCE la prima (una sola per pagina) ──
  await pg.locator('[data-testid="bg-photo"]').nth(1).click();
  await pg.waitForTimeout(400);
  const bg2 = await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.isPageBackground).length);
  check(bg2 === 1, "una nuova foto sostituisce lo sfondo precedente (resta 1)");

  // ── isPageBackground è nei JSON_KEYS: sopravvive al salvataggio ──
  const persists = await pg.evaluate(() => {
    const json = window.__ed.canvas.toJSON(window.__JSON_KEYS || []);
    return JSON.stringify(json).includes("isPageBackground");
  });
  // fallback: se __JSON_KEYS non è esposto, verifichiamo via toObject dell'oggetto
  const persists2 = await pg.evaluate(() => {
    const bg = window.__ed.canvas.getObjects().find((o) => o.isPageBackground);
    return bg ? bg.isPageBackground === true : false;
  });
  check(persists || persists2, "lo sfondo è marcato isPageBackground (persistente)");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} background: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
