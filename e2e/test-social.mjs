// SOCIAL S1: /esplora, /u/<handle>, e bottone "Pubblica" in dashboard.
import { chromium } from "playwright";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const DESIGNS = [
  { id: "d1", projectId: "p1", title: "Poster estate", thumbnailUrl: null, width: 800, height: 1000, likeCount: 3, authorName: "Marco Delia", authorHandle: "marco", authorImage: null },
  { id: "d2", projectId: "p2", title: "Post social", thumbnailUrl: null, width: 1000, height: 1000, likeCount: 0, authorName: "Ada", authorHandle: "ada", authorImage: null },
  { id: "d3", projectId: "p3", title: "Storia IG", thumbnailUrl: null, width: 1080, height: 1920, likeCount: 7, authorName: "Marco", authorHandle: "marco", authorImage: null },
];

// ═══ 1) /esplora con dati ═══
console.log("— /esplora (con design) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: DESIGNS, nextPage: null }) }));
  await page.goto("http://localhost:3000/esplora", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="design-grid"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(await page.locator('[data-testid="public-design"]').count() === 3, "3 design nella galleria");
  check((await page.textContent("h1")).includes("Esplora"), "titolo Esplora");
  const authorHref = await page.locator('[data-testid="design-author"]').first().getAttribute("href");
  check(authorHref === "/u/marco", `chip autore linka al profilo (${authorHref})`);
  await page.close();
}

// ═══ 2) /esplora vuota ═══
console.log("— /esplora (vuota) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  await page.goto("http://localhost:3000/esplora", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="explore-empty"]', { timeout: 30000 });
  check(true, "stato vuoto mostrato quando non ci sono design");
  await page.close();
}

// ═══ 3) /u/marco profilo pubblico ═══
console.log("— /u/marco (profilo) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      profile: { name: "Marco Delia", image: null, handle: "marco", bio: "Designer e founder di Immaginia.", country: "IT", website: "https://immaginia.com", publicEmail: "ciao@immaginia.com", links: ["https://instagram.com/immaginia"] },
      designs: DESIGNS.filter((d) => d.authorHandle === "marco"),
    }) }));
  await page.goto("http://localhost:3000/u/marco", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="profile-header"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  check((await page.textContent('[data-testid="profile-handle"]')).includes("@marco"), "mostra @marco");
  const main = await page.textContent("main");
  check(/Designer e founder/.test(main), "mostra la bio");
  check(/Italia/.test(main), "mostra il paese localizzato (Italia)");
  check(await page.locator('[data-testid="design-grid"] [data-testid="public-design"]').count() === 2, "2 design pubblicati di marco");
  // sito + email cliccabili
  check(await page.locator('a[href="mailto:ciao@immaginia.com"]').count() === 1, "email pubblica cliccabile");
  await page.close();
}

// ═══ 4) /u/ghost non trovato ═══
console.log("— /u/ghost (404) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) =>
    r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) }));
  await page.goto("http://localhost:3000/u/ghost", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="profile-notfound"]', { timeout: 30000 });
  check(true, "profilo inesistente → stato 'non trovato'");
  await page.close();
}

// ═══ 5) Dashboard (anteprima dev): bottone Pubblica ═══
console.log("— Dashboard preview: Pubblica nel profilo —");
{
  const page = await ctx.newPage();
  const publishCalls = [];
  await page.route("**/api/social/publish/**", (r) => {
    publishCalls.push({ url: r.request().url(), method: r.request().method() });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, published: true, handle: "marco" }) });
  });

  await page.goto("http://localhost:3000/dev/dashboard-preview", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 30000 });
  await page.waitForTimeout(500);
  const card = page.locator('[data-testid="project-card"]').first();
  await card.hover();
  await card.locator('button[aria-label="menu"]').click();
  await page.waitForSelector('[data-testid="publish-design"]', { timeout: 5000 });
  check(await page.locator('[data-testid="unpublish-design"]').count() === 1, "menu card ha 'Pubblica' e 'Ritira'");
  await page.click('[data-testid="publish-design"]');
  await page.waitForTimeout(700);
  check(publishCalls.some((c) => /\/api\/social\/publish\/1$/.test(c.url) && c.method === "POST"), `POST /api/social/publish/<id> inviata (${publishCalls.length})`);
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
