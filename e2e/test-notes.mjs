// NOTE DI PROGETTO (Marco): taccuino richieste cliente nel dock.
// CRUD completo con mock API + demo hint + badge + post-it secondario.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

// ════ A) DEMO: pannello con suggerimento, post-it secondario funziona ════
console.log("— A) /demo: hint e post-it —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
  await page.waitForTimeout(1000);

  await page.click('[data-testid="dock-note"]');
  await page.waitForSelector('[data-testid="notes-panel"]', { timeout: 5000 });
  const txt = await page.textContent('[data-testid="notes-panel"]');
  check(txt.includes("Note del progetto"), "pannello Note con titolo");
  check(/progetti veri/i.test(txt), "in demo: suggerimento (si salvano sui progetti veri)");
  check(await page.locator('[data-testid="notes-input"]').count() === 0, "in demo: niente campo di scrittura");

  // post-it secondario dal pannello
  const before = await page.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.name === "note").length);
  await page.click('[data-testid="notes-sticky"]');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.name === "note").length);
  check(after === before + 1, "post-it sul foglio dall'azione secondaria");

  // un pannello alla volta
  await page.click('[data-testid="dock-history"]');
  await page.waitForSelector('[data-testid="project-log"]', { timeout: 5000 });
  check(await page.locator('[data-testid="notes-panel"]').count() === 0, "un pannello alla volta (note si chiude aprendo cronologia)");
  await page.close();
}

// ════ B) CRUD sulla UI VERA: /editor/[id] è client-side → progetto mockato ════
console.log("— B) CRUD del pannello vero su /editor/proj-9 (progetto mockato) —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });

  let NOTES = [];
  let nid = 0;
  const calls = { post: [], patch: [], del: [] };

  await page.route("**/api/auth/session**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
  await page.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
  await page.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
  await page.route("**/api/activity**", (r) => {
    if (r.request().method() === "POST") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });
  // progetto finto per useGetProject + PATCH salvataggi
  await page.route("**/api/projects/proj-9**", (r) => {
    if (r.request().method() === "PATCH")
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "proj-9" } }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {
      id: "proj-9", name: "Progetto di prova", userId: "u1",
      json: JSON.stringify({ version: "5.3.0", objects: [] }),
      width: 900, height: 1200, thumbnailUrl: null, isTemplate: false, isPro: false,
      archived: false, folderId: null, starred: false, deletedAt: null,
      createdAt: "2026-07-19T08:00:00Z", updatedAt: "2026-07-19T08:00:00Z",
    } }) });
  });
  await page.route("**/api/notes**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const m = req.method();
    if (m === "GET")
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [...NOTES].reverse() }) });
    if (m === "POST") {
      const body = req.postDataJSON();
      calls.post.push(body);
      const note = { id: `n${++nid}`, projectId: body.projectId, text: body.text, createdAt: "2026-07-19T12:00:00Z", updatedAt: "2026-07-19T12:00:00Z" };
      NOTES.push(note);
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: note }) });
    }
    if (m === "PATCH") {
      const id = url.pathname.split("/").pop();
      const body = req.postDataJSON();
      calls.patch.push({ id, ...body });
      NOTES = NOTES.map((n) => (n.id === id ? { ...n, text: body.text } : n));
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: NOTES.find((n) => n.id === id) }) });
    }
    if (m === "DELETE") {
      const id = url.pathname.split("/").pop();
      calls.del.push(id);
      NOTES = NOTES.filter((n) => n.id !== id);
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id } }) });
    }
    return route.continue();
  });

  await page.goto(`${BASE_URL}/editor/proj-9`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  pass("editor montato su progetto mockato (pagina client)");

  // apri il pannello note: modalità VERA (textarea presente, niente hint)
  await page.click('[data-testid="dock-note"]');
  await page.waitForSelector('[data-testid="notes-panel"]', { timeout: 5000 });
  check(await page.locator('[data-testid="notes-input"]').count() === 1, "campo di scrittura presente (modalità progetto vero)");
  const emptyTxt = await page.textContent('[data-testid="notes-empty"]').catch(() => "");
  check(/quadrato/.test(emptyTxt), `empty state con l'esempio del cliente ("…${emptyTxt.slice(20, 60)}…")`);

  // AGGIUNGI
  await page.fill('[data-testid="notes-input"]', "Il cliente ha detto che vuole vederlo quadrato");
  await page.click('[data-testid="notes-add"]');
  await page.waitForTimeout(800);
  check(calls.post.length === 1 && calls.post[0].projectId === "proj-9", "POST /api/notes con projectId giusto");
  check(calls.post[0].text.includes("quadrato"), "testo della nota nel payload");
  const list1 = await page.textContent('[data-testid="notes-list"]');
  check(list1.includes("quadrato"), "la nota appare nella lista");
  const badge = await page.textContent('[data-testid="notes-badge"]').catch(() => "");
  check(badge.trim() === "1", `badge conteggio sul pulsante Note (=${badge.trim()})`);

  // seconda nota (esempio sfondo)
  await page.fill('[data-testid="notes-input"]', "Il cliente vuole un'altra immagine di sfondo");
  await page.click('[data-testid="notes-add"]');
  await page.waitForTimeout(800);
  check((await page.locator('[data-testid="notes-list"] li').count()) === 2, "due note in lista");

  // MODIFICA la prima nota (n1)
  await page.hover('[data-testid="notes-list"] li:last-child');
  await page.click('[data-testid="note-editbtn-n1"]');
  await page.fill('[data-testid="note-edit-n1"]', "Il cliente lo vuole quadrato E con logo grande");
  await page.click('[data-testid="note-save-n1"]');
  await page.waitForTimeout(800);
  check(calls.patch.length === 1 && calls.patch[0].id === "n1" && /logo grande/.test(calls.patch[0].text), "PATCH con l'id e il testo nuovo");
  check((await page.textContent('[data-testid="notes-list"]')).includes("logo grande"), "lista aggiornata dopo la modifica");

  // ELIMINA n2
  await page.hover('[data-testid="notes-list"] li:first-child');
  await page.click('[data-testid="note-del-n2"]');
  await page.waitForTimeout(800);
  check(calls.del.includes("n2"), "DELETE della nota giusta");
  check((await page.locator('[data-testid="notes-list"] li').count()) === 1, "una nota rimasta in lista");

  await scattoDiagnostico(page, { path: "e2e/out-notes-final.png" });
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
