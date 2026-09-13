// LA PROVA BROWSER del dialog «Nuovo» (lettera 372): preset A4 etichettato in
// cm, personalizzato in cm con eco in px, uno schermo-px che resta in px.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ ...launchOptions, executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const pg = await ctx.newPage();

await pg.goto(`${BASE_URL}/demo?strumento=editor`, { waitUntil: "domcontentloaded", timeout: 120000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 120000 });

// Il «Nuovo» sta nel menu FILE della navbar dell'editor
await pg.locator('[data-testid="navbar-file"]').click();
await pg.locator('div[role="menuitem"]').filter({ hasText: 'Nuovo' }).first().click();
await pg.waitForSelector('[data-testid="newdesign-dialog"]', { timeout: 20000 });

await pg.locator('[data-testid="np-cat-print"]').click();
const a4 = pg.locator('[data-format="np.f.a4"]');
check((await a4.count()) === 1, "il preset A4 esiste nella categoria Stampa");
const etichetta = ((await a4.textContent()) ?? "").replace(/\s+/g, " ").trim();
check(etichetta.includes("21 × 29,7 cm"), `l'etichetta A4 porta la misura fisica vera («${etichetta.slice(0, 60)}»)`);

await pg.locator('[data-testid="np-custom-unita"]').waitFor({ timeout: 10000 });
await pg.locator('[data-testid="np-custom-unita"]').selectOption("cm");
// il lucchetto del rapporto riscrive una delle due misure con arrotondamento:
// chi vuole ESATTO lo apre (gesto utente reale)
await pg.locator('[data-testid="np-custom-lock"]').click();
await pg.locator('[data-testid="np-custom-w"]').fill("21");
await pg.locator('[data-testid="np-custom-h"]').fill("29.7");
const eco = ((await pg.locator('[data-testid="np-custom-eco"]').textContent()) ?? "").trim();
check(eco.includes("2480") && eco.includes("3508"), `l'eco in px è 2480 × 3508 («${eco}»)`);

await pg.locator('[data-testid="np-custom-unita"]').selectOption("px");
await pg.locator('[data-testid="np-custom-w"]').fill("1080");
await pg.locator('[data-testid="np-custom-h"]').fill("1080");
const ecoPx = ((await pg.locator('[data-testid="np-custom-eco"]').textContent()) ?? "").trim();
check(ecoPx === "px", `con px l'eco resta «px» («${ecoPx}»)`);

await browser.close();
console.log(`\nprova dialog 372: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
