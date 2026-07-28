// SOCIAL S4 — raccolte: Salva su /d/<id> + tab Salvati in /gallery.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1100 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const design = { id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null, width: 800, height: 1000, likeCount: 3, liked: false, useCount: 1, authorName: "Ada", authorHandle: "ada", authorImage: null };

// ═══ 1) /d/<id>: pannello Salva, aggiungi/rimuovi, crea nuova ═══
console.log("— /d/<id>: salva nelle raccolte —");
{
  const page = await ctx.newPage();
  let cols = [
    { id: "c1", name: "Idee", itemCount: 2, has: false },
    { id: "c2", name: "Feste", itemCount: 5, has: true },
  ];
  const added = [], removed = [], created = [];
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) }));
  // Regex: copre sia /collections?designId=… sia le rotte annidate
  // /collections/<id>/items. Il vecchio glob non attraversava sempre "/".
  await page.route(/\/api\/social\/collections(?:[/?]|$)/, (r) => {
    const url = r.request().url();
    const m = r.request().method();
    if (m === "POST" && /\/items$/.test(url)) {
      added.push(url);
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, saved: true }) });
    }
    if (m === "DELETE" && /\/items\//.test(url)) {
      removed.push(url);
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, saved: false }) });
    }
    if (m === "POST") {
      const body = JSON.parse(r.request().postData() || "{}");
      created.push(body.name);
      const col = { id: "c3", name: body.name, itemCount: 0, has: false };
      cols = [...cols, col];
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, collection: col }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ collections: cols }) });
  });

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="save-btn"]', { timeout: 30000 });
  await page.waitForTimeout(500);

  // già salvato in c2 → bottone marcato salvato
  check((await page.locator('[data-testid="save-btn"]').getAttribute("data-saved")) === "1", "bottone Salva acceso (già in una raccolta)");

  await page.click('[data-testid="save-btn"]');
  await page.waitForSelector('[data-testid="save-panel"]', { timeout: 8000 });
  check((await page.locator('[data-testid="save-col-c1"]').count()) === 1 && (await page.locator('[data-testid="save-col-c2"]').count()) === 1, "pannello mostra le 2 raccolte");

  // aggiungi a Idee
  await page.click('[data-testid="save-col-c1"]');
  await page.waitForTimeout(400);
  check(added.some((u) => /collections\/c1\/items$/.test(u)), "click su Idee → POST items su c1");

  // rimuovi da Feste
  await page.click('[data-testid="save-col-c2"]');
  await page.waitForTimeout(400);
  check(removed.some((u) => /collections\/c2\/items\/d1$/.test(u)), "click su Feste (già dentro) → DELETE item d1");

  // crea nuova raccolta e salva
  await page.fill('[data-testid="save-new-input"]', "Estate 2026");
  await page.click('[data-testid="save-create"]');
  await page.waitForTimeout(600);
  check(created.includes("Estate 2026"), "POST crea raccolta 'Estate 2026'");
  check(added.some((u) => /collections\/c3\/items$/.test(u)), "…e il design viene salvato nella nuova (c3)");

  await page.close();
}

// ═══ 2) /gallery tab Salvati: chips + griglia + elimina ═══
console.log("— /gallery: tab Salvati —");
{
  const page = await ctx.newPage();
  let cols = [
    { id: "c1", name: "Idee", itemCount: 1, has: false },
    { id: "c2", name: "Feste", itemCount: 1, has: false },
  ];
  const deleted = [];
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  await page.route(/\/api\/social\/collections(?:[/?]|$)/, (r) => {
    const url = r.request().url();
    const m = r.request().method();
    if (m === "GET" && /\/items\?/.test(url)) {
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design], nextPage: null }) });
    }
    if (m === "DELETE") {
      deleted.push(url);
      cols = cols.filter((x) => !url.includes(x.id));
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ collections: cols }) });
  });
  page.on("dialog", (d) => d.accept()); // conferma eliminazione

  const exploreReady = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/social/explore",
  );
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="tab-salvati"]', { timeout: 30000 });
  await exploreReady;
  await page.click('[data-testid="tab-salvati"]');
  await page.waitForSelector('[data-testid="saved-cols"]', { timeout: 45000 });
  await page.waitForTimeout(500);

  check((await page.locator('[data-testid="col-chip"]').count()) === 2, "2 chip raccolta");
  await page.waitForSelector('[data-testid="public-design"]', { timeout: 8000 });
  check((await page.locator('[data-testid="public-design"]').count()) === 1, "griglia della raccolta attiva (1 design)");

  // elimina la raccolta attiva
  await page.click('[data-testid="col-delete"]');
  await page.waitForTimeout(500);
  check(deleted.some((u) => /collections\/c1$/.test(u)), "cestino → DELETE della raccolta attiva");
  check((await page.locator('[data-testid="col-chip"]').count()) === 1, "resta 1 chip dopo l'eliminazione");

  await page.close();
}

// ═══ 3) Salvati da sloggato → accedi ═══
console.log("— Salvati sloggato —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  await page.route("**/api/social/collections**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  const exploreReady = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/social/explore",
  );
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="tab-salvati"]', { timeout: 30000 });
  await exploreReady;
  await page.click('[data-testid="tab-salvati"]');
  await page.waitForSelector('[data-testid="saved-needlogin"]', { timeout: 10000 });
  check(true, "401 → invito ad accedere");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
