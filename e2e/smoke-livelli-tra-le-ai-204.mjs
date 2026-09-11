import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 204 (voce 306, il resto della 340): «Livelli magici» sta tra le
// funzioni AI col nome giusto e la serratura a vista.
//
// ── LE DOMANDE (misurate, non ragionate) ──
//   1. La voce del menu AI porta il nome del pannello che apre: il testo della
//      voce CONTIENE il testo del titolo del pannello (letto dal DOM dopo il
//      clic: stesso `t("magicLayers.title")` da entrambe le parti, in
//      qualunque lingua parta la demo).
//   2. FREE: il clic mostra la serratura (`magic-layers-locked`) e il contatore
//      di `/api/livelli` resta a 0 — la funzione non chiama il server.
//   3. PRO: il clic mostra `magic-layers-select` (chiede un'immagine) e la
//      serratura non c'è.
//
// ── CONTROLLI POSITIVI (una prova che vede tutto verde sempre non prova) ──
//   · serratura: con `piano: "pro"` la lettura «locked visibile» arrossisce
//     (misurato: 0), con `free` passa (misurato: 1). Entrambi gli esiti sotto.
//   · contatore: PRIMA del gesto la pagina ha già chiamato almeno una rotta
//     `/api/**` (la quota): un contatore che segna 0 dappertutto è rotto.
//
// ⚠️ Il clic cambia `activeTool`: il menu AI viene sostituito dal pannello —
// il testo della voce si legge PRIMA del clic, gli screenshot del menu anche.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (dati) => (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(dati),
  });

const QUOTA = (piano) => ({
  data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano },
});

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });

const apriMenuAi = async (piano) => {
  const pg = await context.newPage();
  const stato = { chiamateLivelli: 0, chiamateApiPrimaDelGesto: 0 };
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.route("**/api/admin/me**", json({ role: "user" }));
  await pg.route("**/api/quota-ai", json(QUOTA(piano)));
  await pg.route("**/api/livelli**", (route) => {
    stato.chiamateLivelli += 1;
    return route.fulfill({ status: 500, contentType: "application/json", body: "{}" });
  });
  pg.on("request", (r) => {
    if (r.url().includes("/api/")) stato.chiamateApiPrimaDelGesto += 1;
  });

  await pg.goto(`${BASE_URL}/demo?strumento=ai`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 60_000,
  });
  const voce = pg.locator('[data-testid="ai-entra-livelli"]');
  await voce.waitFor({ state: "visible", timeout: 20_000 });
  const testoVoce = ((await voce.textContent()) ?? "").trim();
  return { pg, voce, stato, testoVoce };
};

// ── SCENA FREE ──
{
  const { pg, voce, stato, testoVoce } = await apriMenuAi("free");
  check(testoVoce.length > 0, `free: la voce è nel menu («${testoVoce.slice(0, 50)}…»)`);

  // schermate del menu AI con la voce e il segno Pro (chiaro e scuro),
  // prima del clic: il clic sostituisce il menu con il pannello.
  await voce.scrollIntoViewIfNeeded();
  await pg.screenshot({ path: "/home/immaginia/prove/204/menu-ai-chiaro.png" });
  await pg.evaluate(() => document.documentElement.classList.add("dark"));
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: "/home/immaginia/prove/204/menu-ai-scuro.png" });
  await pg.evaluate(() => document.documentElement.classList.remove("dark"));
  await pg.waitForTimeout(300);
  console.log("  · schermate del menu scattate (chiaro e scuro)");

  await voce.click();
  await pg.waitForSelector('[data-testid="magic-layers-locked"]', { timeout: 20_000 });
  check(true, "free: il clic mostra la serratura (magic-layers-locked)");

  const titoloPannello = await pg.evaluate(() => {
    const header = document.querySelector("aside [data-tool-sidebar-header] p");
    return header ? header.textContent?.trim() ?? "" : "";
  });
  check(titoloPannello.length > 0, `free: il titolo del pannello si legge dal DOM («${titoloPannello}»)`);

  check(
    testoVoce.includes(titoloPannello),
    `free: il testo della voce contiene il titolo del pannello (voce: «${testoVoce.slice(0, 40)}…» ⊇ «${titoloPannello}»)`,
  );

  check(stato.chiamateLivelli === 0, `free: il contatore di /api/livelli è 0 (${stato.chiamateLivelli})`);
  check(
    stato.chiamateApiPrimaDelGesto >= 1,
    `free: CONTROLLO POSITIVO contatore — prima del gesto la pagina ha già chiamato /api/** (${stato.chiamateApiPrimaDelGesto} volte)`,
  );
  await pg.close();
}

// ── SCENA PRO ──
{
  const { pg, voce, stato } = await apriMenuAi("pro");
  await voce.click();
  await pg.waitForSelector('[data-testid="magic-layers-select"]', { timeout: 20_000 });
  check(true, "pro: il clic mostra il pannello vero che chiede un'immagine (magic-layers-select)");

  const locked = await pg.locator('[data-testid="magic-layers-locked"]').count();
  check(locked === 0, `pro: CONTROLLO POSITIVO serratura — con il piano pro la serratura NON c'è (${locked})`);
  check(stato.chiamateLivelli === 0, `pro: nessuna chiamata a /api/livelli senza azione (${stato.chiamateLivelli})`);
  await pg.close();
}

await browser.close();
console.log(`SMOKE 204: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
