import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total++;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
await context.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});

// Revisione privata: annotazione puntuale e approvazione senza account.
{
  const page = await context.newPage();
  const comments = [];
  const commentBodies = [];
  const decisions = [];
  const revision = "a".repeat(64);
  const thumbnailUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  let reviewStatus = "in_review";
  await page.route("**/api/collaboration/review/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "POST" && url.pathname.endsWith("/comments")) {
      const body = JSON.parse(request.postData() || "{}");
      commentBodies.push(body);
      comments.push({
        id: "c1", guestName: body.guestName, text: body.text,
        x: body.x ?? null, y: body.y ?? null, status: "open",
        createdAt: "2026-07-21T12:00:00Z",
      });
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ data: comments[0] }) });
    }
    if (request.method() === "PATCH" && url.pathname.endsWith("/status")) {
      const body = JSON.parse(request.postData() || "{}");
      decisions.push(body);
      reviewStatus = body.status;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: body }) });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        project: { id: "p1", name: "Campagna estate", width: 1080, height: 1080, thumbnailUrl, updatedAt: "2026-07-21T11:00:00Z" },
        role: "approver",
        expiresAt: "2030-08-01T00:00:00Z",
        comments,
        review: { status: reviewStatus, actorName: reviewStatus === "approved" ? "Cliente Demo" : null, revision, receipts: [] },
      }),
    });
  });
  await page.goto(`${BASE_URL}/review/a-valid-private-token-with-more-than-twenty-chars`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="review-canvas"]', { timeout: 30_000 });
  check(/Campagna estate/.test(await page.locator("body").innerText()), "il cliente vede il progetto privato");
  await page.fill('[data-testid="review-name"]', "Cliente Demo");
  const canvas = page.locator('[data-testid="review-canvas"]');
  const box = await canvas.boundingBox();
  await canvas.click({ position: { x: Math.max(10, (box?.width ?? 400) * 0.7), y: Math.max(10, (box?.height ?? 400) * 0.35) } });
  await page.fill('[data-testid="review-comment-input"]', "Spostare il logo leggermente più in alto");
  await page.click('[data-testid="review-comment-send"]');
  await page.waitForSelector('[data-testid="review-comment-item"]', { timeout: 10_000 });
  check(commentBodies.length === 1 && commentBodies[0].guestName === "Cliente Demo", "il commento conserva il nome del revisore");
  check(Number.isInteger(commentBodies[0].x) && Number.isInteger(commentBodies[0].y), "il commento conserva coordinate normalizzate");
  check(/Spostare il logo/.test(await page.locator('[data-testid="review-comment-item"]').innerText()), "il commento appare nel thread");
  await page.click('[data-testid="review-approve"]');
  await page.waitForFunction(() => document.body.innerText.includes("Approvato"), undefined, { timeout: 10_000 });
  check(decisions.some((item) => item.status === "approved"), "l'approvazione viene inviata all'API");
  check(decisions[0]?.revision === revision, "l'approvazione riguarda la versione mostrata al cliente");
  await page.close();
}

