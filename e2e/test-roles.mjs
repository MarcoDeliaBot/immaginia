// Ruoli (#186-189): ingresso /admin via sessione, cambio ruolo, voce menu,
// superuser intoccabile. Sessione e API simulate con page.route.
import { chromium } from "playwright";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

const USERS = [
  { id: "u1", name: "Marco", email: "marco.delia@gmail.com", createdAt: "2026-07-19T08:00:00Z", role: "superuser", projects: 31 },
  { id: "u2", name: null, email: "marco.roma@gmail.com", createdAt: "2026-07-19T08:00:00Z", role: "user", projects: 35 },
];

const mockAdminApi = async (page, { meRole, sessionOk, capture }) => {
  await page.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    const hasGoodKey = url.searchParams.get("key") === "imm-setup-2026";
    if (p.endsWith("/me"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: meRole }) });
    if (p.endsWith("/set-role") && route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      capture?.push(body);
      const target = USERS.find((u) => u.id === body.userId);
      if (target?.role === "superuser")
        return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "superuser is untouchable" }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, ...body }) });
    }
    const authorized = hasGoodKey || sessionOk;
    if (!authorized)
      return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) });
    if (p.endsWith("/stats"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, users: 2, projects: 66, feedback: 0, activity: 0 }) });
    if (p.endsWith("/feedback") || p.endsWith("/activity"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) });
    if (p.endsWith("/analytics")) {
      const s = url.searchParams.get("section");
      if (s === "users")
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, list: USERS, perDay: [] }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, perDay: [], formats: [], topUsers: [], latest: [], perAction: [], perPage: [] }) });
    }
    return route.continue();
  });
};

console.log("— A) SUPERUSER loggato: entra in /admin SENZA chiave —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  const setRoleCalls = [];
  await mockAdminApi(page, { meRole: "superuser", sessionOk: true, capture: setRoleCalls });
  await page.goto("http://localhost:3000/admin", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 20000 });
  pass("dentro senza chiave e senza form (sessione superuser)");

  // cambio ruolo dalla tabella utenti
  await page.click('[data-testid="stat-users"]');
  await page.waitForSelector('[data-testid="users-table"]', { timeout: 8000 });
  check(await page.locator('[data-testid="role-super-u1"]').count() === 1, "il superuser ha il badge SUPER (niente select)");
  check(await page.locator('[data-testid="role-select-u2"]').count() === 1, "l'altro utente ha la select del ruolo");
  await page.selectOption('[data-testid="role-select-u2"]', "admin");
  await page.waitForTimeout(800);
  check(setRoleCalls.length === 1 && setRoleCalls[0].userId === "u2" && setRoleCalls[0].role === "admin",
    `POST set-role col payload giusto (${JSON.stringify(setRoleCalls[0])})`);
  check(await page.locator('[data-testid="role-select-u2"]').inputValue() === "admin", "la tabella si aggiorna in loco");
  await page.screenshot({ path: "/root/progetto-canva/roles-final.png" });
  await page.close();
}

console.log("— B) UTENTE normale loggato: NON entra (form + messaggio) —");
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await mockAdminApi(page, { meRole: "user", sessionOk: false });
  await page.goto("http://localhost:3000/admin", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-login"]', { timeout: 20000 });
  pass("utente normale → form chiave (nessun accesso automatico)");
  // e con la chiave entra comunque (passe-partout)
  await page.fill('[data-testid="admin-key"]', "imm-setup-2026");
  await page.click('[data-testid="admin-enter"]');
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 8000 });
  pass("con la chiave entra comunque");
  // da sessione non-superuser con chiave: select visibile (chiave = passe-partout)
  await page.click('[data-testid="stat-users"]');
  await page.waitForSelector('[data-testid="users-table"]', { timeout: 8000 });
  check(await page.locator('[data-testid="role-select-u2"]').count() === 1, "con la CHIAVE può cambiare i ruoli");
  await page.close();
}

console.log("— C) ADMIN semplice: entra ma NON cambia i ruoli —");
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await mockAdminApi(page, { meRole: "admin", sessionOk: true });
  await page.goto("http://localhost:3000/admin", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 20000 });
  pass("admin semplice entra via sessione");
  await page.click('[data-testid="stat-users"]');
  await page.waitForSelector('[data-testid="users-table"]', { timeout: 8000 });
  check(await page.locator('[data-testid="role-select-u2"]').count() === 0, "admin semplice: NIENTE select ruoli (solo lettura)");
  const tableTxt = await page.textContent('[data-testid="users-table"]');
  check(tableTxt.includes("user"), "il ruolo resta visibile come testo");
  await page.close();
}

console.log("— D) voce 'Pannello di controllo' nel menu utente —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  // sessione NextAuth finta + ruolo superuser + sub attiva per la dashboard
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
      expires: "2027-01-01T00:00:00Z",
    }) }));
  await page.route("**/api/admin/me", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
  await page.route("**/api/subscriptions/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
  await page.route("**/api/projects**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  // la dashboard "/" è protetta LATO SERVER (il mock client non basta):
  // il UserButton vive anche nella navbar dell'editor /demo → test lì
  await page.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  const target = page.locator("nav button").last(); // l'avatar è l'ultimo bottone della navbar
  if (await target.isVisible().catch(() => false)) {
    await target.click();
    await page.waitForTimeout(600);
    const item = page.locator('[data-testid="menu-admin-panel"]');
    if (await item.isVisible().catch(() => false)) {
      const txt = await item.textContent();
      check(txt.includes("Control panel") || txt.includes("Pannello di controllo"), `voce presente ("${txt.trim()}")`);
      await item.click();
      await page.waitForTimeout(1500);
      check(page.url().includes("/admin"), "click → naviga su /admin");
    } else {
      fail("voce menu-admin-panel non visibile dopo il click sull'avatar");
    }
  } else {
    fail("avatar non trovato in navbar (dashboard non renderizzata?)");
  }
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
