// ─────────────────────────────────────────────────────────────────────────────
// VOCE 261 — IL CATALOGO DI MERCATO, PROVATO SUL BANCO VERO.
//
// Le prove del capitolato, una per una:
//   1. SEMINA IDEMPOTENTE (stessa legge della 233): la prima chiamata inserisce
//      i 60, la seconda ZERO — contro il server VERO di e2e/run.mjs col
//      database finto, via X-Admin-Key.
//   2. IL CATALOGO FILTRA: /modelli mostra i chip delle categorie di mercato,
//      il chip «Ristorazione» lascia ≥ 4 schede e le miniature SI VEDONO
//      (il file servito dall'origine, reso dall'editor vero).
//   3. IL CONTENUTO È QUELLO: il json seminato (letto dal database finto)
//      porta la coppia tipografica citata, lo slot foto marcato
//      `slot-foto-<ruolo>` e l'etichetta «foto …».
//   4. SALVA E RIAPRE: lo stesso json, servito all'editor vero, si carica con
//      tutti i suoi oggetti (window.__ed).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const ADMIN = { "x-admin-key": "e2e-261", "Content-Type": "application/json" };
const DB_FINTO = "http://127.0.0.1:4499/sql";

const query = async (sql) => {
  const r = await fetch(DB_FINTO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const j = await r.json();
  return j?.rows ?? [];
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await context.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

// i mock dell'editor (idioma smoke-template-192)
await pg.route("**/api/projects/templates**", (r) => {
  const u = r.request().url();
  if (/[?&]page=/.test(u))
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], nextPage: null }),
    });
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { json: JSON.stringify({ version: "5.3.0", objects: [] }) } }),
  });
});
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
  // ── 1. LA SEMINA, DUE VOLTE (legge della 233) ──
  const semina = async () => {
    const r = await fetch(`${BASE_URL}/api/templates/seed-builtins`, {
      method: "POST",
      headers: ADMIN,
    });
    return r.json();
  };
  // le righe di un banco precedente escono (la semina è DO NOTHING per
  // legge: non aggiornerebbe mai un json vecchio)
  await query(`DELETE FROM "project" WHERE "id" LIKE 'mercato-%'`);
  const prima = await semina();
  const totale = Number(prima?.totale ?? -1);
  check(
    totale >= 85,
    `la semina governa ${totale} template (25 built-in + 60 di griglia)`,
  );
  const seconda = await semina();
  const inseritiSeconda = Number(seconda?.inseriti ?? -1);
  check(
    inseritiSeconda === 0,
    `seconda semina: ${inseritiSeconda} inseriti — idempotente, nessun doppione`,
  );

  // ── 2. IL CATALOGO FILTRA PER MERCATO ──
  await pg.goto(`${BASE_URL}/modelli`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="mercati-chips"]', { timeout: 30_000 });
  const chips = await pg.locator('[data-testid="mercati-chip"]').count();
  check(chips === 13, `13 chip (Tutte + 12 categorie), trovati ${chips}`);

  const chip = pg.locator('[data-testid="mercati-chip"][data-mercato="ristorazione"]');
  await chip.click();
  // il clic può cadere prima dell'idratazione (la pagina è SSR): si aspetta
  // lo stato premuto, e se non arriva si riclica
  try {
    await pg.waitForFunction(
      () =>
        document
          .querySelector('[data-mercato="ristorazione"]')
          ?.getAttribute("aria-pressed") === "true",
      undefined,
      { timeout: 8_000 },
    );
  } catch {
    await chip.click();
    await pg.waitForFunction(
      () =>
        document
          .querySelector('[data-mercato="ristorazione"]')
          ?.getAttribute("aria-pressed") === "true",
      undefined,
      { timeout: 8_000 },
    );
  }
  const schede = await pg.locator('[data-testid="modelli-grid"] [data-testid="modelli-card"]').count();
  check(schede >= 4 && schede <= 5, `il chip «Ristorazione» lascia le sue schede (${schede})`);

  // le miniature si vedono davvero: i file serviti dall'origine. Le card
  // filtrate sono in vista, quindi il lazy-loading parte da solo.
  const miniatures = await pg.evaluate(async () => {
    const imgs = [...document.querySelectorAll('[data-testid="modelli-grid"] img')];
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((risolvi) => {
              img.onload = img.onerror = risolvi;
              setTimeout(risolvi, 15_000);
            }),
      ),
    );
    return {
      tot: imgs.length,
      viste: imgs.filter((i) => i.naturalWidth > 0).length,
    };
  });
  check(
    miniatures.tot > 0 && miniatures.viste === miniatures.tot,
    `tutte le miniature caricate (${miniatures.viste}/${miniatures.tot})`,
  );

  // ── 3. IL CONTENUTO SEMINATO È QUELLO CURATO ──
  const righe = await query(
    `SELECT "json" FROM "project" WHERE "id" = 'mercato-ristorazione-1'`,
  );
  const json = righe[0]?.[0] ? JSON.parse(righe[0][0]) : null;
  check(Boolean(json), "il template è nel database con il suo json");
  if (json) {
    const titolo = json.objects.find((o) => o.name === "titolo");
    check(
      titolo?.fontFamily === "Fraunces",
      `il titolo usa la coppia citata («organic» → Fraunces, trovato: ${titolo?.fontFamily})`,
    );
    const slot = json.objects.find((o) => o.name === "slot-foto-piatto");
    check(Boolean(slot), "lo slot foto è marcato «slot-foto-piatto» per la voce 258");
    const etichetta = json.objects.find((o) => o.name === "slot-etichetta");
    check(
      etichetta?.text === "foto piatto",
      `l'etichetta dello slot dice il ruolo («${etichetta?.text}»)`,
    );
  }

  // ── 4. SALVA E RIAPRE: il json del database apre nell'editor vero ──
  const colonne = await query(
    `SELECT "id", "name", "json", "width", "height" FROM "project" WHERE "id" = 'mercato-ristorazione-1'`,
  );
  const [rid, rname, rjson, rwidth, rheight] = colonne[0] ?? [];
  const rigaCompleta = rid
    ? {
        id: rid,
        name: rname,
        json: rjson,
        width: rwidth,
        height: rheight,
        isTemplate: true,
        thumbnailUrl: null,
        createdAt: "2026-08-31T00:00:00.000Z",
        updatedAt: "2026-08-31T00:00:00.000Z",
      }
    : null;
  await pg.route("**/api/projects/mercato-ristorazione-1**", (r) => {
    if (r.request().method() !== "GET") return r.fulfill({ status: 200, body: "{}" });
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: rigaCompleta }),
    });
  });
  const debugFetch = await pg.evaluate(async () => {
    const r = await fetch("/api/projects/mercato-ristorazione-1");
    const j = await r.json().catch(() => null);
    return { lunghezza: String(j?.data?.json ?? "").length, oggetti: (() => { try { return JSON.parse(j?.data?.json ?? "{}").objects?.length ?? -1; } catch { return -2; } })() };
  });
  console.log("  DEBUG fetch browser:", JSON.stringify(debugFetch));
  await pg.goto(`${BASE_URL}/editor/mercato-ristorazione-1`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  // il loadFromJSON iniziale è ASINCRONO: __ed c'è ma la tela si riempie un
  // istante dopo — si aspetta lo slot, che è l'oggetto più in fondo
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .some((o) => String(o.name).startsWith("slot-foto-")),
    undefined,
    { timeout: 20_000 },
  );
  const tela = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const objs = c.getObjects();
    const titolo = objs.find((o) => o.name === "titolo");
    return {
      oggetti: objs.length,
      nomi: objs.map((o) => `${o.name ?? o.type}:${o.fontFamily ?? ""}`).join(", "),
      fontTitolo: titolo?.fontFamily,
      slot: objs.some((o) => String(o.name).startsWith("slot-foto-")),
    };
  });
  check(tela.oggetti >= 5, `riaperto nell'editor: ${tela.oggetti} oggetti sulla tela`);
  check(tela.fontTitolo === "Fraunces", `e la coppia tipografica c'è (${tela.fontTitolo})`);
  check(tela.slot, "e lo slot foto è sulla tela");

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
  console.log(fallite.length ? "\n❌ GRIGLIA MERCATO FALLITO" : "\n✅ GRIGLIA MERCATO OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
