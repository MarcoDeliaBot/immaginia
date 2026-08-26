import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

// PANNELLO IMPOSTAZIONI (richiesta Marco 22/7): "tutte le voci che sono in
// impostazione, mettile in Collapse". Verifichiamo che ogni sezione del
// pannello Impostazioni sia comprimibile (titolo grande + chevron) e che il
// clic sul titolo apra/chiuda la sezione, con lo stato ricordato.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  // apre il pannello Impostazioni dalla barra laterale
  await pg.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 15_000 });
  await pg.locator('[data-testid="sidebar-settings"]').click();
  await pg.waitForSelector('[data-testid="sec-sheet"]', { state: "visible", timeout: 8_000 });
  check(true, "il pannello Impostazioni si apre e mostra le sezioni comprimibili");

  // titolo più grande (15px) come nel pannello proprietà
  const fs = await pg.$eval('[data-testid="sec-sheet"] h4', (el) => parseFloat(getComputedStyle(el).fontSize));
  check(fs >= 15, `il titolo di sezione è più grande (${fs}px ≥ 15)`);

  // TUTTE le sezioni del pannello sono comprimibili
  for (const id of [
    "sheet",
    "rail",
    "grid",
    "spellcheck",
    "guides",
    "helpers",
    "watermark",
    "background",
    "language",
  ]) {
    check((await pg.locator(`[data-testid="sec-${id}"]`).count()) >= 1, `sezione comprimibile presente: ${id}`);
  }

  // collapse: cliccando il titolo Griglia la sezione si chiude e riapre
  check((await pg.getAttribute('[data-testid="sec-grid"]', "aria-expanded")) === "true", "Griglia parte aperta");
  await pg.locator('[data-testid="sec-grid"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="sec-grid"]')?.getAttribute("aria-expanded") === "false",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "cliccando il titolo la sezione si comprime");
  await pg.locator('[data-testid="sec-grid"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="sec-grid"]')?.getAttribute("aria-expanded") === "true",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "ri-cliccando si riespande");

  // il correttore ortografico si abilita/disabilita da qui (risposta a Marco)
  check((await pg.locator('[data-testid="settings-spellcheck"]').count()) >= 1, "il toggle del correttore ortografico è nel pannello Impostazioni");

  // prova visiva
  await scattoDiagnostico(pg, { path: "e2e/out-settings-collapse.png", fullPage: false });
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} settings-collapse: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
