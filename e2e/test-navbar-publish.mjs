// ─────────────────────────────────────────────────────────────────────────────
// Social S1b: il menu «Condividi» dell'editor, su un progetto VERO.
//
// ── ⚠️ IL SECONDO BLOCCO SE N'È ANDATO, E VA DETTO PERCHÉ (voce 105) ──
// Fino al 14/8 questa suite aveva una seconda parte che apriva `/demo` e
// controllava che «Pubblica» fosse NASCOSTO. Due cose sono cambiate insieme:
//  · la voce 105 ha deciso l'opposto — «Pubblica» in demo si **vede** e porta
//    alla registrazione, perché nascondere non è vietare e chi prova il
//    prodotto deve sapere che la pubblicazione esiste;
//  · e comunque quel blocco provava una POLICY della demo dentro una suite che
//    parla del menu Condividi. Adesso sta dove si vede tutta insieme, in
//    `e2e/smoke-demo-limitata.mjs`, accanto agli altri divieti.
// Qui resta il caso positivo, ed è **rinforzato**: non basta che le voci ci
// siano, deve partire la richiesta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE_URL });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });

console.log("— /editor/<id>: Condividi → Copia link e Pubblica —");
{
  const page = await ctx.newPage();
  const publishCalls = [];
  const linkCalls = [];
  await page.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
  await page.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
  await page.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
  await page.route("**/api/users/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco", email: "marco.delia@gmail.com", links: [] } }) }));
  await page.route("**/api/projects/test123**", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123", name: "Il mio poster", json: "", width: 1080, height: 1350, userId: "u1", thumbnailUrl: null, isTemplate: null, createdAt: "2026-07-19T10:00:00Z", updatedAt: "2026-07-19T10:00:00Z" } }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123" } }) });
  });
  await page.route("**/api/social/publish/**", (r) => {
    publishCalls.push({ url: r.request().url(), method: r.request().method() });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, published: true, handle: "marco" }) });
  });
  // ⚠️ ANCHE «Copia link» DEVE PRODURRE UN EFFETTO. Prima si controllava solo
  // che la voce esistesse: una voce che non chiama niente sarebbe passata.
  await page.route("**/api/collaboration/projects/**/links", (r) => {
    linkCalls.push({ url: r.request().url(), method: r.request().method() });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ url: `${BASE_URL}/review/test-private-review-token` }) });
  });

  await page.goto(`${BASE_URL}/editor/test123`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="navbar-share"]', { timeout: 45000 });
  await page.waitForTimeout(600);
  await page.click('[data-testid="navbar-share"]');
  await page.waitForSelector('[data-testid="share-copy-link"]', { timeout: 5000 });
  check(await page.locator('[data-testid="share-copy-link"]').count() === 1, "menu Condividi ha 'Copia link'");
  check(await page.locator('[data-testid="navbar-publish"]').count() === 1, "menu Condividi ha 'Pubblica nel profilo'");
  check(await page.locator('[data-testid="navbar-unpublish"]').count() === 1, "menu Condividi ha 'Ritira dalla pubblicazione'");
  check(await page.locator('[data-testid="navbar-collaboration"]').count() === 1, "menu Condividi ha 'Gestisci collaborazione'");

  await page.click('[data-testid="share-copy-link"]');
  await page.waitForTimeout(700);
  check(
    linkCalls.some((c) => /\/api\/collaboration\/projects\/test123\/links$/.test(c.url) && c.method === "POST"),
    `POST /api/collaboration/projects/test123/links inviata (${linkCalls.length})`,
  );
  check(await page.evaluate(() => navigator.clipboard.readText()) === `${BASE_URL}/review/test-private-review-token`, "il link privato arriva negli appunti");
  // La notifica è temporanea e Sonner la sospende mentre il mouse le è sopra.
  await page.mouse.move(0, 0);
  await page.locator('[data-sonner-toast]').waitFor({ state: "hidden", timeout: 10_000 });

  await page.click('[data-testid="navbar-share"]');
  await page.waitForSelector('[data-testid="navbar-publish"]', { timeout: 5000 });
  await page.click('[data-testid="navbar-publish"]');
  await page.waitForTimeout(700);
  check(
    publishCalls.some((c) => /\/api\/social\/publish\/test123$/.test(c.url) && c.method === "POST"),
    `POST /api/social/publish/test123 inviata (${publishCalls.length})`,
  );
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
