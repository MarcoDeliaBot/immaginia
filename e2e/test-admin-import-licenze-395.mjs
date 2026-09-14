import { chromium } from "playwright";

import { BASE_URL, launchOptions, scattoDiagnostico } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 395 (voce 296-r): LA CONSOLE «IMPORT CON LICENZA» GUARDATA NEL BROWSER.
//
// La corsa è sulla preview /dev/import-licenze-preview: quella che si salta
// è la sessione e il database (idioma delle preview /dev) — la VISTA che si
// prova è la stessa che monta la console vera, filtro compreso.
//
//   · le tre sorgenti del sorvegliante (yft, elementor, gutenberg) compaiono;
//   · filtrare per fonte «yft» lascia UNA riga, con la licenza MIT visibile;
//   · svuotato il filtro tornano tutte; nessuna corrispondenza → vuoto onesto.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await context.newPage();

await pg.goto(`${BASE_URL}/dev/import-licenze-preview`, {
  waitUntil: "networkidle",
  timeout: 60_000,
});
await pg.waitForSelector('[data-testid="import-licenze-tabella"]', { timeout: 20_000 });
// il primo gesto deve trovare React IDRATATO: senza gli handler del client il
// filtro non scrive lo stato, e la prova verrebbe verde per il motivo sbagliato
const idratato = await pg
  .waitForFunction(
    () => {
      const ingresso = document.querySelector('[data-testid="import-licenze-filtro"]');
      return ingresso instanceof HTMLInputElement && ingresso.value === "";
    },
    undefined,
    { timeout: 15_000 },
  )
  .then(() => true)
  .catch(() => false);

const righe = () => pg.locator('[data-testid="import-licenze-riga"]').count();
check((await righe()) === 3, `le tre import del sorvegliante compaiono (${await righe()})`);

// ── filtrare per fonte: «yft» lascia una riga sola ──
await pg.locator('[data-testid="import-licenze-filtro"]').fill("yft");
const unaRiga = await pg
  .waitForFunction(() => document.querySelectorAll('[data-testid="import-licenze-riga"]').length === 1, undefined, { timeout: 5_000 })
  .then(() => true)
  .catch(() => false);
check(idratato && unaRiga, `il filtro «yft» lascia una riga, su client idratato (${await righe()})`);

// e la LICENZA si vede: la cella della riga visibile dice MIT
const licenza = await pg.locator('[data-testid="import-licenze-licenza"]').first().innerText();
check(licenza.trim() === "MIT", `la licenza della riga filtrata si vede («${licenza}»)`);

// anche il nome del template e l'URL restano leggibili
const urlVisibile = await pg.locator('[data-testid="import-licenze-riga"] a').first().innerText();
check(urlVisibile.includes("cartello.yft"), `l'URL dell'originale si vede («${urlVisibile}»)`);

await scattoDiagnostico(pg, { path: "/home/immaginia/prove/395/filtro-yft-1440.png" });

// ── svuotato il filtro tornano tutte ──
await pg.locator('[data-testid="import-licenze-filtro"]').fill("");
await pg.waitForTimeout(200);
check((await righe()) === 3, `svuotato il filtro tornano tutte (${await righe()})`);

// ── nessuna corrispondenza → vuoto onesto, con il messaggio ──
await pg.locator('[data-testid="import-licenze-filtro"]').fill("canva");
await pg.waitForTimeout(200);
check((await righe()) === 0, "nessuna corrispondenza: zero righe");
check(
  (await pg.locator('[data-testid="import-licenze-vuoto"]').count()) === 1,
  "il vuoto lo dice, non lo tace",
);

// la vista è client: il conteggio «N di M» dice la verità
await pg.locator('[data-testid="import-licenze-filtro"]').fill("elementor");
await pg.waitForTimeout(200);
const conteggio = await pg.locator('[data-testid="import-licenze-conteggio"]').innerText();
check(conteggio.includes("1 di 3"), `il conteggio dice la verità («${conteggio}»)`);

await scattoDiagnostico(pg, { path: "/home/immaginia/prove/395/filtro-elementor-1440.png" });

await browser.close();
console.log(`E2E 395: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
