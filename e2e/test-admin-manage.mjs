import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

// PANNELLO ADMIN (richiesta Marco 22/7): il super-admin deve poter CREARE
// utenti e GESTIRE i template (verifica, rinomina, assegna owner, togli,
// elimina). Qui mockiamo le API /api/admin/* ed entriamo come superuser
// (via sessione), poi verifichiamo che le due nuove sezioni funzionino e
// chiamino gli endpoint giusti con il body corretto.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const TPL = {
  id: "t1",
  name: "Poster Estate",
  thumbnailUrl: null,
  width: 1080,
  height: 1350,
  isPro: false,
  userId: "u1",
  ownerEmail: "anna@studio.it",
  ownerName: "Anna",
  updatedAt: "2026-07-22T10:00:00Z",
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1300, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.removeItem("immaginia.adminKey"); } catch {} });

const calls = [];
await pg.route("**/api/admin/**", async (route) => {
  const req = route.request();
  const url = req.url();
  const method = req.method();
  calls.push({ url, method, body: req.postData() });
  const json = (o, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(o) });
  if (url.includes("/api/admin/me")) return json({ role: "superuser" });
  if (url.includes("/api/admin/whoami")) return json({ ok: true, loggedIn: true, email: "boss@immaginia.com", role: "superuser", hasValidKey: false });
  if (url.includes("/api/admin/claim-superuser")) return json({ ok: true, email: "boss@immaginia.com", role: "superuser" });
  if (url.includes("/api/admin/stats")) return json({ users: 3, projects: 5, feedback: 0, activity: 0 });
  if (url.includes("/feedback/") && url.includes("/read")) return json({ ok: true });
  if (url.includes("/api/admin/feedback"))
    return json({ data: [{ id: "f1", userId: null, email: "tizio@esempio.it", message: "Bel sito!", page: "/dashboard", createdAt: "2026-07-22T10:00:00Z", readAt: null }] });
  if (url.includes("/api/admin/activity")) return json({ data: [] });
  if (url.includes("/api/admin/reports")) return json({ data: [] });
  if (url.includes("/api/admin/manage-templates") && method === "GET") return json({ ok: true, list: [TPL] });
  if (url.includes("/api/admin/users-list")) return json({ ok: true, list: [
    { id: "u1", email: "anna@studio.it", name: "Anna" },
    { id: "u2", email: "bruno@studio.it", name: "Bruno" },
  ] });
  if (url.includes("/api/admin/users") && method === "POST")
    return json({ ok: true, id: "new1", email: "nuovo@immaginia.com", role: "admin" }, 201);
  if (url.includes("/api/admin/manage-templates") && method === "PATCH")
    return json({ ok: true, data: { id: "t1", name: "Poster Autunno", userId: "u1" } });
  if (url.includes("/api/admin/manage-templates") && method === "DELETE")
    return json({ ok: true, mode: "unpublish", data: { id: "t1", name: "Poster Estate" } });
  return json({ ok: true });
});

