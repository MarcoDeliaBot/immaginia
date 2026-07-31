// ─────────────────────────────────────────────────────────────────────────────
// HERO E BANNER WEB — la categoria nei formati (31/7, richiesta di Marco:
// «Tra i formati tra cui scegliere, manca il formato HERO»).
//
// ── PERCHE' QUESTA PROVA GUARDA LA CHIAMATA AL SERVER ──
// Verificare che i bottoni ci siano non dice niente: un bottone che mostra
// «1600 × 900 px» e poi crea un foglio 1080×1080 supererebbe qualunque
// controllo sul testo. La misura sbagliata NON da' errore — l'editor si apre,
// il disegno si fa, l'esportazione riesce — e si scopre a pubblicazione fatta,
// quando il banner sul sito e' tagliato.
//
// Quindi qui si preme il preset e si legge il CORPO della POST che parte:
// larghezza e altezza devono essere esattamente quelle scritte sul bottone.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
const errori = [];

// I cinque preset, scritti QUI a mano: una prova che li rileggesse dal registro
// che sta verificando sarebbe verde per costruzione.
const ATTESI = [
  { key: "np.f.heroArticolo", w: 1600, h: 900 },
  { key: "np.f.heroFullHd", w: 1920, h: 1080 },
  { key: "np.f.heroOpenGraph", w: 1200, h: 630 },
  { key: "np.f.heroShopifyDesktop", w: 1600, h: 500 },
  { key: "np.f.heroShopifyMobile", w: 800, h: 1200 },
];

try {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
  const creazioni = [];
  const json = (body) => (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

  await pg.route("**/api/auth/session**", json({
    user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
    expires: "2027-01-01T00:00:00Z",
  }));
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.route("**/api/admin/me**", json({ role: "user" }));
  await pg.route("**/api/users/me**", json({ data: { name: "Marco", email: "m@e.it", links: [] } }));
  await pg.route("**/api/projects/hero-1**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "hero-1", name: "Prova", json: "", width: 1080, height: 1350,
          userId: "u1", thumbnailUrl: null, isTemplate: null,
          createdAt: "2026-07-31T10:00:00Z", updatedAt: "2026-07-31T10:00:00Z",
        },
      }),
    }),
  );
  // La creazione: si registra il CORPO, che e' il punto di tutta la prova.
  await pg.route("**/api/projects", (r) => {
    if (r.request().method() === "POST") {
      try { creazioni.push(JSON.parse(r.request().postData() || "{}")); } catch { creazioni.push(null); }
      return r.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ data: { id: "hero-2" } }),
      });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });

  await pg.goto(`${BASE_URL}/editor/hero-1`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="navbar-new"]', { timeout: 45_000 });
  await pg.click('[data-testid="navbar-new"]');
  await pg.waitForSelector('[data-testid="newdesign-dialog"]', { timeout: 15_000 });

  // ── 1) La categoria esiste ed e' raggiungibile ─────────────────────────────
  console.log("\n— la categoria «Hero e banner web» —");
  check(
    (await pg.locator('[data-testid="np-cat-hero"]').count()) === 1,
    "la categoria compare fra i tipi di contenuto",
  );
  await pg.click('[data-testid="np-cat-hero"]');
  await pg.waitForTimeout(250);

  // ── 2) I cinque preset, con le misure scritte ──────────────────────────────
  console.log("\n— i cinque preset, con le misure giuste sotto —");
  for (const f of ATTESI) {
    const bottone = pg.locator(`[data-format="${f.key}"]`);
    const c = await bottone.count();
    if (c !== 1) { check(false, `${f.key}: atteso 1 bottone, trovati ${c}`); continue; }
    const testo = (await bottone.innerText()).replace(/\s+/g, " ");
    check(
      testo.includes(`${f.w} × ${f.h} px`),
      `${f.key} dichiara ${f.w} × ${f.h} px ("${testo.slice(0, 60)}")`,
    );
  }

  // ── 3) La nota Shopify, che si deve leggere PRIMA di scegliere ─────────────
  console.log("\n— la nota sul ritaglio del tema Shopify —");
  const nota = pg.locator('[data-testid="np-hero-shopify-note"]');
  check((await nota.count()) === 1, "la nota c'e'");
  const testoNota = await nota.innerText();
  check(
    /tema Shopify/i.test(testoNota) && /centro/i.test(testoNota),
    "dice che dipende dal tema E cosa fare (tenere al centro)",
  );
  check(await nota.isVisible(), "ed e' visibile senza aprire nient'altro");

  // ── 4) LA PROVA VERA: la misura che parte verso il server ──────────────────
  console.log("\n— premendo il preset parte la misura giusta, non un'altra —");
  await pg.click('[data-format="np.f.heroShopifyDesktop"]');
  await pg.waitForTimeout(900);
  check(creazioni.length === 1, `una sola creazione inviata (${creazioni.length})`);
  const corpo = creazioni[0];
  check(
    Boolean(corpo) && corpo.width === 1600 && corpo.height === 500,
    `il progetto nasce 1600×500 (ricevuto ${corpo?.width}×${corpo?.height})`,
  );

  // ── 5) Le altre categorie non si sono rotte ────────────────────────────────
  // Un formato nuovo che facesse sparire i social sarebbe una regressione che
  // nessuna delle prove qui sopra vedrebbe.
  console.log("\n— le categorie che c'erano prima ci sono ancora —");
  const pg2 = await ctx.newPage();
  pg2.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
  await pg2.route("**/api/auth/session**", json({}));
  await pg2.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg2.route("**/api/admin/me**", json({ role: "user" }));
  await pg2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg2.waitForSelector('[data-testid="navbar-new"]', { timeout: 45_000 });
  await pg2.click('[data-testid="navbar-new"]');
  await pg2.waitForSelector('[data-testid="newdesign-dialog"]', { timeout: 15_000 });
  for (const c of ["social", "print", "web", "business"]) {
    check(
      (await pg2.locator(`[data-testid="np-cat-${c}"]`).count()) === 1,
      `la categoria «${c}» e' ancora al suo posto`,
    );
  }
  // E la hero NON deve mostrare la nota Shopify quando si e' su un'altra
  // categoria: una nota che resta appesa parlerebbe di un formato che non e'
  // piu' selezionato.
  await pg2.click('[data-testid="np-cat-social"]');
  await pg2.waitForTimeout(200);
  check(
    (await pg2.locator('[data-testid="np-hero-shopify-note"]').count()) === 0,
    "la nota Shopify sparisce cambiando categoria",
  );

  console.log("\n— nessun errore in console —");
  check(errori.length === 0, `nessun errore JS (${errori.length}) ${errori.join(" | ")}`);
} catch (e) {
  check(false, `eccezione: ${String(e).slice(0, 300)}`);
} finally {
  await browser.close();
}

console.log(
  `\nFormati hero: ${fallite.length ? `${fallite.length} FALLITE` : "tutte le verifiche superate"}`,
);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
