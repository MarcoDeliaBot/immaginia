import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// LEVA 1 SEO — pagine /modelli: indice (categorie + ricerca), pagina categoria,
// pagina template (con CTA "Modifica gratis") + sitemap/robots + JSON-LD.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1400, height: 1000 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  // ── INDICE /modelli ──
  await pg.goto(`${BASE_URL}/modelli`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="cat-grid"]', { timeout: 30_000 });
  check(true, "l'indice /modelli si apre");
  check((await pg.locator('[data-testid="cat-grid"] a').count()) >= 2, "mostra almeno 2 categorie");
  check((await pg.locator('[data-testid="modelli-card"]').count()) >= 5, "mostra la griglia dei modelli (≥5)");

  // JSON-LD presente
  const ld = await pg.locator('script[type="application/ld+json"]').count();
  check(ld >= 1, "l'indice include dati strutturati JSON-LD");

  // ricerca client filtra
  const before = await pg.locator('[data-testid="modelli-card"]').count();
  await pg.fill('[data-testid="modelli-search"]', "zzzznessuno");
  await pg.waitForTimeout(300);
  check((await pg.locator('[data-testid="modelli-card"]').count()) === 0, "la ricerca filtra (nessun risultato per stringa assurda)");
  await pg.fill('[data-testid="modelli-search"]', "");
  await pg.waitForTimeout(300);
  check((await pg.locator('[data-testid="modelli-card"]').count()) === before, "svuotando la ricerca tornano tutti i modelli");

  // ── PAGINA CATEGORIA (clic sulla prima categoria) ──
  await pg.locator('[data-testid="cat-grid"] a').first().click();
  await pg.waitForSelector('[data-testid="category-grid"]', { timeout: 15_000 });
  const catUrl = pg.url();
  check(/\/modelli\/[a-z-]+$/.test(catUrl), `la categoria ha un URL pulito (${catUrl.split("/").slice(-1)[0]})`);
  check((await pg.locator("h1").first().textContent())?.length > 10, "la pagina categoria ha un H1");
  check((await pg.locator(".faq details").count()) >= 1, "la categoria ha una sezione FAQ");
  check((await pg.locator('script[type="application/ld+json"]').count()) >= 1, "la categoria include JSON-LD (breadcrumb+FAQ)");

  // ── PAGINA TEMPLATE (clic sulla prima card della categoria) ──
  await pg.locator('[data-testid="category-card"]').first().click();
  await pg.waitForSelector('[data-testid="open-template"]', { timeout: 15_000 });
  const tplUrl = pg.url();
  check(/\/modelli\/[a-z-]+\/[a-z0-9-]+$/.test(tplUrl), `la pagina template ha URL gerarchico (${tplUrl.split("/modelli/")[1]})`);
  check((await pg.locator('[data-testid="open-template"]').textContent())?.includes("Modifica gratis"), "la CTA «Modifica gratis» è presente");
  check((await pg.locator(".tpl-preview img").count()) === 1, "mostra l'anteprima grande del template");
  check((await pg.locator(".mod-crumbs a").count()) >= 3, "ha il breadcrumb (Home/Modelli/Categoria)");
  const tplLd = await pg.locator('script[type="application/ld+json"]').first().textContent();
  check(tplLd?.includes("CreativeWork") && tplLd?.includes("BreadcrumbList"), "il template include JSON-LD CreativeWork + BreadcrumbList");

  // guest: la CTA porta alla registrazione
  await pg.locator('[data-testid="open-template"]').click();
  await pg.waitForURL(/\/sign-up/, { timeout: 8_000 });
  check(true, "da ospite «Modifica gratis» porta alla registrazione");

  // ── SITEMAP + ROBOTS ──
  const sm = await pg.goto(`${BASE_URL}/sitemap.xml`, { waitUntil: "domcontentloaded" });
  const smText = await sm.text();
  check(sm.status() === 200 && smText.includes("/modelli"), "sitemap.xml include le pagine /modelli");
  check(smText.includes("<urlset"), "sitemap.xml è un urlset XML valido");

  const rb = await pg.goto(`${BASE_URL}/robots.txt`, { waitUntil: "domcontentloaded" });
  const rbText = await rb.text();
  check(rb.status() === 200 && /Sitemap:/i.test(rbText), "robots.txt indica la Sitemap");
  check(/Disallow:\s*\/admin/i.test(rbText), "robots.txt esclude /admin");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} modelli: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
