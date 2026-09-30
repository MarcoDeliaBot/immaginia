// ─────────────────────────────────────────────────────────────────────────────
// VOCE 192 — I BUILT-IN GOVERNATI DAL DATABASE, LA PROVA NEL PANNELLO EDITOR.
//
// Dopo la semina, la riga del database vince su nome e riserva ANCHE nel
// pannello template dell'editor (era il limite dichiarato: un rinominato in
// Gestione template compariva qui col nome del file).
//
// Le tre prove di Marco:
//   1. modifica dal database → il pannello mostra la modifica (niente deploy);
//   2. DATABASE GIÙ → ripiego sui built-in dal file, nessun crash;
//   3. niente doppioni: ogni template compare una volta sola, rinominato o no.
// (L'idempotenza della semina è provata nel banco locale del 26/8 — semina 20
// inseriti, secondo lancio 0 — e per contratto sorgente in
// tests/template-192-ripenza.mock-test.ts.)
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const NOME_VECCHIO = "Mega Sale — Instagram post";
const NOME_NUOVO = "Mega Sale Estivo 2026";

let dbVivo = true; // il interruttore del secondo scenario

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});

await pg.route("**/api/projects/prova-192**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: {
        id: "prova-192", name: "Prova 192", width: 1080, height: 1080,
        isTemplate: null, thumbnailUrl: null, json: "",
        createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
      },
    }),
  }),
);
await pg.route("**/api/projects/templates**", (r) => {
  const u = r.request().url();
  const eLista = /[?&]page=/.test(u);
  const eSingolo = /\/templates\/[^/?]+$/.test(u);
  if (!dbVivo && eLista) {
    return r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "db-unavailable" }) });
  }
  // il json del singolo template (serve solo al clic: mock minimale)
  if (eSingolo) {
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { json: JSON.stringify({ version: "5.3.0", objects: [] }) } }),
    });
  }
  if (!eLista) return r.continue();
  if (!dbVivo) return r.fulfill({ status: 503, contentType: "application/json", body: "{}" });
  // La riga RINOMINATA in Gestione template + un template nato nel database
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: [
        {
          id: "builtin-mega-sale",
          name: NOME_NUOVO,
          width: 1080,
          height: 1080,
          isPro: true,
          isTemplate: true,
          updatedAt: "2026-08-31T10:00:00.000Z",
          thumbnailUrl: "/api/img/template/builtin-mega-sale",
        },
        {
          id: "tpl-db-nato",
          name: "Locandina nata nel database",
          width: 794,
          height: 1123,
          isPro: false,
          isTemplate: true,
          updatedAt: "2026-08-30T10:00:00.000Z",
          thumbnailUrl: "/api/img/template/tpl-db-nato",
        },
      ],
      nextPage: null,
    }),
  });
});
// le miniature della rotta immagini: un png trasparente basta a far rendere
// le card (senza, il fallback d'errore toglie l'alt e la riga sparisce)
await pg.route("**/api/img/template/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "image/png",
    body: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ),
  }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "m@x.it" }, expires: "2999-01-01T00:00:00Z" }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));

