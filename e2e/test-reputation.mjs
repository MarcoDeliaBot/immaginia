// Reputazione e opportunità (25/7): punteggio spiegato, portfolio, critiche
// ricevute, disponibilità e richieste. Le regole di calcolo hanno i test
// unitari (tests/portfolio-reputation.test.ts): qui conta che la pagina mostri
// la spiegazione e non inventi giudizi quando i dati mancano.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

let saved = null;
let createdBrief = null;
let helpfulCalled = 0;

const REPUTATION = {
  ok: true,
  score: 52,
  level: "riconosciuto",
  levelLabel: "Riconosciuto",
  enoughData: true,
  evidence: 0.8,
  note: "Riconosciuto · 52/100, calcolato su fatti verificati.",
  breakdown: [
    { label: "Critiche utili ad altri", points: 12, why: "4 dichiarate utili su 6 scritte (massimo 30)." },
    { label: "Progetti approvati in revisione", points: 25, why: "5 progetti approvati da un revisore (massimo 25)." },
    { label: "Segnalazioni confermate", points: -20, why: "1 segnalazioni confermate dalla moderazione." },
  ],
};

const CRITIQUE = {
  id: "c1",
  designId: "d1",
  authorName: "Giulia",
  authorHandle: "giulia",
  axes: { composizione: 4, leggibilita: 2, colore: 5, coerenza: 4, originalita: 3 },
  strength: "La gerarchia funziona: si capisce subito la promessa.",
  suggestion: "Alzerei il contrasto del testo in basso, sul telefono si perde.",
  helpful: false,
  createdAt: "2026-07-24",
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1200 } });
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza che ci sia
// alcun difetto. È il motivo per cui anche test-mobile-recovery lo fa.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await context.newPage();

await page.route("**/api/**", async (route) => {
  const url = new URL(route.request().url());
  const method = route.request().method();
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/api/portfolio/reputation")) return json(REPUTATION);
  if (url.pathname.endsWith("/api/social/my-published")) {
    return json({ data: [{ id: "d1", title: "Locandina concerto", thumbnailUrl: null }] });
  }
  if (url.pathname.endsWith("/api/portfolio/availability")) {
    if (method === "POST") {
      saved = JSON.parse(route.request().postData() || "{}");
      return json({ ok: true, profile: saved });
    }
    return json({
      ok: true,
      profile: { availability: "su_richiesta", skills: ["locandine"], headline: "" },
      options: [
        { value: "disponibile", label: "Disponibile" },
        { value: "su_richiesta", label: "Su richiesta" },
        { value: "non_disponibile", label: "Non disponibile" },
      ],
      skills: ["loghi", "locandine", "social", "video"],
    });
  }
  if (url.pathname.endsWith("/api/portfolio/briefs")) {
    if (method === "POST") {
      createdBrief = JSON.parse(route.request().postData() || "{}");
      return json({
        ok: true,
        briefs: [
          {
            id: "b2",
            title: createdBrief.title,
            description: createdBrief.description,
            skills: createdBrief.skills,
            deadlineDays: createdBrief.deadlineDays,
            fitsYou: true,
            reasons: ["Competenze in comune: locandine."],
          },
        ],
      });
    }
    return json({
      ok: true,
      briefs: [
        {
          id: "b1",
          title: "Locandina per un concerto",
          description: "Serve una locandina A3.",
          skills: ["locandine"],
          deadlineDays: 10,
          fitsYou: true,
          reasons: ["Competenze in comune: locandine."],
        },
        {
          id: "b2",
          title: "Montaggio video",
          description: "",
          skills: ["video"],
          deadlineDays: 5,
          fitsYou: false,
          reasons: [],
        },
      ],
    });
  }
  if (url.pathname.includes("/api/portfolio/critiques/") && url.pathname.endsWith("/helpful")) {
    helpfulCalled += 1;
    return json({ ok: true });
  }
  if (url.pathname.includes("/api/portfolio/critiques/")) {
    return json({ ok: true, critiques: [CRITIQUE], summary: { count: 1, reliable: false } });
  }
  return json({ ok: true });
});

