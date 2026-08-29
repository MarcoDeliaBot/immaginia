// ─────────────────────────────────────────────────────────────────────────────
// IL CATALOGO LUNGO DI RETE (censimento bucket 1, docs/RICERCA-APPS.md) —
// Iconify accanto alla libreria locale nel pannello Elementi.
//
// ── PERCHÉ QUESTA PROVA NON CHIAMA VERAMENTE api.iconify.design ──
// La rete vera rende la prova ostaggio del wifi di chi la esegue: una suite
// che diventa rossa perché il CDN non risponde non protegge niente. Qui l'API
// viene IMITATA con `page.route`: la ricerca torna tre id di prova (uno con
// prefisso FUORI dalla tabella permissiva, per provare che il filtro locale
// lo scarta) e l'SVG è un quadrato. Ciò che si prova è il nostro contratto:
// interrogare con i prefissi giusti, filtrare, inserire un gruppo vettoriale,
// dichiarare le licenze — e ZITTIRSI se la rete manca.
//
// ── ⚠️ NIENTE PAROLE TRADOTTE NELLE ASSERZIONI ──
// Stessa regola di `smoke-icone-libreria.mjs`: si aggancia a `data-testid`
// e ai token SPDX (nomi propri, non traduzioni). Le frasi del pannello sono
// fatte per cambiare lingua; i testid no.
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

/** Apre lo Studio senza account, pannello Elementi in vista. */
const apriElementi = async (viewport) => {
  const ctx = await browser.newContext({ viewport });
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  const bottone = pg.locator('[data-testid="sidebar-shapes"]');
  if (await bottone.count()) await bottone.click();
  await pg.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  return { ctx, pg, errori };
};

/** Imetta una parola nel campo ricerca (stessa manovra della suite gemella). */
const cerca = async (pg, parola) => {
  await pg.fill('[data-testid="shapes-search"]', "");
  await pg.fill('[data-testid="shapes-search"]', parola);
};

// ── l'imitazione dell'API ────────────────────────────────────────────────────
// Tre id «nuvola-di-prova»: mdi e ph SONO nella tabella permissiva, fa NON
// c'è (è OFL, scartata a monte dal generatore della tabella). L'API vera non
// restituirebbe mai `fa:` — ma il filtro del client è il guardiano vero, e
// un guardiano si prova mandandogli contro ciò che dovrebbe respingere.
const ID_PROVA = [
  "mdi:nuvola-di-prova",
  "ph:nuvola-di-prova",
  "mdi:nuvola-doppia",
  "openmoji:nuvola-di-prova",
];
const SVG_PROVA =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
  '<path fill="#1A1533" d="M4 4h16v16H4z"/></svg>';
// La MAGGIORANZA delle icone Iconify ha UN solo tracciato: fabric lo lascia
// `path` (gruppo solo con piu` elementi). Il mock doppio prova la strada
// del gruppo, quella singola la strada comune.
const SVG_PROVA_DOPPIA =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
  '<path fill="#1A1533" d="M4 4h7v7H4z"/><path fill="#1A1533" d="M13 13h7v7h-7z"/></svg>';
let urlRicerca = "";

const imitaRete = async (pg) => {
  await pg.route("**/api.iconify.design/search*", (route) => {
    urlRicerca = route.request().url();
    return route.fulfill({ json: { icons: ID_PROVA, total: ID_PROVA.length } });
  });
  await pg.route("**/api.iconify.design/*/nuvola-di-prova.svg*", (route) =>
    route.fulfill({ body: SVG_PROVA, contentType: "image/svg+xml" }),
  );
  await pg.route("**/api.iconify.design/*/nuvola-doppia.svg*", (route) =>
    route.fulfill({ body: SVG_PROVA_DOPPIA, contentType: "image/svg+xml" }),
  );
};

console.log("\n── 1. la sezione di rete appare, con i soli prefissi ammessi ──");
{
  const { ctx, pg } = await apriElementi({ width: 1500, height: 1000 });
  await imitaRete(pg);
  await cerca(pg, "nuvola");
  // Voce 246: i risultati di rete stanno nella TAB Iconify — la libreria
  // locale resta la prima, come da contratto della barra.
  await pg.click('[data-testid="icone-tab-iconify"]');
  await pg.waitForSelector('[data-testid="iconify-section"]', { timeout: 15_000 });
  const quante = await pg.locator('[data-testid="iconify-icon"]').count();
  check(quante === 3, `le icone mostrate sono 3, non 4: il prefisso estraneo è filtrato (${quante})`);
  check(
    urlRicerca.includes("prefixes=") && urlRicerca.includes("mdi"),
    "la ricerca porta l'elenco dei prefissi ammessi nell'URL",
  );
  check(
    (urlRicerca.match(/prefixes=/) ? urlRicerca.split("prefixes=")[1] : "").includes("tabler"),
    "l'elenco dei prefissi è quello della tabella (tabler dentro, openmoji fuori)",
  );
  check(
    await pg.locator('[data-testid="iconify-licenses"]').count() === 1,
    "la nota licenze è in vista accanto ai risultati",
  );
  await ctx.close();
}