try {
  await pg.goto(`${BASE_URL}/editor/prova-192`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-templates"]');
  await pg.waitForSelector('[data-testid="templates-grid"]', { timeout: 30_000 }).catch(async () => {
    // il contenitore può non avere quel testid: aspetta una qualsiasi card
    await pg.waitForTimeout(1000);
  });
  await pg.waitForTimeout(800);

  // Il NOME della card vive nell'alt della miniatura (a hover è opaco):
  // si leggono le card per data-template-id e si guarda il loro alt.
  const leggiCard = async () =>
    pg.evaluate(() => {
      const pannello = [...document.querySelectorAll("aside")]
        .filter((a) => a.querySelector('[data-testid="template-card"]'))
        .pop();
      if (!pannello) return [];
      return [...pannello.querySelectorAll('[data-testid="template-card"]')].map(
        (c) => ({
          id: c.getAttribute("data-template-id"),
          alt: c.querySelector("img")?.getAttribute("alt") ?? "",
        }),
      );
    });

  // ── 1. la modifica dal database si Vede senza deploy ──
  const card = await leggiCard();
  const rinominata = card.filter((c) => c.id === "builtin-mega-sale");
  check(
    rinominata.length === 1 && rinominata[0].alt === NOME_NUOVO,
    `il built-in mostra il nome RINOMINATO dal database (${rinominata.map((c) => c.alt).join(", ") || "assente"})`,
  );
  check(
    card.every((c) => c.alt !== NOME_VECCHIO || c.id !== "builtin-mega-sale"),
    "il nome VECCHIO del file non compare più su quella card",
  );
  check(
    card.some((c) => c.id === "tpl-db-nato"),
    "il template nato nel database compare accanto ai built-in",
  );

  // ── 2. niente doppioni per id ──
  const idRipetuti = card
    .map((c) => c.id)
    .filter((id, i, tutti) => tutti.indexOf(id) !== i);
  check(idRipetuti.length === 0, `nessuna card duplicata (${idRipetuti.join(", ") || "ok"})`);
  // il conto esatto non si scrive a mano: ogni template nuovo lo faceva
  // invecchiare (25 -> 28 in due settimane). Il contratto della voce 192 e
  // nel confronto coi passaggi qui sotto: built-in + 1 di database.
  const cardConDb = card.length;

  // ── 3. DATABASE GIÙ: ripiego sui built-in dal file, nessun crash ──
  dbVivo = false;
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-templates"]');
  await pg.waitForTimeout(2500);
  const cardRipiego = await leggiCard();
  check(
    cardRipiego.some((c) => c.id === "builtin-mega-sale" && c.alt === NOME_VECCHIO),
    "col database giù tornano i built-in dal file, col nome del file",
  );
  check(
    cardRipiego.every((c) => c.alt !== "Locandina nata nel database"),
    "e il template del database, senza database, sparisce (nessun buco finto)",
  );
  check(
    cardConDb === cardRipiego.length + 1,
    `col database: ${cardRipiego.length} built-in + 1 di database = ${cardConDb} card`,
  );
  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

  // ── VOCE 141, tranche 1 (246): RICERCA, CATEGORIE, NOME SEMPRE VISIBILE ──
  // (recuperato dalla lettera 480: le sezioni del ramo 246, ricalcolate sul
  // mock di questa prova — i conti non si scrivono a mano, si leggono.)
  // Il database torna SU: la ricerca lavora sul catalogo pieno.
  dbVivo = true;
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-templates"]');
  await pg.waitForTimeout(2000);
  const conteggioIniziale = (await leggiCard()).length;
  check(conteggioIniziale === cardConDb, `il catalogo è di nuovo intero (${conteggioIniziale})`);

  // (a) «menu» nella casella: restano solo i modelli col menu nel nome
  await pg.fill('[data-testid="template-search"]', "menu");
  await pg.waitForTimeout(300);
  // la ricerca normalizza accenti e maiuscole: il confronto qui fa lo stesso
  const nomiMenu = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid="template-name"]')]
      .map((e) =>
        (e.textContent ?? "")
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .toLowerCase(),
      ),
  );
  check(
    nomiMenu.length > 0 && nomiMenu.every((n) => n.includes("menu")),
    `«menu» lascia solo i modelli col menu nel nome (${nomiMenu.length} card)`,
  );
  check(
    nomiMenu.length < conteggioIniziale,
    `e il conteggio scende (${conteggioIniziale} → ${nomiMenu.length})`,
  );

  // (b) il chip «Storie e reel» (senza ricerca): solo i 1080×1920
  await pg.fill('[data-testid="template-search"]', "");
  await pg.click('[data-testid="template-cat-storie-e-reel"]');
  await pg.waitForTimeout(300);
  // ⚠️ il browser serializza aspect-ratio CON gli spazi («1080 / 1920»)
  const rapporti = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid="template-card"]')].map(
      (c) => c.style.aspectRatio.replace(/\s/g, ""),
    ),
  );
  check(
    rapporti.length > 0 && rapporti.every((r) => r === "1080/1920"),
    `il chip «Storie e reel» lascia solo i 1080×1920 (${rapporti.length} card)`,
  );

  // (c) «Tutti»: il conteggio torna quello iniziale
  await pg.click('[data-testid="template-cat-tutti"]');
  await pg.waitForTimeout(300);
  const conteggioTornato = await pg.evaluate(
    () => document.querySelectorAll('[data-testid="template-card"]').length,
  );
  check(
    conteggioTornato === conteggioIniziale,
    `«Tutti» riporta il conteggio iniziale (${conteggioTornato} = ${conteggioIniziale})`,
  );

  // controllo positivo in pagina: «zzzz» → stato vuoto, zero card
  await pg.fill('[data-testid="template-search"]', "zzzz");
  await pg.waitForTimeout(300);
  check(
    await pg.locator('[data-testid="template-empty"]').isVisible(),
    "«zzzz»: lo stato vuoto compare",
  );
  check(
    (await pg.evaluate(() => document.querySelectorAll('[data-testid="template-card"]').length)) === 0,
    "«zzzz»: nessuna card in griglia",
  );

  // il nome della card si legge SENZA hover (a 390 px il hover non esiste):
  // prima si svuota la casella — con «zzzz» le card sono zero e il nome non c'è
  await pg.fill('[data-testid="template-search"]', "");
  await pg.waitForTimeout(300);
  const opacita = await pg.evaluate(() => {
    const nome = document.querySelector('[data-testid="template-name"]');
    return nome ? getComputedStyle(nome).opacity : null;
  });
  check(opacita === "1", `il nome della card è sempre visibile (opacity ${opacita})`);

  // le misure del tocco, a 1440 e a 390 (la casella 16 px: il minimo che a
  // 390 non fa zoomare iOS; i chip 44 px; il nome sempre leggibile)
  for (const [larghezza, altezza] of [[1440, 1000], [390, 844]]) {
    await pg.setViewportSize({ width: larghezza, height: altezza });
    await pg.waitForTimeout(300);
    const misure = await pg.evaluate(() => {
      const casella = document.querySelector('[data-testid="template-search"]');
      const chip = document.querySelector('[data-testid="template-cat-tutti"]');
      const nome = document.querySelector('[data-testid="template-name"]');
      return {
        font: casella ? parseFloat(getComputedStyle(casella).fontSize) : 0,
        chipH: chip ? chip.getBoundingClientRect().height : 0,
        nomeOpaco: nome ? getComputedStyle(nome).opacity : null,
      };
    });
    check(
      misure.font >= 16,
      `[${larghezza}] la casella ha font-size ≥ 16 px (${misure.font})`,
    );
    check(
      misure.chipH >= 44,
      `[${larghezza}] i chip hanno almeno 44 px di altezza (${misure.chipH})`,
    );
    check(
      misure.nomeOpaco === "1",
      `[${larghezza}] il nome si legge senza hover (opacity ${misure.nomeOpaco})`,
    );
  }
  await pg.setViewportSize({ width: 1440, height: 1000 });

  // ── le tre schermate della ricevuta (lettera 480, docs/prove/480/) ──
  await pg.evaluate(() => document.documentElement.classList.remove("dark"));
  // 1. una ricerca con risultati
  await pg.fill('[data-testid="template-search"]', "menu");
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: "docs/prove/480/ricerca-con-risultati.png" });
  // 2. un filtro per categoria (il chip lo deduce la prima card, stessa regola
  // del filtro: hardcoded su una categoria la griglia poteva svanire)
  await pg.fill('[data-testid="template-search"]', "");
  await pg.waitForTimeout(300);
  const slugFiltro = await pg.evaluate(() => {
    const card = document.querySelector('[data-testid="template-card"]');
    if (!card) return null;
    const [w, h] = card.style.aspectRatio.split("/").map((x) => parseFloat(x));
    const r = w / (h || 1);
    if (r >= 1.5) return "presentazioni-e-banner";
    if (r >= 0.9) return "post-instagram";
    if (r <= 0.62) return "storie-e-reel";
    return "poster-e-volantini";
  });
  if (slugFiltro) await pg.click(`[data-testid="template-cat-${slugFiltro}"]`);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: "docs/prove/480/filtro-categoria.png" });
  // 3. una ricerca senza risultati, col suo messaggio
  await pg.click('[data-testid="template-cat-tutti"]');
  await pg.fill('[data-testid="template-search"]', "zzzz");
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: "docs/prove/480/ricerca-senza-risultati.png" });
  await pg.fill('[data-testid="template-search"]', "");

  console.log(fallite.length ? "\n❌ TEMPLATE GOVERNATI FALLITO" : "\n✅ TEMPLATE GOVERNATI OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
