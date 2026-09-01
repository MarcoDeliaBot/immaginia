// ─────────────────────────────────────────────────────────────────────────────
// VOCE 275 — ADMIN, GESTIONE TEMPLATE AVANZATA (Modifica · Clona · Crea).
//
// Impianto: l'idioma di `test-admin-manage.mjs` (mock wholesale di
// /api/admin/**, ingresso da superuser via sessione) + l'idioma di
// `smoke-template-192.mjs` per le gambe nell'EDITOR vero (window.__ed).
//
// Cosa si prova, per decisione chiusa della voce:
//   1. MODIFICA è rimpiazzo: il pannello DICE «originale» (il messaggio del
//      confirm lo contiene), apre il template NELL'EDITOR collegato, un
//      oggetto entra e il salvataggio parte con miniatura rigenerata — e
//      riaperto l'elenco, la riga mostra la miniatura nuova.
//   2. CLONA: la chiamata va sulla rotta giusta, la lista ricaricata mostra
//      il clone col suffisso «(copia)» accanto all'originale intatto.
//   3. CLONA COL MOTIVO: l'originale con la miniatura SVG storica genera un
//      clone SENZA miniatura, e il pannello lo dice con il motivo (legge 193).
//   4. CREA: form nome+categoria → POST col body giusto → foglio bianco
//      nell'editor → salvataggio → il template entra nell'elenco.
//   5. PERMESSI: senza sessione admin le rotte VERE rifiutano 401 (qui la
//      prova esce dai mock e parla col server vero di `e2e/run.mjs`).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ── lo stato del «server» finto: la lista muta come muterebbe il database ──
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const SVG_TRAVESTITO = "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="; // la riga storica malata
const lista = [
  {
    id: "t1",
    name: "Poster Estate",
    thumbnailUrl: `data:image/png;base64,${PNG_1PX}`,
    width: 1080,
    height: 1350,
    isPro: false,
    userId: "u1",
    ownerEmail: "boss@immaginia.com",
    ownerName: "Marco",
    updatedAt: "2026-08-31T10:00:00Z",
  },
  {
    id: "t3",
    name: "Menu di Anna (di un altro utente)",
    thumbnailUrl: `data:image/png;base64,${PNG_1PX}`,
    width: 794,
    height: 1123,
    isPro: false,
    userId: "u2",
    ownerEmail: "anna@studio.it",
    ownerName: "Anna",
    updatedAt: "2026-08-29T10:00:00Z",
  },
  {
    id: "t2",
    name: "Volantino Storico (miniatura SVG)",
    thumbnailUrl: SVG_TRAVESTITO,
    width: 794,
    height: 1123,
    isPro: false,
    userId: "u1",
    ownerEmail: "boss@immaginia.com",
    ownerName: "Marco",
    updatedAt: "2026-08-30T10:00:00Z",
  },
];
const clonaCalls = [];
const creaCalls = [];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

// il confirm di «Modifica» è un dialogo nativo: se nessuno lo ascolta,
// Playwright lo OBBLINA a «annulla» e la navigazione non parte mai.
const dialoghi = [];
pg.on("dialog", async (d) => {
  dialoghi.push(d.message());
  await d.accept();
});

