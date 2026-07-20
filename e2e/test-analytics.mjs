// Analitica /admin (#182-184): card cliccabili → sezioni con grafici e dati.
import { chromium } from "playwright";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const today = new Date();
const day = (off) => {
  const d = new Date(today);
  d.setDate(d.getDate() - off);
  return d.toISOString().slice(0, 10);
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
const analyticsCalls = [];

await page.route("**/api/admin/**", (route) => {
  const url = new URL(route.request().url());
  if (url.searchParams.get("key") !== "imm-setup-2026")
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) });
  const p = url.pathname;
  if (p.endsWith("/stats"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, users: 2, projects: 66, feedback: 3, activity: 12 }) });
  if (p.endsWith("/feedback"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) });
  if (p.endsWith("/activity"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) });
  if (p.endsWith("/analytics")) {
    const s = url.searchParams.get("section");
    analyticsCalls.push(s);
    const bodies = {
      users: { ok: true, list: [
        { id: "u1", name: "Marco D'Elia", email: "marco.delia@gmail.com", createdAt: "2026-07-19T08:00:00Z", projects: 60 },
        { id: "u2", name: null, email: "amico@test.it", createdAt: null, projects: 6 },
      ], perDay: [{ day: day(1), n: 1 }, { day: day(0), n: 1 }] },
      projects: { ok: true,
        perDay: [{ day: day(5), n: 8 }, { day: day(2), n: 12 }, { day: day(0), n: 3 }],
        formats: [{ width: 1080, height: 1080, n: 30 }, { width: 1920, height: 1080, n: 20 }, { width: 123, height: 456, n: 1 }],
        topUsers: [{ who: "marco.delia@gmail.com", n: 60 }, { who: "amico@test.it", n: 6 }],
        latest: [{ name: "Post estate", width: 1080, height: 1080, createdAt: "2026-07-19T10:00:00Z", who: "marco.delia@gmail.com" }] },
      feedback: { ok: true, perDay: [{ day: day(0), n: 3 }], perPage: [{ page: "/demo", n: 2 }, { page: "/editor/abc", n: 1 }] },
      activity: { ok: true,
        perAction: [{ action: "export.png", n: 5 }, { action: "template.use", n: 4 }, { action: "project.create", n: 3 }],
        perDay: [{ day: day(0), n: 12 }],
        topUsers: [{ who: "marco.delia@gmail.com", n: 12 }] },
    };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(bodies[s] ?? { error: "unknown" }) });
  }
  return route.continue();
});

await page.addInitScript(() => { try { localStorage.setItem("immaginia.adminKey", "imm-setup-2026"); } catch {} });
await page.goto("http://localhost:3000/admin", { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 20000 });
pass("pannello aperto con chiave ricordata");

console.log("— card UTENTI —");
await page.click('[data-testid="stat-users"]');
await page.waitForSelector('[data-testid="detail-users"]', { timeout: 8000 });
const usersTxt = await page.textContent('[data-testid="detail-users"]');
check(usersTxt.includes("marco.delia@gmail.com") && usersTxt.includes("amico@test.it"), "tabella utenti con EMAIL");
check(usersTxt.includes("60") && usersTxt.includes("Marco D'Elia"), "nome e conteggio progetti per utente");
check(await page.locator('[data-testid="detail-users"] [data-testid="day-bars"]').count() === 1, "grafico iscrizioni presente");
check(usersTxt.includes("—"), "utente senza data → trattino (fallback pre-migrazione)");

console.log("— card PROGETTI —");
await page.click('[data-testid="stat-projects"]');
await page.waitForSelector('[data-testid="detail-projects"]', { timeout: 8000 });
check(await page.locator('[data-testid="detail-users"]').count() === 0, "la sezione utenti si è chiusa (una alla volta)");
const projTxt = await page.textContent('[data-testid="detail-projects"]');
check(projTxt.includes("Post quadrato") && projTxt.includes("Presentazione 16:9"), "formati con nome umano");
check(projTxt.includes("123 × 456"), "formato sconosciuto → dimensioni grezze");
check(projTxt.includes("Post estate"), "ultimi progetti elencati");
check(projTxt.includes("23 negli ultimi 30 giorni"), "totale 30gg calcolato (8+12+3)");

console.log("— card FEEDBACK —");
await page.click('[data-testid="stat-feedback"]');
await page.waitForSelector('[data-testid="detail-feedback"]', { timeout: 8000 });
const fbTxt = await page.textContent('[data-testid="detail-feedback"]');
check(fbTxt.includes("/demo") && fbTxt.includes("/editor/abc"), "ripartizione per pagina");

console.log("— card AZIONI —");
await page.click('[data-testid="stat-activity"]');
await page.waitForSelector('[data-testid="detail-activity"]', { timeout: 8000 });
const actTxt = await page.textContent('[data-testid="detail-activity"]');
check(actTxt.includes("export.png") && actTxt.includes("template.use"), "ripartizione per azione");
check(actTxt.includes("marco.delia@gmail.com"), "utenti più attivi");

console.log("— toggle e cache —");
await page.click('[data-testid="stat-activity"]');
await page.waitForTimeout(400);
check(await page.locator('[data-testid="detail-activity"]').count() === 0, "secondo click sulla stessa card → si richiude");
const callsBefore = analyticsCalls.length;
await page.click('[data-testid="stat-users"]');
await page.waitForSelector('[data-testid="detail-users"]', { timeout: 8000 });
check(analyticsCalls.length === callsBefore, "riaprire una sezione già vista NON rifà la chiamata (cache)");
check(JSON.stringify(analyticsCalls) === JSON.stringify(["users", "projects", "feedback", "activity"]), `una chiamata per sezione (${JSON.stringify(analyticsCalls)})`);

await page.waitForTimeout(400);
await page.screenshot({ path: "/root/progetto-canva/analytics-final.png", fullPage: true });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
