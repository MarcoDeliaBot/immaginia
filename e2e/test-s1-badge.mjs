// SOCIAL S1 (rifinitura) — badge "Pubblico" sulle card + menu contestuale
// (Pubblica se privato, Ritira se pubblico). Testato su /dev/dashboard-preview.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const page = await ctx.newPage();

await page.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="project-card"]', { timeout: 30000 });
// attende che il dizionario italiano sia caricato (il badge passa da
// "Public" fallback → "Pubblico"): così i controlli sul testo sono stabili.
await page.waitForFunction(() => {
  const b = document.querySelector('[data-testid="public-badge"]');
  return !!b && /Pubblico/.test(b.textContent || "");
}, { timeout: 8000 });

// 1) il progetto pubblicato mostra il badge
const pub = page.locator('[data-testid="project-card"]', { hasText: "Locandina concerto" });
check((await pub.locator('[data-testid="public-badge"]').count()) === 1, "card pubblicata → badge 'Pubblico'");
check(/Pubblico/.test(await pub.locator('[data-testid="public-badge"]').textContent()), "badge dice 'Pubblico' (it)");

// 2) un progetto privato NON ha il badge
const priv = page.locator('[data-testid="project-card"]', { hasText: "Post saldi estate" });
check((await priv.locator('[data-testid="public-badge"]').count()) === 0, "card privata → nessun badge");

// 3) menu della card pubblicata → mostra 'Ritira', non 'Pubblica'
await pub.hover();
await pub.locator('[data-testid="card-menu"]').click({ force: true });
await page.waitForTimeout(300);
check((await page.locator('[data-testid="unpublish-design"]').count()) === 1, "card pubblica: menu mostra 'Ritira'");
check((await page.locator('[data-testid="publish-design"]').count()) === 0, "card pubblica: menu NON mostra 'Pubblica'");
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

// 4) menu della card privata → mostra 'Pubblica', non 'Ritira'
await priv.hover();
await priv.locator('[data-testid="card-menu"]').click({ force: true });
await page.locator('[data-testid="publish-design"]').waitFor({ state: "visible", timeout: 5000 });
check((await page.locator('[data-testid="publish-design"]').count()) === 1, "card privata: menu mostra 'Pubblica'");
check((await page.locator('[data-testid="unpublish-design"]').count()) === 0, "card privata: menu NON mostra 'Ritira'");

// NOTA: il toggle reattivo dopo il clic sulla voce di menu NON è testato qui.
// I checks 6-7 provano già che onPublish/onUnpublish sono cablati (la voce
// compare solo se il handler esiste). L'attivazione di una voce Radix via
// eventi sintetici Playwright è inaffidabile (chiude il menu senza selezionare)
// e comunque il percorso reattivo VERO usa react-query refetch(), non lo stato
// mock di questa anteprima. Il badge e il menu condizionale (la mia logica) sono
// coperti dai 7 controlli sopra.

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