try {
  await page.goto(`${BASE_URL}/dev/reputazione-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="reputation-page"]', { timeout: 20_000 });
  pass("la pagina si apre");

  // ── 1. Il punteggio non arriva mai da solo ──
  check((await page.textContent('[data-testid="reputation-score"]')) === "52", "mostra il punteggio");
  check(
    (await page.textContent('[data-testid="reputation-level"]')).includes("Riconosciuto"),
    "mostra il livello a parole, non solo un numero",
  );
  const rows = await page.locator('[data-testid="reputation-breakdown"] > li').count();
  check(rows === 3, `ogni voce del punteggio è elencata (${rows})`);
  const breakdown = await page.textContent('[data-testid="reputation-breakdown"]');
  check(
    breakdown.includes("massimo 30") && breakdown.includes("massimo 25"),
    "ogni voce dice da dove viene e qual è il suo tetto",
  );
  check(breakdown.includes("-20"), "anche le penalità sono in chiaro, non nascoste");

  // ── 2. Portfolio ──
  check(
    (await page.locator('[data-testid="portfolio-item-d1"]').count()) === 1,
    "il portfolio elenca i lavori pubblicati",
  );

  // ── 3. Critiche ricevute ──
  await page.waitForSelector('[data-testid="critique-c1"]', { timeout: 10_000 });
  const critique = await page.textContent('[data-testid="critique-c1"]');
  check(
    critique.includes("Leggibilità 2/5") && critique.includes("Colore 5/5"),
    "i voti per asse si leggono con il nome dell'asse, non con un codice",
  );
  check(
    critique.includes("gerarchia") && critique.includes("contrasto"),
    "si vedono sia il pregio sia il consiglio: è tutta la critica, non metà",
  );
  await page.click('[data-testid="critique-helpful-c1"]');
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="critique-helpful-c1"]'),
    { timeout: 10_000 },
  );
  check(helpfulCalled === 1, "«mi è stata utile» arriva al server una volta sola");

  // ── 4. Disponibilità ──
  check(
    (await page.getAttribute('[data-testid="availability-su_richiesta"]', "aria-pressed")) === "true",
    "la disponibilità salvata è quella mostrata",
  );
  await page.click('[data-testid="availability-disponibile"]');
  await page.click('[data-testid="skill-video"]');
  await page.fill('[data-testid="headline"]', "Locandine e video per piccoli eventi");
  await page.click('[data-testid="availability-save"]');
  await page.waitForSelector('[data-testid="availability-message"]', { timeout: 10_000 });
  check(saved?.availability === "disponibile", "salva la disponibilità scelta");
  check(
    Array.isArray(saved?.skills) && saved.skills.includes("video") && saved.skills.includes("locandine"),
    "salva le competenze aggiunte senza perdere quelle già scelte",
  );

  // ── 5. Richieste ──
  check(
    (await page.locator('[data-testid="brief-fits-b1"]').count()) === 1,
    "una richiesta che riguarda chi guarda lo dice, con il motivo",
  );
  check(
    (await page.locator('[data-testid="brief-fits-b2"]').count()) === 0,
    "una richiesta che non corrisponde non viene spacciata per adatta",
  );

  // Il pulsante non si accende finché la richiesta non è utilizzabile
  check(
    await page.isDisabled('[data-testid="brief-publish"]'),
    "non si pubblica una richiesta vuota",
  );
  await page.fill('[data-testid="brief-title"]', "Serve un logo per un'associazione");
  await page.click('[data-testid="brief-skill-loghi"]');
  check(
    !(await page.isDisabled('[data-testid="brief-publish"]')),
    "con titolo e competenza la richiesta si può pubblicare",
  );
  await page.click('[data-testid="brief-publish"]');
  await page.waitForFunction(
    () => document.querySelectorAll('[data-testid^="brief-b"]').length === 1,
    { timeout: 10_000 },
  );
  check(createdBrief?.skills?.includes("loghi"), "la richiesta arriva al server con le competenze");
  check(
    !JSON.stringify(createdBrief ?? {}).match(/prezzo|budget|price/i),
    "non viene inviato alcun prezzo: pagamenti e contratti restano una decisione da prendere",
  );

  // ── 6. Testi leggibili ──
  const smallest = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="reputation-page"] button, [data-testid="reputation-page"] p, [data-testid="reputation-page"] span'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo (minimo ${smallest}px)`);

  // ── 7. Con il database muto la pagina resta in piedi ──
  const oddPage = await context.newPage();
  await oddPage.route("**/api/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({}) }),
  );
  await oddPage.goto(`${BASE_URL}/dev/reputazione-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await oddPage.waitForSelector('[data-testid="reputation-page"]', { timeout: 20_000 });
  const note = await oddPage.textContent('[data-testid="reputation-note"]');
  check(note.length > 10, "senza dati non inventa un giudizio: lo dice");
  await oddPage.close();
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
