// SOCIAL S4 — hashtag: chip su /d/<id>, editor dell'autore, ricerca per tag in /gallery.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1100 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const base = { id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null, width: 800, height: 1000, likeCount: 3, liked: false, useCount: 1, authorName: "Ada", authorHandle: "ada", authorImage: null };

// ═══ 1) /d/<id> del MIO design → chip + editor (aggiungi/rimuovi) ═══
console.log("— /d/<id>: editor tag (autore) —");
{
  const page = await ctx.newPage();
  const posted = [];
  const design = { ...base, mine: true, tags: ["jazz"] };
  // generica PRIMA, /tags specifica DOPO (Playwright: vince l'ultima registrata)
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/design/*/tags", (r) => {
    const body = JSON.parse(r.request().postData() || "{}");
    posted.push(body.tags);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, tags: body.tags }) });
  });
  await page.route("**/api/social/comments/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) }));
  await page.route("**/api/social/collections**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ collections: [] }) }));

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="tags-section"]', { timeout: 30000 });
  await page.waitForTimeout(400);

  check((await page.locator('[data-testid="tag-chip"]').count()) === 1, "mostra il tag esistente (jazz)");
  check(/#jazz/.test(await page.textContent('[data-testid="tag-chip"]')), "il chip è #jazz");
  check((await page.locator('[data-testid="tag-input"]').count()) === 1, "l'autore vede il campo aggiungi-tag");

  // aggiungi 'estate' con Invio
  await page.fill('[data-testid="tag-input"]', "Estate!");
  await page.press('[data-testid="tag-input"]', "Enter");
  await page.waitForTimeout(400);
  check(posted.some((t) => t.join(",") === "jazz,estate"), "aggiungi → POST tags [jazz, estate] (pulito, minuscolo)");
  check((await page.locator('[data-testid="tag-chip"]').count()) === 2, "ora 2 chip");

  // rimuovi jazz
  await page.click('[data-testid="tag-remove-jazz"]');
  await page.waitForTimeout(400);
  check(posted.some((t) => t.join(",") === "estate"), "rimuovi jazz → POST tags [estate]");

  await page.close();
}

// ═══ 2) /d/<id> NON mio → chip cliccabili, niente editor ═══
console.log("— /d/<id>: tag di altri (sola lettura) —");
{
  const page = await ctx.newPage();
  const design = { ...base, mine: false, tags: ["concerto", "musica"] };
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) }));
  await page.route("**/api/social/collections**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "x" }) }));
  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="tags-section"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  check((await page.locator('[data-testid="tag-chip"]').count()) === 2, "2 chip mostrati");
  check((await page.locator('[data-testid="tag-input"]').count()) === 0, "niente campo aggiungi (non è mio)");
  const href = await page.locator('[data-testid="tag-chip"] a').first().getAttribute("href");
  check(href === "/gallery?tag=concerto", `il chip linka a /gallery?tag=concerto (${href})`);
  await page.close();
}

// ═══ 3) /gallery?tag=concerto → pill filtro + explore con tag= ═══
console.log("— /gallery?tag= —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/explore**", (r) => { calls.push(r.request().url()); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [{ ...base }], nextPage: null }) }); });
  await page.goto(`${BASE_URL}/gallery?tag=concerto`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="tag-filter"]', { timeout: 30000 });
  await page.waitForTimeout(500);
  check(/#concerto/.test(await page.textContent('[data-testid="tag-filter"]')), "pill '#concerto' presente");
  check(calls.some((u) => u.includes("tag=concerto")), "explore chiamata con tag=concerto");
  // togli il filtro
  await page.click('[data-testid="tag-filter-clear"]');
  await page.waitForTimeout(500);
  check((await page.locator('[data-testid="tag-filter"]').count()) === 0, "clic X → il filtro sparisce");
  check(!calls[calls.length - 1].includes("tag="), "…e l'ultima explore non ha più tag=");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
