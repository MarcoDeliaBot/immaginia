// SOCIAL S3b — commenti su /d/<id> + coda moderazione in /admin.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const design = { id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null, width: 800, height: 1000, likeCount: 12, liked: false, useCount: 5, authorName: "Ada", authorHandle: "ada", authorImage: null };

// ═══ 1) commenti su /d/<id>: lista, aggiungi, elimina (mio), segnala (altrui) ═══
console.log("— /d/<id>: commenti —");
{
  const page = await ctx.newPage();
  const posted = [], reported = [], deleted = [];
  let list = [
    { id: "c1", text: "Che bello questo design!", createdAt: "2026-07-20T09:00:00Z", userId: "me", authorName: "Marco", authorHandle: "marco", authorImage: null, mine: true },
    { id: "c2", text: "Bel lavoro davvero", createdAt: "2026-07-20T08:00:00Z", userId: "u2", authorName: "Tizio", authorHandle: "tizio", authorImage: null, mine: false },
  ];
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "me", name: "Marco", email: "m@x.com" }, expires: "2027-01-01T00:00:00Z" }) }));
  // lista (GET) + aggiungi (POST) sullo stesso path /comments/
  await page.route("**/api/social/comments/**", (r) => {
    if (r.request().method() === "POST") {
      const body = JSON.parse(r.request().postData() || "{}");
      posted.push(body.text);
      const c = { id: "c3", text: body.text, createdAt: "2026-07-20T10:00:00Z", userId: "me", authorName: "Marco", authorHandle: "marco", authorImage: null, mine: true };
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, comment: c }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: list }) });
  });
  // elimina (DELETE) + segnala (POST /comment/<id>/report)
  await page.route("**/api/social/comment/**", (r) => {
    const m = r.request().method();
    const url = r.request().url();
    if (m === "DELETE") { deleted.push(url); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) }); }
    reported.push(url); // POST .../report
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, reported: true }) });
  });

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="comments-section"]', { timeout: 30000 });
  await page.waitForTimeout(500);

  check((await page.locator('[data-testid="comment-item"]').count()) === 2, "carica 2 commenti");
  check(/Commenti/.test(await page.textContent('[data-testid="comments-section"]')), "titolo 'Commenti' (i18n it)");

  // aggiungi un commento
  await page.fill('[data-testid="comment-text"]', "Grande, lo uso subito!");
  await page.click('[data-testid="comment-add"]');
  await page.waitForTimeout(500);
  check(posted.includes("Grande, lo uso subito!"), "POST commento inviato col testo giusto");
  check((await page.locator('[data-testid="comment-item"]').count()) === 3, "dopo l'invio → 3 commenti");
  check(/Grande, lo uso subito!/.test(await page.textContent('[data-testid="comments-section"]')), "il nuovo commento è visibile");

  // segnala il commento altrui (c2) — trovo la li che contiene il testo di Tizio
  const c2 = page.locator('[data-testid="comment-item"]', { hasText: "Bel lavoro davvero" });
  check((await c2.locator('[data-testid="comment-report"]').count()) === 1, "commento altrui → bottone Segnala");
  check((await c2.locator('[data-testid="comment-delete"]').count()) === 0, "commento altrui → niente Elimina");
  await c2.locator('[data-testid="comment-report"]').click({ force: true });
  await page.waitForTimeout(400);
  check(reported.some((u) => /\/comment\/c2\/report$/.test(u)), "POST /comment/c2/report inviata");

  // elimina un mio commento (c1)
  const c1 = page.locator('[data-testid="comment-item"]', { hasText: "Che bello questo design!" });
  check((await c1.locator('[data-testid="comment-delete"]').count()) === 1, "mio commento → bottone Elimina");
  await c1.locator('[data-testid="comment-delete"]').click({ force: true });
  await page.waitForTimeout(400);
  check(deleted.some((u) => /\/comment\/c1$/.test(u)), "DELETE /comment/c1 inviata");
  check((await page.locator('[data-testid="comment-item"]', { hasText: "Che bello questo design!" }).count()) === 0, "il mio commento sparisce dalla lista");

  await page.close();
}

