// Analitica /admin (#182-184): card cliccabili → sezioni con grafici e dati.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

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
const fabricPage = (background, accent) => JSON.stringify({
  version: "5.3.0",
  objects: [
    {
      type: "rect", version: "5.3.0", originX: "left", originY: "top",
      left: 0, top: 0, width: 1080, height: 1080, fill: background,
      name: "clip", selectable: false,
    },
    {
      type: "circle", version: "5.3.0", originX: "center", originY: "center",
      left: 540, top: 540, radius: 260, fill: accent,
    },
  ],
});
const previewJson = JSON.stringify({
  v: 2,
  activePageId: "page-1",
  pages: [
    { id: "page-1", name: "Copertina", json: fabricPage("#111827", "#7c3aed") },
    { id: "page-2", name: "Dettaglio", json: fabricPage("#f8fafc", "#f97316") },
  ],
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
const analyticsCalls = [];
const previewCalls = [];
const thumbnailCalls = [];
const pixelPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

await page.route("**/api/admin/**", (route) => {
  const url = new URL(route.request().url());
  const adminKey =
    route.request().headers()["x-admin-key"] ?? url.searchParams.get("key");
  if (adminKey !== "imm-setup-2026")
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) });
  const p = url.pathname;
  if (p.endsWith("/stats"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, users: 2, projects: 66, feedback: 3, activity: 12 }) });
  if (p.endsWith("/feedback"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) });
  if (p.endsWith("/activity"))
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) });
  if (/\/projects\/[^/]+\/thumbnail$/.test(p)) {
    thumbnailCalls.push(p);
    if (p.endsWith("/p2/thumbnail")) {
      return route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: "not-found" }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "image/png",
      body: pixelPng,
    });
  }
  if (/\/projects\/[^/]+\/preview$/.test(p)) {
    previewCalls.push(p);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        project: {
          id: "p1",
          name: "Post estate",
          json: previewJson,
          width: 1080,
          height: 1080,
          updatedAt: "2026-07-20T10:00:00Z",
        },
      }),
    });
  }
  if (p.endsWith("/analytics")) {
    const s = url.searchParams.get("section");
    analyticsCalls.push(s);
    const bodies = {
      users: { ok: true, list: [
        { id: "u1", name: "Marco D'Elia", email: "marco.delia@gmail.com", createdAt: "2026-07-19T08:00:00Z", role: "superuser", projects: 60, projectList: [
          { id: "p1", userId: "u1", name: "Post estate", width: 1080, height: 1080, createdAt: "2026-07-19T10:00:00Z", updatedAt: "2026-07-20T10:00:00Z", ownerName: "Marco D'Elia", ownerEmail: "marco.delia@gmail.com" },
          { id: "p2", userId: "u1", name: "Presentazione clienti", width: 1920, height: 1080, createdAt: "2026-07-18T10:00:00Z", updatedAt: "2026-07-19T10:00:00Z", ownerName: "Marco D'Elia", ownerEmail: "marco.delia@gmail.com" },
        ] },
        { id: "u2", name: null, email: "amico@test.it", createdAt: null, role: "user", projects: 6, projectList: [
          { id: "p3", userId: "u2", name: "Story amico", width: 1080, height: 1920, createdAt: "2026-07-17T10:00:00Z", updatedAt: "2026-07-18T10:00:00Z", ownerName: null, ownerEmail: "amico@test.it" },
        ] },
      ], perDay: [{ day: day(1), n: 1 }, { day: day(0), n: 1 }] },
      projects: { ok: true,
        perDay: [{ day: day(5), n: 8 }, { day: day(2), n: 12 }, { day: day(0), n: 3 }],
        formats: [{ width: 1080, height: 1080, n: 30 }, { width: 1920, height: 1080, n: 20 }, { width: 123, height: 456, n: 1 }],
        topUsers: [{ who: "marco.delia@gmail.com", n: 60 }, { who: "amico@test.it", n: 6 }],
        latest: [{ name: "Post estate", width: 1080, height: 1080, createdAt: "2026-07-19T10:00:00Z", who: "marco.delia@gmail.com" }],
        catalog: [
          { id: "p1", userId: "u1", name: "Post estate", width: 1080, height: 1080, createdAt: "2026-07-19T10:00:00Z", updatedAt: "2026-07-20T10:00:00Z", ownerName: "Marco D'Elia", ownerEmail: "marco.delia@gmail.com" },
          { id: "p2", userId: "u1", name: "Presentazione clienti", width: 1920, height: 1080, createdAt: "2026-07-18T10:00:00Z", updatedAt: "2026-07-19T10:00:00Z", ownerName: "Marco D'Elia", ownerEmail: "marco.delia@gmail.com" },
          { id: "p3", userId: "u2", name: "Story amico", width: 1080, height: 1920, createdAt: "2026-07-17T10:00:00Z", updatedAt: "2026-07-18T10:00:00Z", ownerName: null, ownerEmail: "amico@test.it" },
        ] },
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
await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 20000 });
pass("pannello aperto con chiave ricordata");