console.log("\n── 2. ⚠️ un'icona di rete DIVENTA un oggetto vettoriale sul foglio ──");
{
  const { ctx, pg } = await apriElementi({ width: 1500, height: 1000 });
  await imitaRete(pg);
  await cerca(pg, "nuvola");
  // Voce 246: i risultati di rete stanno nella TAB Iconify — la libreria
  // locale resta la prima, come da contratto della barra.
  await pg.click('[data-testid="icone-tab-iconify"]');
  await pg.waitForSelector('[data-testid="iconify-icon"]', { timeout: 15_000 });
  const prima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.locator('[data-testid="iconify-icon"]').first().click();
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    prima,
    { timeout: 15_000 },
  );
  const nato = await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().at(-1);
    return { tipo: o.type, figli: o.type === "group" ? o.getObjects().length : 0, nome: o.name };
  });
  // ⚠️ GRUPPO O TRACCIATO, NON UN'IMMAGINE. La maggioranza delle icone
  // Iconify ha un solo `path`: fabric lo inserisce come oggetto `path`
  // (il gruppo arriva solo con piu` elementi). In entrambi i casi e`
  // vettoriale, colorabile, rinominato — l'antiobiettivo era `image`.
  check(
    nato.tipo === "group" || nato.tipo === "path",
    `è un oggetto vettoriale, non un'immagine (${nato.tipo})`,
  );
  if (nato.tipo === "group") {
    check(nato.figli > 0, `e ha ${nato.figli} tracciati dentro`);
  }
  check(nato.nome === "icon", `nasce con il nome «icon» come le altre icone (${nato.nome})`);

  // E la strada del GRUPPO: l'icona a due tracciati (terza nella griglia)
  await pg.locator('[data-testid="iconify-icon"]').nth(2).click();
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    prima + 1,
    { timeout: 15_000 },
  );
  const gruppetto = await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().at(-1);
    return { tipo: o.type, figli: o.type === "group" ? o.getObjects().length : 0 };
  });
  check(
    gruppetto.tipo === "group" && gruppetto.figli === 2,
    `un SVG a due tracciati diventa un gruppo di 2 (${gruppetto.tipo}:${gruppetto.figli})`,
  );
  await ctx.close();
}

console.log("\n── 3. la nota licenze è un ELENCO con token SPDX, non una frase ──");
{
  const { ctx, pg } = await apriElementi({ width: 1500, height: 1000 });
  await imitaRete(pg);
  await cerca(pg, "nuvola");
  // Voce 246: i risultati di rete stanno nella TAB Iconify — la libreria
  // locale resta la prima, come da contratto della barra.
  await pg.click('[data-testid="icone-tab-iconify"]');
  await pg.waitForSelector('[data-testid="iconify-licenses"]', { timeout: 15_000 });
  const nota = pg.locator('[data-testid="iconify-licenses"]');
  const testo = (await nota.textContent()) ?? "";
  check((await nota.getAttribute("role")) === "note", "ha il ruolo di nota");
  check(((await nota.getAttribute("aria-label")) ?? "").trim().length > 0, "ha un nome accessibile");
  for (const token of ["MIT", "Apache-2.0", "CC0-1.0", "ISC", "OFL-1.1"]) {
    check(testo.includes(token), `dichiara il token SPDX «${token}»`);
  }
  await ctx.close();
}

console.log("\n── 4. ⚠️ senza rete: la sezione ZITTISCE, la libreria locale resta ──");
{
  const { ctx, pg, errori } = await apriElementi({ width: 1500, height: 1000 });
  // la rete verso Iconify non risponde (abortito: è il fuori-rete più severo)
  await pg.route("**/api.iconify.design/**", (route) => route.abort());
  await cerca(pg, "cloud");
  // la libreria LOCALE (pacchetti npm) deve rispondere lei, senza se e senza ma
  await pg
    .waitForFunction(
      () => document.querySelectorAll('[data-testid="lib-icon"]').length > 0,
      { timeout: 30_000 },
    )
    .catch(() => {});
  const locali = await pg.locator('[data-testid="lib-icon"]').count();
  check(locali > 0, `la libreria locale trova icone anche senza rete (${locali})`);
  await pg.waitForTimeout(1_500);
  const sezione = await pg.locator('[data-testid="iconify-section"]').count();
  check(sezione === 0, "la sezione di rete non compare: degrado previsto, non difetto");
  check(errori.length === 0, `nessun pageerror mentre la rete manca (${errori.join(" | ")})`);
  await ctx.close();
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: il catalogo lungo tiene.");