// ═══ 2) commenti vuoti → stato "scrivi il primo" ═══
console.log("— /d/<id>: nessun commento —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) }));
  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="comments-empty"]', { timeout: 30000 });
  check(true, "lista vuota → messaggio 'scrivi il primo'");
  await page.close();
}

// ═══ 3) segnala da sloggato → 401 → /sign-in ═══
console.log("— segnala sloggato → accedi —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [{ id: "c9", text: "ciao", createdAt: "2026-07-20T09:00:00Z", userId: "x", authorName: "X", authorHandle: "x", authorImage: null, mine: false }] }) }));
  await page.route("**/api/social/comment/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="comment-report"]', { timeout: 30000 });
  await page.click('[data-testid="comment-report"]', { force: true });
  await page.waitForTimeout(900);
  check(/\/sign-in/.test(page.url()), "segnala sloggato → redirect /sign-in");
  await page.close();
}

// ═══ 4) coda moderazione in /admin: elimina + ignora ═══
console.log("— /admin: coda segnalazioni —");
{
  const page = await ctx.newPage();
  const resolved = [];
  await page.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
  await page.route("**/api/admin/stats**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ users: 3, projects: 5, feedback: 0, activity: 9 }) }));
  await page.route("**/api/admin/feedback**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) }));
  await page.route("**/api/admin/activity**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [] }) }));
  await page.route("**/api/admin/reports**", (r) => {
    if (r.request().method() === "POST") {
      resolved.push(r.request().url());
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, action: "x" }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [
      { id: "c1", text: "Spam cattivo www.male.com", designId: "d1", createdAt: "2026-07-20T09:00:00Z", userId: "u1", authorName: "Spammer", authorHandle: "spam", designTitle: "Locandina", reportCount: 3, lastReportAt: "2026-07-20T10:00:00Z" },
      { id: "c2", text: "Commento borderline", designId: "d2", createdAt: "2026-07-20T08:00:00Z", userId: "u2", authorName: "Tizio", authorHandle: "tizio", designTitle: "Volantino", reportCount: 1, lastReportAt: "2026-07-20T09:30:00Z" },
    ] }) });
  });

  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await apriBlocco(page, "admin-reports", 30000);
  await page.waitForSelector('[data-testid="admin-reports-list"]', { timeout: 30000 });
  check((await page.locator('[data-testid="admin-report-item"]').count()) === 2, "coda mostra 2 commenti segnalati");
  check(/3 segnalazioni/.test(await page.textContent('[data-testid="admin-reports-list"]')), "mostra il conteggio segnalazioni");

  // rimuovi il primo (delete)
  const it1 = page.locator('[data-testid="admin-report-item"]', { hasText: "Spam cattivo" });
  await it1.locator('[data-testid="report-delete"]').click();
  await page.waitForTimeout(400);
  check(resolved.some((u) => /\/reports\/c1\/resolve\?.*action=delete/.test(u)), "POST resolve?action=delete su c1");
  check((await page.locator('[data-testid="admin-report-item"]').count()) === 1, "dopo delete → 1 in coda");

  // ignora il secondo (dismiss)
  const it2 = page.locator('[data-testid="admin-report-item"]', { hasText: "borderline" });
  await it2.locator('[data-testid="report-dismiss"]').click();
  await page.waitForTimeout(400);
  check(resolved.some((u) => /\/reports\/c2\/resolve\?.*action=dismiss/.test(u)), "POST resolve?action=dismiss su c2");
  await page.waitForSelector('[data-testid="admin-no-reports"]', { timeout: 5000 });
  check(true, "coda svuotata → messaggio 'nessun commento segnalato'");

  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
