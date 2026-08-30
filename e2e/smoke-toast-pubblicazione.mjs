// ─────────────────────────────────────────────────────────────────────────────
// SMOKE TOAST PUBBLICAZIONE (voce 263) — il toast di pubblicazione offre
// l'azione «Apri il progetto pubblicato» verso /d/<id>.
//
// La prova passa dalla UI VERA: ProjectsSection (montata da
// /dev/data-outage-preview, come la prova del blackout) fa la sua mutazione
// vera con usePublishDesign, e le rotte di rete sono IMITATE con page.route —
// nessun database, nessun provider. Si verifica che il toast compaia con
// l'azione, che il click apra l'URL ESATTO /d/<id> in una nuova pagina, e la
// controprova: senza id nella risposta il toast resta informativo, nessuna
// azione e nessun crash (zero pageerror per tutta la prova).
//
// Uso: node e2e/run.mjs e2e/smoke-toast-pubblicazione.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { chromium } from "playwright";

const ID_PUBBLICO = "pub-263-anteprima";

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

// gli errori non presi della pagina sono la definizione operativa di «crassa»:
// la controprova li conta e devono restare zero.
const errori = [];
ctx.on("page", (p) => p.on("pageerror", (e) => errori.push(String(e).slice(0, 120))));

const json = (body, status = 200) => (r) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

// La sessione e i dati che ProjectsSection (e TemplatesSection, sulla stessa
// pagina d'arnese) si aspettano: basta perché la griglia progetti si renda.
await ctx.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});
await ctx.route("**/api/auth/session**", json({
  user: { id: "e2e", name: "Marco", email: "marco@x.it" },
  expires: "2999-01-01T00:00:00Z",
}));
await ctx.route("**/api/projects**", (r) => {
  if (r.request().url().includes("/templates")) return json({ data: [] })(r);
  return json({
    data: [
      {
        id: "prog-263", name: "Volantino saga", width: 794, height: 1123,
        isPublic: false, isTemplate: false, isPro: false,
        thumbnailUrl: null,
      },
    ],
    nextPage: null,
  })(r);
});
await ctx.route("**/api/folders**", json({ data: [] }));
await ctx.route("**/api/social/my-published", json({ data: [] }));
await ctx.route("**/api/team/shared-with-me", json({ data: [] }));
await ctx.route("**/api/admin/me", json({ role: null }));
// la pagina pubblica del popup: basta l'URL, niente render vero
await ctx.route(`**/d/**`, (r) =>
  r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>d</title>" }),
);

// la rotta di pubblicazione IMITATA: prima con l'id, poi (controprova) senza
let rispondiConId = true;
await ctx.route("**/api/social/publish/**", (r) =>
  json(
    rispondiConId
      ? { ok: true, published: true, handle: "marco-test", id: ID_PUBBLICO }
      : { ok: true, published: true, handle: "marco-test" },
  )(r),
);

try {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 120)));
  await pg.goto(`${BASE_URL}/dev/data-outage-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });

  // la griglia si è resa col progetto imitato
  await pg.waitForSelector('[data-testid="project-name"]', { timeout: 30_000 });
  const nome = await pg.textContent('[data-testid="project-name"]');
  check((nome || "").includes("Volantino saga"), `il progetto imitato è in griglia (${(nome || "").trim()})`);

  // ── 1 · pubblica dal menu VERO del progetto ──
  // la barra rapida è group-hover: senza l'hover sulla card il bottone è
  // pointer-events-none e il click non parte mai.
  const apriMenu = async () => {
    await pg.hover('[data-testid="project-name"]');
    await pg.click('[data-testid="card-menu"]');
  };
  await apriMenu();
  await pg.click('[data-testid="publish-design"]');

  // il toast arriva, di successo, con l'azione
  await pg.waitForSelector('[data-sonner-toast][data-type="success"]', { timeout: 15_000 });
  const azione = pg.locator('[data-sonner-toast] [data-action]').first();
  const etichetta = (await azione.textContent({ timeout: 10_000 })) || "";
  check(etichetta.includes("Apri il progetto"), `il toast offre l'azione «Apri il progetto pubblicato» (${etichetta.trim()})`);

  // il click sull'azione apre /d/<id> ESATTO in una pagina nuova
  const [popup] = await Promise.all([
    ctx.waitForEvent("page", { timeout: 10_000 }),
    azione.click(),
  ]);
  check(
    popup.url() === `${BASE_URL}/d/${ID_PUBBLICO}`,
    `l'azione apre l'URL esatto /d/${ID_PUBBLICO} (${popup.url()})`,
  );
  await popup.close();

  // ── 2 · CONTROPROVA: la rotta senza id → toast onesto, nessuna azione ──
  // il primo toast svanisce da solo (4s di sonner, o prima se l'azione lo
  // congeda): lo si aspetta PRIMA di ripubblicare, così il toast letto dopo
  // la seconda pubblicazione è SENZA ambiguità il nuovo.
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-sonner-toast]').length === 0,
    { timeout: 12_000 },
  );
  rispondiConId = false;
  await apriMenu();
  await pg.click('[data-testid="publish-design"]');
  await pg.waitForSelector('[data-sonner-toast][data-type="success"]', { timeout: 15_000 });
  // il toast più nuovo è il PRIMO nell'elenco di sonner
  const nuovi = await pg.evaluate(() => {
    const t = document.querySelector('[data-sonner-toast]');
    return { tipo: t?.getAttribute("data-type"), azioni: t?.querySelectorAll("[data-action]").length ?? -1 };
  });
  check(nuovi.tipo === "success", `senza id il toast resta di successo (${nuovi.tipo})`);
  check(nuovi.azioni === 0, `senza id il toast NON offre l'azione (${nuovi.azioni} azioni)`);

  // la pagina è viva: la griglia risponde ancora
  await apriMenu();
  check(
    (await pg.locator('[data-testid="publish-design"]').count()) > 0,
    "senza id la pagina non crassa: il menu riapre e offre di nuovo Pubblica",
  );

  check(errori.length === 0, `zero errori non presi in pagina (${errori.join(" | ") || "nessuno"})`);

  console.log(ok ? "\n✅ TOAST PUBBLICAZIONE OK" : "\n❌ TOAST PUBBLICAZIONE FALLITO");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  ok = false;
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