try {
  await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });

  // entriamo da superuser (sessione) → le due nuove sezioni compaiono.
  // Dal 2/8 sono blocchi richiudibili: si aprono come farebbe una persona,
  // premendo il titolo. `apriBlocco` fallisce se il contenuto non si vede,
  // quindi la prova continua a dire qualcosa di vero sulla presenza.
  await apriBlocco(pg, "admin-create-user", 20_000);
  check(true, "sezione «Crea utente» presente (entrati da superuser)");
  await apriBlocco(pg, "admin-templates", 8_000);
  check(true, "sezione «Gestione template» presente");

  // il template mockato appare nella lista
  await pg.waitForSelector('[data-testid="tpl-item"]', { timeout: 8_000 });
  check((await pg.locator('[data-testid="tpl-item"]').count()) === 1, "il template pubblicato è elencato");
  check(await pg.locator('[data-testid="admin-templates"]').getByText("Poster Estate").count() > 0, "mostra il nome del template");
  check(await pg.locator('[data-testid="admin-templates"]').getByText("anna@studio.it").count() > 0, "mostra il proprietario del template");

  // ── CREA UTENTE ──
  await pg.fill('[data-testid="nu-name"]', "Mario Rossi");
  await pg.fill('[data-testid="nu-email"]', "nuovo@immaginia.com");
  await pg.fill('[data-testid="nu-password"]', "segreta123");
  await pg.selectOption('[data-testid="nu-role"]', "admin");
  calls.length = 0;
  await pg.locator('[data-testid="nu-submit"]').click();
  await pg.waitForSelector('[data-testid="nu-msg"]', { timeout: 8_000 });
  const postUser = calls.find((c) => c.url.includes("/api/admin/users") && c.method === "POST");
  check(Boolean(postUser), "il click «Crea utente» chiama POST /api/admin/users");
  if (postUser) {
    const body = JSON.parse(postUser.body || "{}");
    check(body.email === "nuovo@immaginia.com" && body.name === "Mario Rossi" && body.password === "segreta123" && body.role === "admin",
      "il body contiene nome, email, password e ruolo scelti");
  }
  // ⚠️ RISCRITTA L'8/8. Guardava se la classe conteneva «emerald», cioe' il NOME
  // DI UN COLORE: con la conversione ai token quel nome non esiste piu', e la
  // prova e' diventata rossa senza che niente fosse rotto. Un colore e' fatto per
  // cambiare; l'esito no. Adesso l'elemento lo DICHIARA, e la prova legge quello.
  check((await pg.getAttribute('[data-testid="nu-msg"]', "data-esito")) === "ok", "mostra la conferma dopo la creazione");

  // ── RINOMINA TEMPLATE ──
  calls.length = 0;
  await pg.locator('[data-testid="tpl-rename"]').click();
  await pg.waitForSelector('[data-testid="tpl-rename-input"]', { timeout: 5_000 });
  await pg.fill('[data-testid="tpl-rename-input"]', "Poster Autunno");
  await pg.locator('[data-testid="tpl-rename-save"]').click();
  await pg.waitForTimeout(400);
  const patch = calls.find((c) => c.method === "PATCH");
  check(Boolean(patch), "salvare la rinomina chiama PATCH /api/admin/manage-templates/:id");
  check(patch ? JSON.parse(patch.body || "{}").name === "Poster Autunno" : false, "il PATCH invia il nuovo nome");
  check(await pg.locator('[data-testid="admin-templates"]').getByText("Poster Autunno").count() > 0, "la lista mostra il nome aggiornato");

  // ── ASSEGNA A UN ALTRO UTENTE ──
  calls.length = 0;
  await pg.selectOption('[data-testid="tpl-assign"]', "u2");
  await pg.waitForTimeout(400);
  const reassign = calls.find((c) => c.method === "PATCH");
  check(reassign ? JSON.parse(reassign.body || "{}").userId === "u2" : false, "cambiare la tendina «Assegna a» invia userId al PATCH");

  // ── TOGLI DAI TEMPLATE (unpublish) ──
  calls.length = 0;
  await pg.locator('[data-testid="tpl-unpublish"]').click();
  await pg.waitForTimeout(400);
  const del = calls.find((c) => c.method === "DELETE");
  check(del ? del.url.includes("mode=unpublish") : false, "«Togli» chiama DELETE con mode=unpublish");
  check((await pg.locator('[data-testid="tpl-item"]').count()) === 0, "il template sparisce dalla lista dopo «Togli»");

  check((await pg.locator('[data-testid="claim-super-banner"]').count()) === 0, "nessun banner quando sei già superuser");

  // ── FEEDBACK LETTI ──
  await apriBlocco(pg, "admin-feedback", 8_000);
  check(
    (await pg.locator('[data-testid="feedback-unread-badge"]').textContent())?.includes("1"),
    "il titolo mostra il conteggio «da leggere»",
  );
  check(
    (await pg.getAttribute('[data-testid="feedback-item"]', "data-read")) === "false",
    "il feedback nuovo è evidenziato come non letto",
  );
  calls.length = 0;
  await pg.locator('[data-testid="feedback-toggle-read"]').click();
  await pg.waitForTimeout(300);
  const readCall = calls.find((c) => c.url.includes("/feedback/f1/read"));
  check(Boolean(readCall && readCall.url.includes("on=1")), "«Segna come letto» chiama POST /feedback/:id/read?on=1");
  check(
    (await pg.getAttribute('[data-testid="feedback-item"]', "data-read")) === "true",
    "il feedback passa a «letto» (attenuato)",
  );
  check((await pg.locator('[data-testid="feedback-unread-badge"]').count()) === 0, "il conteggio «da leggere» sparisce");

  await scattoDiagnostico(pg, { path: "e2e/out-admin-manage.png", fullPage: false });

  // ── SCENARIO 2: admin non-superuser → banner diagnosi + auto-promozione ──
  const pg2 = await b.newPage({ viewport: { width: 1300, height: 1000 } });
  const calls2 = [];
  await pg2.route("**/api/admin/**", async (route) => {
    const url = route.request().url();
    const method = route.request().method();
    calls2.push({ url, method });
    const json = (o, s = 200) => route.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(o) });
    if (url.includes("/api/admin/me")) return json({ role: "admin" });
    if (url.includes("/api/admin/whoami")) return json({ ok: true, loggedIn: true, email: "marco.roma@gmail.com", role: "admin", hasValidKey: false });
    if (url.includes("/api/admin/claim-superuser")) return json({ ok: true, email: "marco.roma@gmail.com", role: "superuser" });
    if (url.includes("/api/admin/stats")) return json({ users: 3, projects: 5, feedback: 0, activity: 0 });
    if (url.includes("/api/admin/feedback")) return json({ data: [] });
    if (url.includes("/api/admin/activity")) return json({ data: [] });
    if (url.includes("/api/admin/reports")) return json({ data: [] });
    if (url.includes("/api/admin/manage-templates") && method === "GET") return json({ ok: true, list: [] });
    if (url.includes("/api/admin/users-list")) return json({ ok: true, list: [] });
    return json({ ok: true });
  });
  await pg2.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg2.waitForSelector('[data-testid="claim-super-banner"]', { timeout: 20_000 });
  check(true, "un admin non-superuser vede il banner di attivazione");
  await pg2.locator('[data-testid="claim-super"]').click();
  await pg2.waitForTimeout(500);
  check(calls2.some((c) => c.url.includes("/api/admin/claim-superuser")), "il bottone chiama /api/admin/claim-superuser");
  await pg2.close();
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} admin-manage: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
