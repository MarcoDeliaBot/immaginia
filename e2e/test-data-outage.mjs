import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// QUANDO IL SERVIZIO DATI NON C'È — la prova che la Dashboard lo dice bene.
//
// Il 27 luglio Neon ha superato la quota e ha risposto 402 a ogni query. La
// Dashboard mostrava tre scritte identiche e mute: sembravano tre guasti
// diversi, ed era uno solo. Marco ha dovuto mandare una fotografia dello
// schermo, e per sapere il motivo sono serviti i log di produzione.
//
// La prova gira su `/dev/data-outage-preview`, che monta le sezioni VERE:
// `/dashboard` controlla la sessione sul server e rimanda al login, e
// `/dev/dashboard-preview` usa dati finti, quindi non passa dalle query — cioe'
// non tocca mai il caso che qui interessa.
//
// Qui si verifica la sola cosa che conta davvero: che i DUE casi si vedano
// DIVERSI. «Il servizio non c'è» e «questa richiesta non è riuscita» chiedono
// due comportamenti opposti a chi guarda — aspettare, oppure riprovare — e
// mostrare la stessa frase per entrambi è un modo di non dire niente.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

const sessione = (page) =>
  page.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "Marco", email: "e@t.local" },
        expires: "2999-01-01T00:00:00Z",
      }),
    }),
  );

try {
  // ── 1 · il servizio dati non c'è: 503 db-unavailable ──
  {
    const page = await ctx.newPage();
    await sessione(page);
    await page.route("**/api/projects**", (r) =>
      r.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "db-unavailable", reason: "quota-superata" }),
      }),
    );
    await page.route("**/api/folders**", (r) =>
      r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "db-unavailable" }) }),
    );
    await page.goto(`${BASE_URL}/dev/data-outage-preview`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="data-service-down"]', { timeout: 30_000 });
    check(true, "con il servizio giu' compare il riquadro «servizio dati»");

    const testo = await page.textContent('[data-testid="data-service-down"]');
    check(
      /al sicuro/i.test(testo),
      "dice che il lavoro e' al sicuro: chi legge «impossibile caricare» pensa di aver perso tutto",
    );
    check(
      !/quota|neon|402|database/i.test(testo),
      `non scarica sull'utente un problema del contratto col fornitore (${testo.slice(0, 60)}...)`,
    );
    check(
      (await page.locator('[data-testid="data-retry"]').count()) === 0,
      "niente pulsante «riprova»: un pulsante che non puo' funzionare invita a premerlo dieci volte",
    );
    check(
      (await page.locator('[data-testid="data-load-failed"]').count()) === 0,
      "e NON compare il messaggio dell'altro caso",
    );
    await page.close();
  }

  // ── 2 · una richiesta qualunque fallita: 500 ──
  {
    const page = await ctx.newPage();
    await sessione(page);
    await page.route("**/api/projects**", (r) =>
      r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "internal" }) }),
    );
    await page.goto(`${BASE_URL}/dev/data-outage-preview`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="data-load-failed"]', { timeout: 30_000 });
    check(true, "un errore qualunque mostra l'ALTRO riquadro, non lo stesso");
    check(
      // Almeno uno, non esattamente uno: questa anteprima monta DUE sezioni, e
      // quando falliscono entrambe i riquadri sono due. Pretendere «uno» era il
      // test a essere troppo rigido, non il programma a sbagliare.
      (await page.locator('[data-testid="data-retry"]').count()) >= 1,
      "qui il pulsante «riprova» c'e', perche' riprovare ha senso",
    );
    check(
      (await page.locator('[data-testid="data-service-down"]').count()) === 0,
      "e non si confonde col servizio giu'",
    );
    await page.close();
  }

  // ── 3 · il pulsante «riprova» rifa' davvero la richiesta ──
  {
    const page = await ctx.newPage();
    await sessione(page);
    let chiamate = 0;
    await page.route("**/api/projects**", (r) => {
      chiamate += 1;
      return r.fulfill({ status: 500, contentType: "application/json", body: "{}" });
    });
    await page.goto(`${BASE_URL}/dev/data-outage-preview`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="data-retry"]', { timeout: 30_000 });
    const prima = chiamate;
    await page.click('[data-testid="data-retry"]');
    await page.waitForTimeout(900);
    check(
      chiamate > prima,
      `«riprova» rifa' la richiesta davvero (${prima} → ${chiamate}), non e' solo un pulsante`,
    );
    await page.close();
  }
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} servizio dati non disponibile: ${total - failures.length}/${total}`);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