// Coda admin: filtri, apertura thread e risposta.
{
  const page = await context.newPage();
  const replies = [];
  const lifecycle = [];
  const ticket = {
    id: "ticket-1", userId: "u1", email: null, userEmail: "cliente@example.test",
    userName: "Cliente", subject: "Esportazione PDF non riuscita", category: "bug",
    status: "aperto", priority: "alta", source: "supporto", refId: null,
    assigneeId: null, assigneeName: null, messageCount: 1,
    createdAt: "2026-07-21T10:00:00Z", updatedAt: "2026-07-21T10:00:00Z",
  };
  const messages = [{ id: "m1", text: "Il PDF resta vuoto", fromAdmin: false, createdAt: "2026-07-21T10:00:00Z" }];
  await page.route("**/api/admin/tickets**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST" && path.endsWith("/messages")) {
      const body = JSON.parse(request.postData() || "{}");
      replies.push(body.text);
      messages.push({ id: "m2", text: body.text, fromAdmin: true, createdAt: "2026-07-21T10:05:00Z" });
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ data: messages.at(-1) }) });
    }
    if (request.method() === "POST" && path.endsWith("/roadmap-close")) {
      const body = JSON.parse(request.postData() || "{}");
      lifecycle.push({ action: "roadmap-close", body });
      Object.assign(ticket, { status: "chiuso", roadmapPublic: true, roadmapStatus: body.stato, roadmapTitolo: body.titolo });
      messages.push({ id: "m3", text: body.messaggio, fromAdmin: true, createdAt: "2026-07-21T10:10:00Z" });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: ticket }) });
    }
    if (request.method() === "POST" && path.endsWith("/archive")) {
      const body = JSON.parse(request.postData() || "{}");
      ticket.archived = body.archived;
      lifecycle.push({ action: "archive", body });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { archived: ticket.archived } }) });
    }
    if (request.method() === "PATCH") {
      Object.assign(ticket, JSON.parse(request.postData() || "{}"));
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: ticket }) });
    }
    if (path.endsWith("/ticket-1")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: ticket, messages }) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [ticket] }) });
  });
  await page.goto(`${BASE_URL}/admin/tickets`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="admin-ticket-row"]', { timeout: 30_000 });
  check(/Esportazione PDF/.test(await page.locator('[data-testid="admin-ticket-row"]').innerText()), "la coda mostra il ticket con priorità");
  await page.click('[data-testid="admin-ticket-row"]');
  await page.waitForSelector('[data-testid="admin-ticket-reply"]', { timeout: 10_000 });
  check(/Il PDF resta vuoto/.test(await page.locator("body").innerText()), "l'admin apre il thread completo");
  await page.fill('[data-testid="admin-ticket-reply"]', "Abbiamo individuato il problema, riprova ora.");
  await page.click('[data-testid="admin-ticket-send"]');
  await page.waitForFunction(() => document.body.innerText.includes("Abbiamo individuato"), undefined, { timeout: 10_000 });
  check(replies[0] === "Abbiamo individuato il problema, riprova ora.", "la risposta admin viene inviata nel thread");
  await page.click('[data-testid="admin-ticket-roadmap-close"]');
  await page.fill('[data-testid="admin-roadmap-close-title"]', "Esportazione PDF affidabile");
  await page.click('[data-testid="admin-close-confirm"]');
  await page.waitForSelector('[data-testid="admin-ticket-reopen"]', { timeout: 10_000 });
  check(lifecycle[0]?.action === "roadmap-close" && lifecycle[0].body.stato === "proposto", "roadmap, messaggio e chiusura partono in un'unica azione");
  check(lifecycle[0]?.body.titolo === "Esportazione PDF affidabile" && /roadmap/.test(lifecycle[0]?.body.messaggio), "il titolo pubblico e il messaggio conclusivo sono espliciti");
  await page.getByRole("button", { name: "Archivia", exact: true }).click();
  await page.waitForFunction(() => document.body.innerText.includes("Togli dall’archivio"), undefined, { timeout: 10_000 });
  check(lifecycle.some((item) => item.action === "archive" && item.body.archived === true), "solo il ticket chiuso entra nell'archivio");
  await page.close();
}

