// ─────────────────────────────────────────────────────────────────────────────
// IL PREMIO CHE SI VEDE E SI USA (voce 35, tranche 1 — incarico 230).
//
// Tre storie sul pannello Modelli, con la STESSA finta del progetto di
// `editor-reale.mjs` e l'abbonamento sempre SCADUTO ({ active: false }): la
// sola cosa che cambia fra un caso e l'altro è l'XP che `/api/quest` restituisce.
//
//   a) xp 300 → le 3 card del pacchetto portano «Premio del tuo livello», il
//      clic carica il modello SENZA invito Pro e gli oggetti nascono LIBERI
//      (`lockMovementX !== true`: il premio non è finto);
//   b) xp 120 → «Si sblocca al livello Creatore», il clic apre l'invito Pro e
//      il foglio resta vuoto;
//   c) 401  → nessuna pill sbloccata: senza rete il premio non si finge.
//
// Più le otto schermate di consegna: pannello Modelli e scheda Quest,
// 1440 e 390, giorno e notte (la scheda Quest vuole una sessione vera:
// login con le credenziali del banco, utente seminato se manca).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import bcrypt from "bcryptjs";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

const BANCO = "http://127.0.0.1:4499/sql";
const sql = async (query, params = []) => {
  const r = await fetch(BANCO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, params }),
  });
  if (!r.ok) return null;
  return r.json().catch(() => null);
};

const CARTE = [
  "builtin-mega-sale",
  "builtin-summer-fest",
  "builtin-coffee-menu",
];
const SBLOCCATO = "Premio del tuo livello: è tuo";
const PROSSIMO = "Si sblocca al livello Creatore";

// Il payload è quello che la rotta consegna davvero (idioma test-quest-v2):
// la scheda Quest legge level/nextLevel per la barra, il sidebar legge xp.
const payloadQuest = (xp) => {
  const livello =
    xp >= 250
      ? { name: "quest.level.creator", xp: 250 }
      : { name: "quest.level.explorer", xp: 100 };
  const prossimo =
    xp >= 250
      ? { name: "quest.level.artisan", xp: 500 }
      : { name: "quest.level.creator", xp: 250 };
  return {
    ok: true,
    version: "quest-v2.0",
    metrics: {},
    quest: {
      xp,
      level: livello,
      nextLevel: prossimo,
      paths: [
        { path: "create", achieved: 3, total: 9, xp: 90 },
        { path: "explore", achieved: 1, total: 10, xp: 20 },
        { path: "contribute", achieved: 0, total: 10, xp: 0 },
        { path: "work", achieved: 0, total: 8, xp: 0 },
      ],
      next: null,
      achievements: [],
    },
    weekly: {
      weekKey: "2026-W37",
      xpAvailable: 115,
      xpEarned: 0,
      completed: 0,
      challenges: [],
    },
    certificates: [],
    announced: [],
    traguardi: [],
  };
};

// xpCorrente: il numero che la finta consegna, o `null` per il 401.
let xpCorrente = 300;

const finteDelBanco = (pg) => {
  // ⚠️ l'abbonamento è sempre SCADUTO: chi è Pro non distingue il premio,
  // e questa prova guarda solo la via del livello.
  pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: false } }),
    }),
  );
  pg.route("**/api/quest**", (r) => {
    if (xpCorrente === null) {
      return r.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Unauthorized" }),
      });
    }
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payloadQuest(xpCorrente)),
    });
  });
};