console.log("— card UTENTI —");
await page.click('[data-testid="stat-users"]');
await page.waitForSelector('[data-testid="detail-users"]', { timeout: 8000 });
await page.waitForSelector('[data-testid="users-table"]', { timeout: 8000 });
const usersTxt = await page.textContent('[data-testid="detail-users"]');
check(usersTxt.includes("marco.delia@gmail.com") && usersTxt.includes("amico@test.it"), "tabella utenti con EMAIL");
check(usersTxt.includes("60") && usersTxt.includes("Marco D'Elia"), "nome e conteggio progetti per utente");
check(await page.locator('[data-testid="detail-users"] [data-testid="day-bars"]').count() === 1, "grafico iscrizioni presente");
check(usersTxt.includes("—"), "utente senza data → trattino (fallback pre-migrazione)");
await page.click('[data-testid="admin-user-project-toggle-u1"]');
await page.waitForSelector('[data-testid="admin-user-project-list-u1"]');
await page.waitForSelector('[data-testid="admin-project-thumbnail-p1"] img', { timeout: 8000 });
await page.waitForSelector('[data-testid="admin-project-thumbnail-p2"] img', { timeout: 15000 });
const userProjectsTxt = await page.textContent('[data-testid="admin-user-projects-u1"]');
check(userProjectsTxt.includes("Post estate") && userProjectsTxt.includes("Presentazione clienti"), "il conteggio utente apre l’elenco dei suoi progetti");
check(!userProjectsTxt.includes("Story amico"), "l’elenco utente non mescola i progetti di altri proprietari");
check(thumbnailCalls.length >= 2, "le card caricano anteprime visuali private");
check(
  previewCalls.length === 1 && previewCalls[0].endsWith("/p2/preview"),
  "se manca la miniatura, la card ricostruisce davvero la preview dal JSON",
);
await page.click('[data-testid="admin-project-open-p1"]');
await page.waitForSelector('[data-testid="admin-project-preview-image"]', { timeout: 15000 });
const previewTxt = await page.textContent('[data-testid="admin-project-preview"]');
check(previewTxt.includes("Post estate") && previewTxt.includes("Marco D'Elia"), "clic sul progetto apre l’anteprima a schermo intero con proprietario");
check(
  previewCalls.length === 2 && previewCalls.at(-1).endsWith("/p1/preview"),
  "l’apertura richiede il JSON completo del solo progetto selezionato",
);
check((await page.getAttribute('[data-testid="admin-project-preview-image"]', "alt"))?.includes("pagina 1"), "la prima pagina è renderizzata dal JSON reale");
await page.click('[data-testid="admin-project-preview-next"]');
await page.waitForSelector('[data-testid="admin-project-preview-image"][alt*="pagina 2"]', { timeout: 15000 });
check((await page.textContent('[data-testid="admin-project-preview-counter"]'))?.trim() === "2 / 2", "le frecce navigano le pagine del progetto");
await page.click('[data-testid="admin-project-preview-close"]');
await page.waitForSelector('[data-testid="admin-project-preview"]', { state: "detached" });
check(await page.locator('[data-testid="admin-project-preview"]').count() === 0, "il pulsante chiude l’anteprima");

console.log("— card PROGETTI —");
await page.click('[data-testid="stat-projects"]');
await page.waitForSelector('[data-testid="detail-projects"]', { timeout: 8000 });
await page.waitForSelector('[data-testid="admin-project-owners"]', { timeout: 8000 });
check(await page.locator('[data-testid="detail-users"]').count() === 0, "la sezione utenti si è chiusa (una alla volta)");
const projTxt = await page.textContent('[data-testid="detail-projects"]');
check(projTxt.includes("Post quadrato") && projTxt.includes("Presentazione 16:9"), "formati con nome umano");
check(projTxt.includes("123 × 456"), "formato sconosciuto → dimensioni grezze");
check(projTxt.includes("Post estate"), "ultimi progetti elencati");
check(projTxt.includes("23 negli ultimi 30 giorni"), "totale 30gg calcolato (8+12+3)");
check(await page.locator('[data-testid="admin-project-owners"] > div').count() === 2, "progetti raggruppati per proprietario");
await page.click('[data-testid="admin-project-owner-toggle-u2"]');
await page.waitForSelector('[data-testid="admin-project-owner-list-u2"]');
const ownerProjectsTxt = await page.textContent('[data-testid="admin-project-owner-u2"]');
check(ownerProjectsTxt.includes("Story amico") && !ownerProjectsTxt.includes("Post estate"), "il gruppo proprietario mostra soltanto i suoi progetti");

console.log("— card FEEDBACK —");
await page.click('[data-testid="stat-feedback"]');
await page.waitForSelector('[data-testid="detail-feedback"]', { timeout: 8000 });
await page.getByText("/demo", { exact: true }).waitFor({ timeout: 8000 });
const fbTxt = await page.textContent('[data-testid="detail-feedback"]');
check(fbTxt.includes("/demo") && fbTxt.includes("/editor/abc"), "ripartizione per pagina");

console.log("— card AZIONI —");
await page.click('[data-testid="stat-activity"]');
await page.waitForSelector('[data-testid="detail-activity"]', { timeout: 8000 });
await page.getByText("export.png", { exact: true }).waitFor({ timeout: 8000 });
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

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