// ── mock wholesale delle API admin (idioma test-admin-manage) ───────────────
await pg.route("**/api/admin/**", async (route) => {
  const req = route.request();
  const url = req.url();
  const metodo = req.method();
  const json = (o, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(o) });
  if (url.includes("/api/admin/me")) return json({ role: "superuser" });
  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "boss@immaginia.com", role: "superuser", hasValidKey: false });
  if (url.includes("/api/admin/stats")) return json({ users: 3, projects: 5, feedback: 0, activity: 0 });
  if (url.includes("/api/admin/users-list"))
    return json({ ok: true, list: [{ id: "u1", email: "boss@immaginia.com", name: "Marco" }] });
  if (url.includes("/api/admin/feedback")) return json({ data: [] });
  if (url.includes("/api/admin/activity")) return json({ data: [] });
  if (url.includes("/api/admin/manage-templates") && metodo === "GET")
    return json({ ok: true, list: lista });
  if (url.includes("/clona") && metodo === "POST") {
    const id = decodeURIComponent(url.split("/manage-templates/")[1]?.split("/clona")[0] ?? "");
    clonaCalls.push(id);
    const originale = lista.find((t) => t.id === id);
    if (!originale) return json({ error: "not-found" }, 404);
    // la legge 193 in viaggio: la miniatura malata NON viaggia, e il motivo
    // torna al pannello perché lo dica
    const motivoMiniatura =
      originale.thumbnailUrl === SVG_TRAVESTITO ? "formato-non-ammesso" : null;
    const clone = {
      ...originale,
      id: `${id}-copia`,
      name: `${originale.name} (copia)`,
      thumbnailUrl: motivoMiniatura ? null : originale.thumbnailUrl,
      updatedAt: "2026-08-31T11:00:00Z",
    };
    if (id === "t3") {
      // mirror del contratto NUOVO (voce 275-bis): il clone appartiene a
      // CHI LO CLONA — l'utente in sessione, come la rotta vera legge
      // dalla sessione
      clone.userId = UTENTE_IN_SESSIONE;
      clone.ownerEmail = "boss@immaginia.com";
      cloneT3 = clone;
    }
    lista.push(clone);
    return json({ ok: true, data: { id: clone.id, name: clone.name, motivoMiniatura } }, 201);
  }
  if (url.includes("/api/admin/manage-templates") && metodo === "POST") {
    const body = JSON.parse(req.postData() || "{}");
    creaCalls.push(body);
    const formato =
      body.categoria === "poster-e-volantini"
        ? { width: 794, height: 1123 }
        : { width: 1080, height: 1080 };
    lista.push({
      id: "tpl-nuovo-275",
      name: body.name,
      thumbnailUrl: null,
      isPro: false,
      userId: "u1",
      ownerEmail: "boss@immaginia.com",
      ownerName: "Marco",
      ...formato,
      updatedAt: "2026-08-31T11:30:00Z",
    });
    return json(
      { ok: true, data: { id: "tpl-nuovo-275", name: body.name, ...formato } },
      201,
    );
  }
  return json({ ok: true });
});

// ── mock dell'editor (idioma smoke-template-192) ────────────────────────────
// Il finto server CONSERVA: il PATCH di «Modifica» aggiorna la riga della
// lista (miniatura compresa), così il ritorno al pannello mostra ciò che un
// database vero mostrerebbe dopo il salvataggio.
// ⚠️ INCARICO 06: il finto server ora rispetta il filtro del PROPRIETARIO
// come la rotta vera (eq(projects.userId, auth.token.id) → 404): l'utente in
// sessione è u1, quindi un progetto di u2 NON si apre. Senza questo, la
// suite era verde su un difetto vivo.
const UTENTE_IN_SESSIONE = "u1";
const progetti = {
  t1: {
    id: "t1",
    name: "Poster Estate",
    userId: "u1",
    width: 1080,
    height: 1350,
    isTemplate: true,
    thumbnailUrl: null,
    json: "",
    createdAt: "2026-08-31T00:00:00.000Z",
    updatedAt: "2026-08-31T00:00:00.000Z",
  },
  "tpl-nuovo-275": {
    id: "tpl-nuovo-275",
    name: "Volantino Nuovo",
    userId: "u1",
    width: 794,
    height: 1123,
    isTemplate: true,
    thumbnailUrl: null,
    json: "",
    createdAt: "2026-08-31T00:00:00.000Z",
    updatedAt: "2026-08-31T00:00:00.000Z",
  },
};
const patchRicevuti = [];
await pg.route("**/api/projects/t1**", (r) => {
  const m = r.request().method();
  if (m === "GET") {
    if (progetti.t1.userId !== UTENTE_IN_SESSIONE) {
      return r.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: "Not found" }),
      });
    }
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: progetti.t1 }),
    });
  }
  if (m === "PATCH") {
    const corpo = r.request().postDataJSON() ?? {};
    patchRicevuti.push({ id: "t1", ...corpo });
    if (corpo.thumbnailUrl) {
      progetti.t1.thumbnailUrl = corpo.thumbnailUrl;
      const riga = lista.find((t) => t.id === "t1");
      if (riga) riga.thumbnailUrl = corpo.thumbnailUrl; // la rigenerazione «del db»
    }
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "t1", updatedAt: "2026-08-31T12:00:00.000Z" } }),
    });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await pg.route("**/api/projects/tpl-nuovo-275**", (r) => {
  const m = r.request().method();
  if (m === "GET")
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: progetti["tpl-nuovo-275"] }),
    });
  if (m === "PATCH") {
    const corpo = r.request().postDataJSON() ?? {};
    patchRicevuti.push({ id: "tpl-nuovo-275", ...corpo });
    if (corpo.thumbnailUrl) {
      const riga = lista.find((t) => t.id === "tpl-nuovo-275");
      if (riga) riga.thumbnailUrl = corpo.thumbnailUrl;
    }
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "tpl-nuovo-275", updatedAt: "2026-08-31T12:30:00.000Z" } }),
    });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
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
  r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(PNG_1PX, "base64") }),
);
let cloneT3 = {
  id: "t3-copia",
  name: "Menu di Anna (copia)",
  userId: "u1", // ✅ dopo la cura il clone nasce di CHI CLONA (contratto nuovo)
  ownerEmail: "boss@immaginia.com",
  width: 794,
  height: 1123,
  isTemplate: true,
  thumbnailUrl: null,
  json: JSON.stringify({ version: "5.3.0", objects: [] }),
};
await pg.route("**/api/projects/t3**", (r) => {
  // t3 è di u2: il filtro del proprietario della rotta vera lo rifiuta.
  // ⚠️ registrato PRIMA del pattern di t3-copia: Playwright matcha in ordine
  // LIFO e questo pattern largo coprirebbe anche il clone se restasse dopo.
  return r.fulfill({
    status: 404,
    contentType: "application/json",
    body: JSON.stringify({ error: "Not found" }),
  });
});
await pg.route("**/api/projects/t3-copia**", (r) => {
  if (r.request().method() !== "GET") {
    return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  }
  // il filtro del proprietario, come la rotta vera (projects.ts:971): dopo la
  // cura il clone è di u1 → l'utente in sessione lo apre senza 404
  if (cloneT3.userId !== UTENTE_IN_SESSIONE) {
    return r.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: "Not found" }),
    });
  }
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: cloneT3 }),
  });
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "boss@immaginia.com" }, expires: "2999-01-01T00:00:00Z" }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));

