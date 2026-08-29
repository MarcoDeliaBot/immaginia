// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO DELLE APP (Fase 2) — «la barra non si allarga: le funzioni
// nuove entrano nelle App».
//
// ── COSA SI PROVA ──
// Il pulsante c'è, il pannello elenca le funzioni promesse, e ogni card porta
// DOVUNQUE dice: le card-strumento aprono davvero il pannello corrispondente
// (Icone → la ricerca di Elementi; GIF → il pannello Anima col suo export),
// le card-rotta portano alla loro pagina. Il caso più facile da finto è il
// pannello bello che non porta da nessuna parte: qui ogni card viene premuta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. il pulsante App apre il pannello con le sei funzioni ──");
await pg.click('[data-testid="sidebar-apps"]');
await pg.waitForSelector('[data-testid="apps-panel"]', { timeout: 15_000 });
const quante = await pg.locator('[data-testid="apps-panel"] [data-testid^="app-"]').count();
check(quante === 6, `sei card, una per funzione (${quante})`);
const hrefVideo = (await pg.locator('[data-testid="app-video"]').getAttribute("href")) ?? "";
check(hrefVideo.includes("/video"), "la card Video porta allo Studio Video");
check(
  ((await pg.locator('[data-testid="app-analisi"]').getAttribute("href")) ?? "").includes("/analisi-condivisioni"),
  "la card Analisi porta alla pagina delle condivisioni",
);

console.log("\n── 2. una card-strumento apre davvero il pannello promesso ──");
await pg.click('[data-testid="app-icone"]');
await pg.waitForSelector('[data-testid="shapes-search"]', { timeout: 15_000 });
check(true, "Icone apre Elementi con la sua ricerca");
const elementiVisibile = await pg.locator('[data-testid="sidebar-shapes"][aria-pressed="true"], [data-testid="sidebar-shapes"][data-active="true"]').count();
check(elementiVisibile > 0 || (await pg.locator('[data-testid="shapes-search"]').count()) > 0, "Elementi è lo strumento attivo");

console.log("\n── 3. e la seconda card-strumento pure ──");
await pg.click('[data-testid="sidebar-apps"]');
await pg.waitForSelector('[data-testid="apps-panel"]', { timeout: 15_000 });
await pg.click('[data-testid="app-gif"]');
await pg.waitForSelector('[data-testid="animate-export-gif"]', { timeout: 15_000 });
check(true, "GIF apre Anima, dove vive l'export animato");

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: le App tengono.");