// Cliente: la chiusura viene prima del feedback, che resta facoltativo.
{
  const page = await context.newPage();
  const calls = [];
  const ticket = {
    id: "ticket-user", subject: "Aiuto accesso", category: "account", status: "aperto", priority: "alta",
    createdAt: "2026-08-10T08:00:00Z", updatedAt: "2026-08-10T08:00:00Z",
    feedbackRating: null, feedbackComment: null,
  };
  const messages = [{ id: "u1", text: "Non riesco ad accedere", fromAdmin: false, createdAt: "2026-08-10T08:00:00Z" }];
  await page.route("**/api/tickets**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST" && path.endsWith("/close")) {
      calls.push({ action: "close" });
      ticket.status = "chiuso";
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: ticket }) });
    }
    if (request.method() === "POST" && path.endsWith("/feedback")) {
      const body = JSON.parse(request.postData() || "{}");
      calls.push({ action: "feedback", body });
      Object.assign(ticket, { feedbackRating: body.voto, feedbackComment: body.commento });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: body }) });
    }
    if (path.endsWith("/ticket-user")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: ticket, messages }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [ticket] }) });
  });
  await page.goto(`${BASE_URL}/dev/support-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("button", { name: /Aiuto accesso/i }).click();
  await page.waitForSelector('[data-testid="support-close-ticket"]', { timeout: 10_000 });
  await page.click('[data-testid="support-close-ticket"]');
  await page.waitForSelector('[data-testid="support-feedback-dialog"]', { timeout: 10_000 });
  check(calls.length === 1 && calls[0].action === "close", "il ticket è già chiuso prima di chiedere una valutazione");
  await page.keyboard.press("Escape");
  await page.waitForSelector('[data-testid="support-ticket-closed"]', { timeout: 10_000 });
  check((await page.locator('[data-testid="support-ticket-closed"]').count()) === 1, "chiudere la finestrella non riapre il ticket");
  await page.getByRole("button", { name: /Invia valutazione/i }).click();
  await page.click('[data-testid="support-rating-positivo"]');
  await page.fill('[data-testid="support-feedback-comment"]', "Assistenza chiara e veloce");
  await page.click('[data-testid="support-feedback-submit"]');
  await page.waitForFunction(() => !document.querySelector('[data-testid="support-feedback-dialog"]'), undefined, { timeout: 10_000 });
  check(calls[1]?.action === "feedback" && calls[1].body.voto === "positivo", "voto e commento facoltativi vengono salvati dopo la chiusura");
  await page.close();
}

// Guardrail social: blocco profilo e segnalazione tracciata.
{
  const page = await context.newPage();
  const safetyCalls = [];
  const reports = [];
  await page.route("**/api/social/profile/ada", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      profile: {
        name: "Ada", handle: "ada", image: null, bio: "Designer",
        country: null, website: null, publicEmail: null, links: [],
        followerCount: 4, followingCount: 2, friendCount: 0,
        isFollowing: false, isSelf: false, friendStatus: "none",
        blockedByMe: false, mutedByMe: false,
      },
      designs: [],
    }),
  }));
  await page.route("**/api/social/friend/requests**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ requests: [] }) }));
  await page.route("**/api/social/safety/ada**", (route) => {
    safetyCalls.push(JSON.parse(route.request().postData() || "{}"));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("**/api/social/report", (route) => {
    reports.push(JSON.parse(route.request().postData() || "{}"));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, reported: true }) });
  });

  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="profile-safety-menu"]', { timeout: 30_000 });
  await page.click('[data-testid="profile-safety-menu"]');
  await page.getByRole("menuitem", { name: /Blocca profilo/i }).click();
  await page.waitForFunction(() => document.querySelector('[data-testid="profile-safety-menu"]') !== null, undefined, { timeout: 15_000 });
  check(safetyCalls.some((call) => call.kind === "block"), "il blocco profilo invia il guardrail corretto");

  await page.click('[data-testid="profile-safety-menu"]');
  await page.getByRole("menuitem", { name: /^Segnala$/i }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("select").selectOption("impersonation");
  await dialog.locator("textarea").fill("Questo account usa il nome di un'altra persona.");
  await dialog.getByRole("button", { name: /Invia segnalazione/i }).click();
  await page.waitForTimeout(200);
  check(reports.length === 1 && reports[0].targetType === "profile" && reports[0].reason === "impersonation", "la segnalazione profilo conserva bersaglio e motivo");
  await page.close();
}

const unauthorized = await fetch(`${BASE_URL}/api/tickets`);
check(unauthorized.status === 401, "i ticket personali richiedono autenticazione");

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Supporto e collaborazione: ${total}/${total} verifiche superate`);
