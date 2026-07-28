// Quest V2 (blocco 5, 24/7): challenge settimanali nella Dashboard, attestati
// verificabili e pagina pubblica di verifica. API mockate.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const questPayload = {
  ok: true,
  version: "quest-v2.0",
  metrics: {},
  quest: {
    xp: 640,
    level: { name: "quest.level.artisan", xp: 500 },
    nextLevel: { name: "quest.level.author", xp: 900 },
    paths: [
      { path: "create", achieved: 9, total: 9, xp: 300 },
      { path: "explore", achieved: 4, total: 10, xp: 140 },
      { path: "contribute", achieved: 3, total: 10, xp: 120 },
      { path: "work", achieved: 2, total: 8, xp: 80 },
    ],
    next: { id: "quest.opens.100", progress: 42, target: 100, ratio: 0.42 },
    achievements: [
      { id: "quest.projects.1", path: "create", achieved: true, progress: 12, target: 1 },
      { id: "quest.opens.100", path: "explore", achieved: false, progress: 42, target: 100 },
    ],
  },
  weekly: {
    weekKey: "2026-W30",
    xpAvailable: 115,
    xpEarned: 50,
    completed: 1,
    challenges: [
      {
        id: "weekly.published.1",
        titleKey: "quest.challenge.published",
        metric: "published",
        target: 1,
        xp: 50,
        progress: 1,
        achieved: true,
        ratio: 1,
      },
      {
        id: "weekly.comments.3",
        titleKey: "quest.challenge.comments",
        metric: "commentsGiven",
        target: 3,
        xp: 30,
        progress: 1,
        achieved: false,
        ratio: 0.33,
      },
      {
        id: "weekly.likes.10",
        titleKey: "quest.challenge.likes",
        metric: "likesGiven",
        target: 10,
        xp: 25,
        progress: 4,
        achieved: false,
        ratio: 0.4,
      },
    ],
  },
  certificates: [
    { kind: "level", subject: "quest.level.artisan", token: "TOKEN-LIVELLO" },
    { kind: "path", subject: "create", token: "TOKEN-PERCORSO" },
  ],
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await context.addInitScript(() => localStorage.setItem("immaginia.lang", "it"));

try {
  // ── 1. Pannello Quest nella pagina di anteprima Dashboard ──
  const page = await context.newPage();
  await page.route("**/api/quest", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(questPayload),
    }),
  );
  await page.route("**/api/projects**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], nextPage: null }),
    }),
  );
  await page.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });

  // Cockpit (27/7): Quest è compressa per scelta — «la gamification deve
  // sostenere l'esperienza, non dominare la pagina». Le sfide ci sono ancora
  // tutte, dietro «Vedi missioni». Questo clic in più è il flusso nuovo, non un
  // test aggiustato per far passare il codice.
  await page.waitForSelector('[data-testid="quest-toggle"]', { timeout: 20_000 });
  await page.click('[data-testid="quest-toggle"]');
  await page.waitForSelector('[data-testid="quest-challenges"]', { timeout: 20_000 });
  pass("le sfide della settimana compaiono nella Dashboard");

  const challenges = await page.textContent('[data-testid="quest-challenges"]');
  check(
    challenges.includes("Sfide della settimana"),
    "il titolo è tradotto, non una chiave i18n grezza",
  );
  check(challenges.includes("2026-W30"), "mostra di quale settimana si tratta");
  check(
    challenges.includes("Pubblica un disegno nella galleria"),
    "ogni sfida ha un testo leggibile",
  );
  check(
    !challenges.includes("quest.challenge."),
    "nessuna chiave i18n rimasta scoperta",
  );
  check(
    challenges.includes("1 di 3"),
    "dice quante sfide sono già completate",
  );

  const done = await page.textContent('[data-testid="quest-challenge-weekly.published.1"]');
  check(done.trim().startsWith("✓"), "la sfida completata è marcata");

  const bars = await page.$$eval(
    '[data-testid="quest-challenges"] li div[style*="width"]',
    (nodes) => nodes.map((node) => node.getAttribute("style")),
  );
  check(
    bars.some((style) => style.includes("100%")) &&
      bars.some((style) => /width: (3[0-9]|4[0-9])%/.test(style)),
    "le barre di avanzamento riflettono il progresso vero",
  );

  // ── 2. Attestati verificabili ──
  await page.waitForSelector('[data-testid="quest-certificates"]', { timeout: 10_000 });
  const certificates = await page.textContent('[data-testid="quest-certificates"]');
  check(
    certificates.includes("Attestati verificabili"),
    "la sezione attestati è tradotta",
  );
  const href = await page.getAttribute(
    '[data-testid="quest-certificate-level"]',
    "href",
  );
  check(
    href === "/attestato/TOKEN-LIVELLO",
    "l'attestato punta alla pagina pubblica di verifica",
  );
  await page.close();

  // ── 3. Pagina pubblica: un token falso NON deve sembrare valido ──
  const publicPage = await context.newPage();
  await publicPage.goto(`${BASE_URL}/attestato/TOKEN-INVENTATO`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const valid = await publicPage
    .locator('[data-testid="quest-certificate"]')
    .getAttribute("data-valid");
  check(valid === "false", "un token inventato risulta NON valido");
  const text = await publicPage.textContent("main");
  check(
    text.includes("non è verificabile") || text.includes("non corrisponde"),
    "lo dice con parole chiare, senza errori tecnici",
  );
  check(
    !text.includes("@"),
    "una verifica fallita non inventa un titolare",
  );

  const status = await publicPage.evaluate(() => document.title);
  check(
    status.toLowerCase().includes("non valido"),
    "anche il titolo della pagina dichiara l'esito",
  );
  await publicPage.close();
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
