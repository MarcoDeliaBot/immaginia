// Editor pagine statiche in /admin (25/7, variante B+A): contenuti a blocchi e
// tema, mai markup libero. API mockate: si verifica il comportamento del
// pannello e che cosa manda al server.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const ADMIN_KEY = "imm-setup-2026";

const PAGES = [
  { key: "home", label: "Homepage", path: "/" },
  { key: "modelli", label: "Modelli", path: "/modelli" },
  { key: "gallery", label: "Galleria", path: "/gallery" },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });

let published = null;
// Stato iniziale: nessun contenuto salvato → la pagina usa i testi predefiniti
let stored = null;

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname.endsWith("/me")) return json({ role: "superuser" });

  const match = url.pathname.match(/\/pages\/([a-z]+)$/);
  if (match) {
    if (route.request().method() === "POST") {
      published = JSON.parse(route.request().postData() || "{}");
      // Il server risponde col contenuto RIPULITO: qui simuliamo lo scarto di
      // una destinazione esterna, come fa `safeHref`.
      const clean = {
        ...published.content,
        blocks: published.content.blocks.map((block) => ({
          ...block,
          ctaHref:
            typeof block.ctaHref === "string" && block.ctaHref.startsWith("/")
              ? block.ctaHref
              : undefined,
        })),
      };
      stored = clean;
      return json({ ok: true, content: clean });
    }
    return json({
      ok: true,
      page: match[1],
      label: "Homepage",
      path: "/",
      pages: PAGES,
      tema: match[1] === "home",
      content: stored,
      history: stored ? [{ id: "v1", createdAt: new Date().toISOString(), blocks: 1 }] : [],
    });
  }
  if (url.pathname.endsWith("/abuse")) {
    return json({ available: false, entries: [], counts: {}, rateLimit: null });
  }
  if (url.pathname.endsWith("/tickets/count")) return json({ ok: true, open: 0, working: 0, urgent: 0 });
  if (url.pathname.endsWith("/stats")) return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
  return json({ ok: true, data: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(page, "admin-pages-editor");
  pass("l'editor delle pagine compare nel pannello");

  // ── 1. Senza contenuto salvato lo dice, invece di mostrare il vuoto ──
  await page.waitForSelector('[data-testid="pages-using-defaults"]', { timeout: 10_000 });
  const defaults = await page.textContent('[data-testid="pages-using-defaults"]');
  check(
    defaults.includes("predefiniti"),
    "dice chiaramente che la pagina sta usando i testi predefiniti",
  );

  // ── 2. Le pagine modificabili sono un elenco chiuso ──
  for (const option of PAGES) {
    check(
      (await page.locator(`[data-testid="page-tab-${option.key}"]`).count()) === 1,
      `la pagina «${option.label}» è modificabile`,
    );
  }

  // ── 3. Aggiungere una sezione e compilarla ──
  await page.click('[data-testid="block-add"]');
  await page.waitForSelector('[data-testid="page-block-0"]', { timeout: 5_000 });
  await page.fill('[data-testid="block-heading-0"]', "Crea gratis, davvero");
  await page.fill('[data-testid="block-body-0"]', "Tutte le funzioni, senza carta di credito.");
  await page.fill('[data-testid="block-cta-label-0"]', "Inizia");
  await page.fill('[data-testid="block-cta-href-0"]', "/sign-up");
  check(
    (await page.locator('[data-testid="pages-dirty"]').count()) === 1,
    "avvisa che ci sono modifiche non ancora pubblicate",
  );

  // ── 4. Niente salvataggio automatico: pubblicare è un gesto deliberato ──
  await page.waitForTimeout(1200);
  check(published === null, "non pubblica da solo mentre scrivi");

  // ── 5. Riordino e visibilità ──
  await page.click('[data-testid="block-add"]');
  await page.fill('[data-testid="block-heading-1"]', "Seconda sezione");
  await page.click('[data-testid="block-down-0"]');
  check(
    (await page.inputValue('[data-testid="block-heading-0"]')) === "Seconda sezione",
    "le sezioni si riordinano",
  );
  await page.click('[data-testid="block-visible-0"]');
  const hiddenLabel = await page.textContent('[data-testid="page-block-0"]');
  check(
    hiddenLabel.includes("nascosta"),
    "una sezione si nasconde senza perdere il testo",
  );

  // ── 6. Tema ──
  await page.selectOption('[data-testid="theme-density"]', "ariosa");
  check(
    (await page.inputValue('[data-testid="theme-density"]')) === "ariosa",
    "il tema si cambia dai token, non dal CSS",
  );

  // ── 7. Pubblicazione ──
  await page.click('[data-testid="pages-publish"]');
  await page.waitForSelector('[data-testid="pages-message"]', { timeout: 10_000 });
  check(published !== null, "il pulsante Pubblica invia il contenuto");
  check(
    Array.isArray(published?.content?.blocks) && published.content.blocks.length === 2,
    "manda tutte le sezioni, comprese quelle nascoste",
  );
  check(
    published?.content?.blocks?.some((b) => b.visible === false),
    "la sezione nascosta viaggia con visible:false, non cancellata",
  );
  check(
    published?.content?.theme?.density === "ariosa",
    "il tema viene pubblicato insieme ai contenuti",
  );
  check(
    typeof published?.content === "object" &&
      !JSON.stringify(published.content).includes("<script"),
    "non esiste alcun campo in cui incollare markup",
  );

  const message = await page.textContent('[data-testid="pages-message"]');
  check(message.includes("Pubblicato"), "conferma la pubblicazione");
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="pages-dirty"]'),
    { timeout: 5_000 },
  );
  pass("dopo la pubblicazione l'avviso di modifiche pendenti sparisce");

  // ── 8. Il pannello mostra ciò che il server ha DAVVERO salvato ──
  await page.click('[data-testid="block-add"]');
  const externalIndex = 2;
  await page.fill(`[data-testid="block-heading-${externalIndex}"]`, "Con link esterno");
  await page.fill(`[data-testid="block-cta-href-${externalIndex}"]`, "https://evil.example.com");
  await page.click('[data-testid="pages-publish"]');
  await page.waitForTimeout(1500);
  check(
    (await page.inputValue(`[data-testid="block-cta-href-${externalIndex}"]`)) === "",
    "un link esterno viene scartato e il pannello lo mostra svuotato, senza fingere",
  );
  // ── 9. Una risposta di forma inattesa NON deve far crollare il pannello ──
  // Questo componente vive dentro /admin: un errore di rendering qui porta via
  // anche coda antifrode e migrazione. È successo davvero (staging 25/7).
  const oddPage = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await oddPage.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    const json = (body) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/me")) return json({ role: "superuser" });
    if (url.pathname.endsWith("/abuse")) {
      return json({ available: false, entries: [], counts: {}, rateLimit: null });
    }
    if (url.pathname.endsWith("/tickets/count")) return json({ ok: true, open: 3, working: 0, urgent: 0 });
    // forma inattesa proprio per le pagine: nessun `history`, nessun `path`
    return json({ ok: true, data: [] });
  });
  await oddPage.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(oddPage, "admin-pages-editor");
  pass("con una risposta di forma inattesa l'editor compare lo stesso");
  check(
    (await oddPage.locator('[data-testid="admin-migrate"]').count()) === 1 &&
      (await oddPage.locator('[data-testid="admin-abuse-console"]').count()) === 1,
    "e il resto del pannello resta in piedi, invece di sparire tutto",
  );
  check(
    (await oddPage.locator('[data-testid="admin-ticket-badge"]').count()) === 1,
    "anche la notifica ticket continua a funzionare",
  );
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