// Il login in NODE (non nel browser): Chromium potenzia a https il redirect
// del callback e sulla 3100 https non c'è (ERR_SSL_PROTOCOL_ERROR). Il token
// di sessione arriva dagli header Set-Cookie e viene iniettato nel contesto.
const tokenDiSessione = async () => {
  const barattolo = {};
  const csrfR = await fetch(`${BASE_URL}/api/auth/csrf`);
  for (const c of csrfR.headers.getSetCookie()) {
    const [kv] = c.split(";");
    const i = kv.indexOf("=");
    barattolo[kv.slice(0, i)] = kv.slice(i + 1);
  }
  const { csrfToken } = await csrfR.json();
  const cookieStr = Object.entries(barattolo)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  const accesso = await fetch(`${BASE_URL}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      cookie: cookieStr,
    },
    body: new URLSearchParams({
      csrfToken,
      email: "utente-272@banco.locale",
      password: "prova-272!",
    }),
  });
  for (const c of accesso.headers.getSetCookie()) {
    const [kv] = c.split(";");
    if (kv.startsWith("authjs.session-token=")) return kv.split("=").slice(1).join("=");
  }
  throw new Error("session-token non arrivato dal banco");
};

const contesto = async (b, { larghezza, tema, token }) => {
  const ctx = await b.newContext({
    viewport: { width: larghezza, height: larghezza === 390 ? 844 : 900 },
    colorScheme: tema === "notte" ? "dark" : "light",
  });
  await ctx.addInitScript(([tema]) => {
    try {
      localStorage.setItem("immaginia.tema", tema);
      localStorage.setItem("immaginia.lang", "it");
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  }, [tema]);
  await ctx.addCookies([
    { name: "immaginia.tema", value: tema, url: BASE_URL },
  ]);
  await ctx.addCookies([
    { name: "immaginia.tema", value: tema, url: BASE_URL },
    { name: "authjs.session-token", value: token, url: BASE_URL },
  ]);
  return { ctx, pg: await ctx.newPage() };
};

const apriPannelloModelli = async (pg) => {
  await apriEditorReale(pg);
  await pg.click('[data-testid="sidebar-templates"]');
  await pg.waitForSelector(
    '[data-template-id="builtin-mega-sale"]',
    { timeout: 30_000 },
  );
};

const pillDi = (pg, id) =>
  pg.locator(`[data-template-id="${id}"] [data-testid="template-premio"]`);

const b = await chromium.launch({ args: ["--no-sandbox"] });
const token = await tokenDiSessione();

try {
  // ── semina l'utente del banco, se manca (idempotente, come prova-272) ────
  await sql(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "handle" text`);
  const impronta = await bcrypt.hash("prova-272!", 10);
  await sql(
    `INSERT INTO "user" ("id","name","email","password","handle")
     VALUES ($1,'Utente Prova','utente-272@banco.locale',$2,'utente272')
     ON CONFLICT ("id") DO NOTHING`,
    ["utente-272", impronta],
  );

  // ── CASO A: xp 300 — il premio si vede e si USA ──────────────────────────
  xpCorrente = 300;
  const a = await contesto(b, { larghezza: 1440, tema: "giorno", token });
  finteDelBanco(a.pg);
  await apriPannelloModelli(a.pg);
  for (const id of CARTE) {
    const testo = await pillDi(a.pg, id).textContent();
    check(testo === SBLOCCATO, `xp 300 · pill di ${id}: «${testo}»`);
  }
  const paywallPrima = await a.pg
    .locator('[data-testid="paywall-periodo"]')
    .isVisible()
    .catch(() => false);
  check(!paywallPrima, "xp 300 · nessun invito Pro a pannello aperto");
  await a.pg.click('[data-template-id="builtin-mega-sale"]');
  await a.pg.waitForSelector('[data-testid="tpl-dialog"]', { timeout: 10_000 });
  await a.pg.click('[data-testid="tpl-replace"]');
  // ⚠️ la tela fresca porta già la clip di ritaglio (nome "clip"): il
  // modello è entrato quando c'è QUALCOSA di diverso dalla clip.
  await a.pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.name !== "clip"),
    undefined,
    { timeout: 20_000 },
  );
  const liberi = await a.pg.evaluate(() =>
    window.__ed.canvas
      .getObjects()
      .every((o) => o.lockMovementX !== true),
  );
  check(
    liberi,
    `xp 300 · il modello entra e gli oggetti sono LIBERI (${await a.pg.evaluate(() => window.__ed.canvas.getObjects().length)} oggetti)`,
  );
  await a.pg.screenshot({
    path: "/home/immaginia/prove/230/pannello-modelli-1440-giorno.png",
  });
  await a.ctx.close();

  // ── CASO B: xp 120 — il lucchetto apre l'invito, il foglio resta vuoto ───
  xpCorrente = 120;
  const bb = await contesto(b, { larghezza: 1440, tema: "giorno", token });
  finteDelBanco(bb.pg);
  await apriPannelloModelli(bb.pg);
  const testoB = await pillDi(bb.pg, "builtin-mega-sale").textContent();
  check(testoB === PROSSIMO, `xp 120 · pill: «${testoB}»`);
  await bb.pg.click('[data-template-id="builtin-mega-sale"]');
  await bb.pg
    .waitForSelector('[data-testid="paywall-periodo"]', { timeout: 10_000 })
    .then(() => check(true, "xp 120 · il clic apre l'invito Pro"))
    .catch(() => check(false, "xp 120 · il clic NON apre l'invito Pro"));
  const oggettiB = await bb.pg.evaluate(
    () =>
      window.__ed.canvas.getObjects().filter((o) => o.name !== "clip").length,
  );
  check(
    oggettiB === 0,
    `xp 120 · il foglio resta vuoto (${oggettiB} oggetti oltre la clip)`,
  );
  await bb.ctx.close();

  // ── CASO C: 401 — senza rete il premio non si finge ──────────────────────
  xpCorrente = null;
  const cc = await contesto(b, { larghezza: 1440, tema: "giorno", token });
  finteDelBanco(cc.pg);
  await apriPannelloModelli(cc.pg);
  let sbloccate = 0;
  for (const id of CARTE) {
    const testo = await pillDi(cc.pg, id)
      .textContent()
      .catch(() => "");
    if (testo === SBLOCCATO) sbloccate += 1;
  }
  check(
    sbloccate === 0,
    `401 · nessuna pill sbloccata (${sbloccate} su 3)`,
  );
  await cc.ctx.close();

  // ── LE OTTO SCHERMATE: pannello Modelli e scheda Quest, 1440 e 390 ───────
  xpCorrente = 300;
  for (const larghezza of [1440, 390]) {
    for (const tema of ["giorno", "notte"]) {
      const s = await contesto(b, { larghezza, tema, token });
      finteDelBanco(s.pg);
      await apriPannelloModelli(s.pg);
      await s.pg.screenshot({
        path: `/home/immaginia/prove/230/pannello-modelli-${larghezza}-${tema}.png`,
      });
      await s.ctx.close();

      const q = await contesto(b, { larghezza, tema, token });
      finteDelBanco(q.pg);
      await q.pg.goto(`${BASE_URL}/dashboard`, {
        waitUntil: "domcontentloaded",
        timeout: 60_000,
      });
      await q.pg
        .waitForSelector('[data-testid="quest-premio"]', { timeout: 30_000 })
        .then(() => check(true, `scheda Quest ${larghezza} ${tema}: riga premio presente`))
        .catch(() => check(false, `scheda Quest ${larghezza} ${tema}: riga premio ASSENTE`));
      const riga = await q.pg
        .locator('[data-testid="quest-premio"]')
        .first()
        .textContent()
        .catch(() => "");
      check(
        riga === "Hai sbloccato 3 modelli Pro",
        `scheda Quest ${larghezza} ${tema}: «${riga}»`,
      );
      // la scheda sta sotto la piega: lo scatto è dell'ELEMENTO, e la mostra
      // intera (livello, barra e la riga del premio sotto).
      const pannelloQuest = q.pg.locator('[data-testid="quest-compact"]');
      await pannelloQuest.scrollIntoViewIfNeeded();
      await pannelloQuest.screenshot({
        path: `/home/immaginia/prove/230/scheda-quest-${larghezza}-${tema}.png`,
      });
      await q.ctx.close();
    }
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
