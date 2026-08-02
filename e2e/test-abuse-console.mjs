// Console antifrode /admin (blocco 3, 24/7): coda dei segnali, spiegazioni,
// decisione umana e diagnostica del limitatore. Le API sono mockate: il test
// verifica il comportamento del pannello, non il database.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const ADMIN_KEY = "imm-setup-2026";

const queueWith = (entries, counts) => ({
  available: true,
  generatedAt: new Date().toISOString(),
  entries,
  counts,
  rateLimit: {
    store: "memoria",
    distributed: false,
    note: "Conteggio per istanza: blocca raffiche e brute force, non una botnet distribuita.",
  },
});

const suspect = {
  userId: "u-farm",
  name: "Fattoria Like",
  email: "farm@test.it",
  handle: "fattoria",
  accountAgeHours: 3,
  verdict: {
    level: "suspect",
    score: 4.21,
    reasons: [
      "Il 92% dei like arriva da un solo account",
      "70 azioni al minuto sostenute",
      "Account creato da meno di 24 ore",
    ],
  },
  falsePositives: 0,
  lastReview: null,
};

const watched = {
  userId: "u-teacher",
  name: "Insegnante",
  email: "prof@test.it",
  handle: "prof",
  accountAgeHours: 5000,
  verdict: {
    level: "watch",
    score: 0.9,
    reasons: ["Il 64% dei like arriva da un solo account"],
  },
  falsePositives: 2,
  lastReview: { outcome: "false-positive", note: null, at: new Date().toISOString() },
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });

let reviewBody = null;
let queueRequests = 0;
let moderazioneBody = null;
let statiModerazione = {};
const migrateCalls = [];
let queueState = queueWith([suspect, watched], {
  suspect: 1,
  watch: 1,
  reviewed: 1,
});

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const key = route.request().headers()["x-admin-key"] ?? url.searchParams.get("key");
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/me")) return json({ role: null });
  if (key !== ADMIN_KEY) return json({ error: "Unauthorized" }, 401);

  const p = url.pathname;
  if (p.endsWith("/abuse/review")) {
    reviewBody = JSON.parse(route.request().postData() || "{}");
    // dopo l'assoluzione la coda torna senza quel caso
    queueState = queueWith([suspect], { suspect: 1, watch: 0, reviewed: 0 });
    return json({ ok: true, outcome: reviewBody.outcome });
  }
  // ── MODERAZIONE VERA (31/7, voce 2) ──
  if (p.endsWith("/abuse/moderazione")) {
    moderazioneBody = JSON.parse(route.request().postData() || "{}");
    const bloccato = moderazioneBody.azione !== "riabilita";
    statiModerazione = bloccato
      ? {
          [moderazioneBody.userId]: {
            bloccato: true,
            azione: moderazioneBody.azione,
            motivo: moderazioneBody.motivo ?? null,
            fino:
              moderazioneBody.azione === "sospendi"
                ? new Date(Date.now() + 7 * 86_400_000).toISOString()
                : null,
            attoreId: "marco",
            daQuando: new Date().toISOString(),
          },
        }
      : {};
    queueState = { ...queueState, moderazione: statiModerazione };
    return json({ ok: true, stato: statiModerazione[moderazioneBody.userId] ?? null });
  }
  if (p.endsWith("/abuse")) {
    queueRequests += 1;
    return json({ ...queueState, moderazione: statiModerazione });
  }
  if (p.endsWith("/migrate")) {
    migrateCalls.push(route.request().headers()["x-admin-key"] ?? null);
    return json({
      ok: true,
      tables: ["feedback", "abuse_review", "public_design.canvasSignals", "quest_notice"],
    });
  }
  if (p.endsWith("/stats")) return json({ ok: true, users: 2, projects: 4, feedback: 0, activity: 0 });
  if (p.endsWith("/whoami")) return json({ ok: true, loggedIn: true, email: "marco@test.it", role: "superuser", hasValidKey: true });
  return json({ ok: true, data: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.fill('input[type="password"]', ADMIN_KEY);
  await page.keyboard.press("Enter");

  // La console è un blocco richiudibile dal 2/8: `waitForSelector` la troverebbe
  // comunque (chiusa, il titolo si vede) e poi ogni click morirebbe in timeout.
  await apriBlocco(page, "admin-abuse-console", 15_000);
  pass("la console antifrode compare nel pannello");

  await page.waitForSelector('[data-testid="abuse-entry-u-farm"]', { timeout: 10_000 });
  const queueText = await page.textContent('[data-testid="abuse-queue"]');
  check(queueText.includes("Fattoria Like"), "mostra l'account sospetto");
  check(
    queueText.includes("Il 92% dei like arriva da un solo account"),
    "spiega il motivo con parole leggibili, non con un codice",
  );
  check(queueText.includes("4.21"), "mostra il punteggio calcolato");
  check(
    queueText.includes("2 assoluzioni precedenti"),
    "ricorda quante volte un umano ha già assolto quell'account",
  );

  const order = await page.$$eval('[data-testid="abuse-queue"] > li', (items) =>
    items.map((item) => item.getAttribute("data-testid")),
  );
  check(
    order[0] === "abuse-entry-u-farm",
    "il caso più grave sta in cima alla coda",
  );

  const rateLimit = await page.textContent('[data-testid="abuse-rate-limit"]');
  check(
    rateLimit.includes("memoria") && rateLimit.includes("per istanza"),
    "dichiara che il limitatore NON è ancora distribuito, senza millantare",
  );

  // decisione umana: falso positivo
  await page.click('[data-testid="abuse-dismiss-u-teacher"]');
  await page.waitForSelector('[data-testid="abuse-message"]', { timeout: 10_000 });
  check(
    reviewBody?.userId === "u-teacher" && reviewBody?.outcome === "false-positive",
    "il pulsante invia la decisione giusta all'API",
  );
  const message = await page.textContent('[data-testid="abuse-message"]');
  check(
    message.includes("soglia"),
    "spiega che assolvere alza la soglia per quell'account",
  );
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="abuse-entry-u-teacher"]'),
    { timeout: 10_000 },
  );
  pass("dopo la decisione la coda si ricarica e il caso esce");

  // ── MODERAZIONE VERA (31/7, voce 2) ─────────────────────────────────────
  // La console prima faceva vedere e basta, e lo diceva. Qui si verifica che
  // adesso AGISCA — e soprattutto che chi è già limitato non si veda offrire
  // «Limita» un'altra volta: un pulsante che non fa niente è peggio che non
  // averlo, perché uno lo preme e conclude che il sistema è rotto.
  page.on("dialog", (d) => void d.accept("like comprati"));
  check(
    (await page.locator('[data-testid="abuse-limita-u-farm"]').count()) === 1,
    "l'account non moderato ha il pulsante «Limita»",
  );
  check(
    (await page.locator('[data-testid="abuse-sospendi-u-farm"]').count()) === 1,
    "e quello «Sospendi 7 giorni»",
  );
  await page.click('[data-testid="abuse-limita-u-farm"]');
  await page.waitForSelector('[data-testid="abuse-stato-u-farm"]', { timeout: 10_000 });
  check(
    moderazioneBody?.userId === "u-farm" && moderazioneBody?.azione === "limita",
    "il pulsante manda l'azione giusta all'API",
  );
  check(
    moderazioneBody?.motivo === "like comprati",
    "il motivo scritto nella finestra arriva al server, e resta scritto",
  );
  const statoText = await page.textContent('[data-testid="abuse-stato-u-farm"]');
  check(statoText.includes("Limitato"), "la riga dice che l'account è limitato");
  check(
    statoText.includes("like comprati"),
    "e mostra il perché, invece di un pallino rosso senza spiegazione",
  );
  check(
    (await page.locator('[data-testid="abuse-limita-u-farm"]').count()) === 0,
    "⚠️ a chi è già limitato NON si ripropone «Limita»",
  );
  check(
    (await page.locator('[data-testid="abuse-riabilita-u-farm"]').count()) === 1,
    "al suo posto c'è «Riabilita»: ogni azione è reversibile",
  );
  await page.click('[data-testid="abuse-riabilita-u-farm"]');
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="abuse-stato-u-farm"]'),
    { timeout: 10_000 },
  );
  check(
    moderazioneBody?.azione === "riabilita",
    "riabilitare è un'azione registrata come le altre, non una cancellazione",
  );
  check(
    (await page.locator('[data-testid="abuse-limita-u-farm"]').count()) === 1,
    "e i pulsanti tornano quelli di un account libero",
  );

  const requestsBefore = queueRequests;
  await page.click('[data-testid="abuse-refresh"]');
  await page.waitForFunction(
    (before) => before !== undefined,
    requestsBefore,
    { timeout: 5_000 },
  );
  await page.waitForTimeout(500);
  check(queueRequests > requestsBefore, "il pulsante Aggiorna ricarica la coda");

  // coda vuota: messaggio rassicurante, non una tabella vuota
  queueState = queueWith([], { suspect: 0, watch: 0, reviewed: 0 });
  await page.click('[data-testid="abuse-refresh"]');
  await page.waitForSelector('[data-testid="abuse-empty"]', { timeout: 10_000 });
  pass("con zero segnali mostra un messaggio chiaro invece del vuoto");
  // ── Migrazione database: la chiave viaggia SOLO nell'header ──
  await apriBlocco(page, "admin-migrate", 10_000);
  await page.click('[data-testid="migrate-run"]');
  await page.waitForSelector('[data-testid="migrate-result"]', { timeout: 10_000 });
  check(
    migrateCalls.length === 1 && migrateCalls[0] === ADMIN_KEY,
    "il pulsante manda la chiave nell'intestazione x-admin-key",
  );
  const migrateText = await page.textContent('[data-testid="migrate-result"]');
  check(
    migrateText.includes("Migrazione eseguita"),
    "mostra l'esito in chiaro invece del JSON grezzo",
  );
  for (const table of ["abuse_review", "public_design.canvasSignals", "quest_notice"]) {
    check(
      (await page.locator(`[data-testid="migrate-table-${table}"]`).count()) === 1,
      `elenca la tabella ${table} così si verifica a colpo d'occhio`,
    );
  }
  // ── Chi entra dalla SESSIONE come superuser NON deve cercare nessuna
  // chiave: su Vercel `ADMIN_SETUP_KEY` è «Sensitive» e non si può rileggere,
  // quindi pretenderla lasciava il proprietario davanti a un muro (26/7). ──
  const sessionPage = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
  const sessionMigrateCalls = [];
  await sessionPage.route("**/api/admin/**", async (route) => {
    const url = new URL(route.request().url());
    const header = route.request().headers()["x-admin-key"] ?? null;
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/me")) return json({ role: "superuser" });
    if (url.pathname.endsWith("/migrate")) {
      sessionMigrateCalls.push(header);
      // il server accetta la sessione superuser: nessuna chiave richiesta
      return json({ ok: true, tables: ["abuse_review", "quest_notice"] });
    }
    if (url.pathname.endsWith("/abuse")) return json(queueWith([], { suspect: 0, watch: 0, reviewed: 0 }));
    if (url.pathname.endsWith("/stats")) return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
    return json({ ok: true, data: [] });
  });
  await sessionPage.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(sessionPage, "admin-migrate");
  await sessionPage.click('[data-testid="migrate-run"]');
  await sessionPage.waitForSelector('[data-testid="migrate-table-abuse_review"]', { timeout: 10_000 });
  check(
    sessionMigrateCalls.length === 1,
    "da superuser il pulsante chiama l'API subito, senza chiedere niente",
  );
  check(
    sessionMigrateCalls[0] === null,
    "e la chiama SENZA chiave: la sessione basta",
  );
  check(
    (await sessionPage.locator('[data-testid="migrate-key-input"]').count()) === 0,
    "il campo della chiave non compare a chi non ne ha bisogno",
  );
  await sessionPage.close();

  // ── Database appena creato: nessun superuser esiste ancora, quindi il
  // server risponde 401. Solo lì il campo della chiave ha senso. ──
  const bootPage = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
  const bootCalls = [];
  await bootPage.route("**/api/admin/**", async (route) => {
    const url = new URL(route.request().url());
    const header = route.request().headers()["x-admin-key"] ?? null;
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/me")) return json({ role: "superuser" });
    if (url.pathname.endsWith("/migrate")) {
      bootCalls.push(header);
      if (header !== ADMIN_KEY) return json({ error: "Unauthorized" }, 401);
      return json({ ok: true, tables: ["abuse_review", "quest_notice"] });
    }
    if (url.pathname.endsWith("/abuse")) return json(queueWith([], { suspect: 0, watch: 0, reviewed: 0 }));
    if (url.pathname.endsWith("/stats")) return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
    return json({ ok: true, data: [] });
  });
  await bootPage.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(bootPage, "admin-migrate");
  await bootPage.click('[data-testid="migrate-run"]');
  await bootPage.waitForSelector('[data-testid="migrate-key-input"]', { timeout: 10_000 });
  const bootText = await bootPage.textContent('[data-testid="migrate-result"]');
  check(
    bootText.includes("superuser") && bootText.includes("chiave"),
    "quando serve davvero la chiave, spiega perché e non dice solo «non autorizzato»",
  );
  await bootPage.fill('[data-testid="migrate-key-input"]', ADMIN_KEY);
  await bootPage.click('[data-testid="migrate-with-key"]');
  await bootPage.waitForSelector('[data-testid="migrate-table-abuse_review"]', { timeout: 10_000 });
  check(
    bootCalls.at(-1) === ADMIN_KEY,
    "la chiave digitata nel riquadro arriva nell'intestazione",
  );
  const saved = await bootPage.evaluate(() =>
    localStorage.getItem("immaginia.adminKey"),
  );
  check(saved === ADMIN_KEY, "la chiave che funziona viene ricordata");
  await bootPage.close();
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