const apriPannello = async () => {
  await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await apriBlocco(pg, "admin-templates", 20_000);
  await pg.waitForSelector('[data-testid="tpl-item"]', { timeout: 10_000 });
};
const nomeRiga = async (n) =>
  pg.evaluate((indice) => {
    const righe = [...document.querySelectorAll('[data-testid="tpl-item"]')];
    const riga = righe[indice];
    if (!riga) return null;
    return riga.querySelector("p")?.textContent ?? null;
  }, n);
// il registro dei PATCH vive in Node, non nella pagina: si aspetta polling
const aspettaPatch = async (id, quanto = 15_000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < quanto) {
    if (patchRicevuti.some((p) => p.id === id)) return true;
    await pg.waitForTimeout(200);
  }
  return false;
};

try {
  // ── 1. MODIFICA: il rimpiazzo dichiarato ──────────────────────────────────
  await apriPannello();
  check((await nomeRiga(0)) === "Poster Estate", "l'elenco parte con l'originale");

  await pg.locator('[data-testid="admin-template-modifica"]').first().click();
  check(
    dialoghi.length === 1 && /originale/i.test(dialoghi[0]),
    `il confirm DICE che si modifica l'originale («${dialoghi[0]?.slice(0, 60) ?? "nessun dialogo"}…»)`,
  );
  await pg.waitForURL("**/editor/t1**", { timeout: 30_000 });
  await pg.waitForFunction(() => !!window.__ed, undefined, { timeout: 60_000 });

  // un oggetto entra nel template, come farebbe l'Admin nell'editor
  await pg.evaluate(() => {
    window.__ed.addText?.("Aggiornato dalla voce 275");
  });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => window.__ed.save?.());
  check(
    await aspettaPatch("t1"),
    "il salvataggio è arrivato al server (PATCH /api/projects/t1)",
  );
  const patchT1 = patchRicevuti.find((p) => p.id === "t1");
  check(
    Boolean(patchT1?.json && String(patchT1.json).includes("Aggiornato dalla voce 275")),
    "il salvataggio nell'editor porta il json col contenuto nuovo",
  );
  check(
    typeof patchT1?.thumbnailUrl === "string" &&
      patchT1.thumbnailUrl.startsWith("data:image/"),
    "e la miniatura RIGENERATA viaggia con lui (legge 193 sul salvataggio)",
  );

  // ── 2. CLONA: riga nuova, originale intatto ──────────────────────────────
  await apriPannello();
  const srcMiniaturaT1 = await pg.evaluate(() => {
    const riga = [...document.querySelectorAll('[data-testid="tpl-item"]')].find((r) =>
      r.textContent?.includes("Poster Estate"),
    );
    return riga?.querySelector("img")?.getAttribute("src") ?? null;
  });
  check(
    Boolean(srcMiniaturaT1?.startsWith("data:image/")),
    "riaperto l'elenco, la riga del template mostra la miniatura rigenerata",
  );

  await pg.locator('[data-testid="admin-template-clona"]').first().click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="tpl-item"]').length >= 3,
    undefined,
    { timeout: 10_000 },
  );
  // ── INCARICO 06: sulla riga di un ALTRO utente il bottone non deve essere
  // premibile (la rotta dell'editor risponderebbe 404). Sul codice di oggi il
  // bottone è sempre attivo → questa asserzione deve essere ROSSA.
  const bottoneAltrui = await pg.evaluate(() => {
    const righe = [...document.querySelectorAll('[data-testid="tpl-item"]')];
    const riga = righe.find((r) => r.textContent?.includes("Menu di Anna"));
    const bottone = riga?.querySelector('[data-testid="admin-template-modifica"]');
    if (!bottone) return { presente: false, disabilitato: true };
    return {
      presente: true,
      disabilitato:
        bottone.disabled === true || bottone.getAttribute("aria-disabled") === "true",
    };
  });
  check(
    bottoneAltrui.presente === false || bottoneAltrui.disabilitato === true,
    `sul template di un altro utente «Modifica contenuto» non è premibile (${JSON.stringify(bottoneAltrui)})`,
  );
  // e sul PROPRIO template resta premibile (non-regressione della cura)
  const bottoneProprio = await pg.evaluate(() => {
    const righe = [...document.querySelectorAll('[data-testid="tpl-item"]')];
    const riga = righe.find((r) => r.textContent?.includes("Poster Estate (copia)"))
      ?? righe.find((r) => r.textContent?.includes("Poster Estate"));
    const bottone = riga?.querySelector('[data-testid="admin-template-modifica"]');
    return {
      presente: Boolean(bottone),
      disabilitato: bottone
        ? bottone.disabled === true || bottone.getAttribute("aria-disabled") === "true"
        : null,
    };
  });
  check(
    bottoneProprio.presente === true && bottoneProprio.disabilitato === false,
    `sul template PROPRIO «Modifica contenuto» resta premibile (${JSON.stringify(bottoneProprio)})`,
  );

  check(clonaCalls[0] === "t1", `la chiamata di clonazione va sulla rotta giusta (${clonaCalls[0] ?? "mai partita"})`);
  const nomeCloneRiga = await pg.evaluate(() => {
    const riga = [...document.querySelectorAll('[data-testid="tpl-item"]')].find((r) =>
      r.textContent?.includes("(copia)"),
    );
    return riga?.querySelector("p")?.textContent ?? null;
  });
  check(
    nomeCloneRiga === "Poster Estate (copia)",
    `il clone compare col suffisso «(copia)» («${nomeCloneRiga ?? "assente"}»)`,
  );
  check(
    (await nomeRiga(0)) === "Poster Estate",
    "l'originale resta al suo posto, intatto",
  );
  check(
    (await pg.locator('[data-testid="admin-template-clona-motivo"]').count()) === 0,
    "un clone con la miniatura buona non dice niente (nessun falso allarme)",
  );

  // ── 3. CLONA COL MOTIVO: la legge 193 in viaggio ─────────────────────────
  await pg
    .locator('[data-testid="tpl-item"]')
    .filter({ hasText: "Volantino Storico" })
    .locator('[data-testid="admin-template-clona"]')
    .click();
  await pg.waitForSelector('[data-testid="admin-template-clona-motivo"]', { timeout: 10_000 });
  const motivo = await pg.locator('[data-testid="admin-template-clona-motivo"]').innerText();
  check(
    motivo.includes("formato-non-ammesso"),
    `il clone della miniatura SVG nasce senza e il pannello dice il motivo («${motivo.slice(0, 70)}…»)`,
  );

  // ── 3-bis. INCARICO 06-bis: clona il template di u2 come u1 e APRI il
  // clone — l'Admin deve riuscirci SENZA 404 (decisione Marco 1/9: il clone
  // va a chi lo clona) ──
  await pg
    .locator('[data-testid="tpl-item"]')
    .filter({ hasText: "Menu di Anna" })
    .locator('[data-testid="admin-template-clona"]')
    .click();
  await pg.waitForFunction(
    () =>
      [...document.querySelectorAll('[data-testid="tpl-item"]')].some(
        (r) =>
          r.textContent?.includes("Menu di Anna") &&
          r.textContent?.includes("(copia)"),
      ),
    undefined,
    { timeout: 10_000 },
  );
  check(true, "il clone del template di u2 compare nell'elenco");
  const apriClone = await pg.evaluate(() => {
    const righe = [...document.querySelectorAll('[data-testid="tpl-item"]')];
    const riga = righe.find((r) => r.textContent?.includes("Menu di Anna") && r.textContent?.includes("(copia)"));
    const bottone = riga?.querySelector('[data-testid="admin-template-modifica"]');
    return {
      presente: Boolean(bottone),
      disabilitato: bottone
        ? bottone.disabled === true || bottone.getAttribute("aria-disabled") === "true"
        : null,
    };
  });
  await pg
    .locator('[data-testid="tpl-item"]')
    .filter({ hasText: "Menu di Anna" })
    .filter({ hasText: "(copia)" })
    .locator('[data-testid="admin-template-modifica"]')
    .click({ timeout: 5_000 })
    .catch(() => {});
  await pg.waitForURL("**/editor/t3-copia**", { timeout: 15_000 }).catch(() => {});
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 15_000 }).catch(() => {});
  const aperto = await pg.evaluate(() => Boolean(window.__ed));
  check(
    aperto === true,
    `u1 apre il clone del template di u2 nell'editor SENZA 404 (montato: ${aperto}; bottone disabilitato: ${apriClone.disabilitato})`,
  );
  check(
    apriClone.presente === true && apriClone.disabilitato === false,
    `il bottone «Modifica» sul clone è premibile (presente: ${apriClone.presente}, disabilitato: ${apriClone.disabilitato})`,
  );

  // si torna al pannello: la gamba CREA parte da /admin
  await apriPannello();

  // ── 4. CREA: da foglio bianco a template catalogato ──────────────────────
  await pg.locator('[data-testid="admin-template-crea"]').click();
  await pg.locator('[data-testid="admin-template-crea-nome"]').fill("Volantino Nuovo");
  await pg
    .locator('[data-testid="admin-template-crea-categoria"]')
    .selectOption("poster-e-volantini");
  await pg.locator('[data-testid="admin-template-crea-conferma"]').click();
  await pg.waitForURL("**/editor/tpl-nuovo-275**", { timeout: 30_000 });
  await pg.waitForFunction(() => !!window.__ed, undefined, { timeout: 60_000 });
  check(
    creaCalls[0]?.name === "Volantino Nuovo" &&
      creaCalls[0]?.categoria === "poster-e-volantini",
    `il POST di creazione porta nome e categoria (${JSON.stringify(creaCalls[0])})`,
  );
  await pg.evaluate(() => {
    window.__ed.addText?.("Primo lavoro sul foglio bianco");
  });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => window.__ed.save?.());
  check(
    await aspettaPatch("tpl-nuovo-275"),
    "il primo salvataggio del foglio bianco è arrivato al server",
  );
  const patchNuovo = patchRicevuti.find((p) => p.id === "tpl-nuovo-275");
  check(
    Boolean(patchNuovo?.json && String(patchNuovo.json).includes("foglio bianco")),
    "il primo salvataggio del foglio bianco porta il contenuto",
  );

  // e il template entra nel catalogo: riga nuova con la miniatura rigenerata
  await apriPannello();
  const righe = await pg.evaluate(() => document.querySelectorAll('[data-testid="tpl-item"]').length);
  check(righe >= 4, `il template creato è entrato nell'elenco (${righe} righe)`);

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
  console.log(fallite.length ? "\n❌ TEMPLATE AVANZATA FALLITO" : "\n✅ TEMPLATE AVANZATA OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  console.log("STACK:", e && e.stack ? String(e.stack).split("\n").slice(0, 6).join(" | ") : "niente stack");
  fallite.push("errore");
}

// ── 5. PERMESSI: le rotte VERE rifiutano chi non è admin ────────────────────
// Fuori dai mock, contro il server vero di e2e/run.mjs: senza sessione e
// senza chiave, clona e crea devono rispondere 401 PRIMA di toccare il db.
try {
  const ctx2 = await browser.newContext();
  const r1 = await ctx2.request.post(`${BASE_URL}/api/admin/manage-templates/t1/clona`);
  check(r1.status() === 401, `clona senza permessi → 401 (trovato ${r1.status()})`);
  const r2 = await ctx2.request.post(`${BASE_URL}/api/admin/manage-templates`, {
    data: { name: "Furtivo", categoria: "post-instagram" },
  });
  check(r2.status() === 401, `crea senza permessi → 401 (trovato ${r2.status()})`);
  await ctx2.close();
} catch (e) {
  console.log("ERRORE permessi:", String(e).slice(0, 200));
  fallite.push("permessi");
}

await browser.close();
process.exit(fallite.length ? 1 : 0);
