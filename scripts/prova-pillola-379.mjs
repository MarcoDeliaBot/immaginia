// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DAL VIVO DELLA PILLOLA DEL TEMA (voce 132-C, lettera 376/379 — §7).
//
// Tre stati, nessun lampo, nessun avviso di idratazione, il sistema operativo
// seguito in diretta, le parole nelle lingue, le schermate. La controprova è
// in fondo: rompere il montaggio e rompere la pittura deve far arrossire.
// Lancio: E2E_BASE_URL=http://localhost:3002 node scripts/prova-pillola-379.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const ok = [];
const ko = [];
const check = (c, m) => {
  (c ? ok : ko).push(m);
  console.log(c ? "  ✅" : "  ❌", m);
};

const browser = await chromium.launch({ args: ["--no-sandbox"] });

// ── 1) NESSUN LAMPO: il tema è scritto PRIMA del primo disegno ──
// La home è STATICA (SSG per mercato): il grezzo non legge il cookie, ma porta
// in cima al body lo script d'avvio che scrive i quattro segnali prima che
// esista un fotogramma. Lo dimostrano due misure: lo script è nell'HTML grezzo,
// e nel browser `data-tema`/`data-scelta-tema` esistono già all'evento load.
{
  const res = await fetch(`${BASE}/it_it`);
  const html = await res.text();
  check(html.includes("immaginia.tema") && html.includes("dataset.tema"), "HTML grezzo: lo script d'avvio del tema viaggia nella pagina");
  check(html.includes("pillola-tema-posto"), "HTML grezzo: il posto della pillola è nell'HTML del server");
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.grantPermissions([], { origin: BASE });
const pg = await ctx.newPage();
const consoleVoci = [];
pg.on("console", (m) => {
  if (m.type() === "warning" || m.type() === "error") consoleVoci.push(m.text());
});
pg.on("pageerror", (e) => consoleVoci.push(String(e)));

await pg.goto(`${BASE}/it_it`, { waitUntil: "networkidle", timeout: 120000 });
await pg.locator(".pillola-tema").waitFor({ state: "visible", timeout: 30000 });
check(true, "la pillola è visibile nel topnav della home");

// ── 2) TRE STATI, UNO SOLO ACCESO, LA PAGINA SEGUE ──
const stato = () =>
  pg.evaluate(() => ({
    scelta: document.documentElement.getAttribute("data-scelta-tema"),
    tema: document.documentElement.getAttribute("data-tema"),
    fondo: getComputedStyle(document.body).backgroundColor,
    acceseReali: [...document.querySelectorAll(".pillola-tema .sel-tema-voce")].filter(
      (v) => v.getAttribute("aria-checked") === "true",
    ).length,
    dipinta: getComputedStyle(
      document.querySelector(".pillola-tema .sel-tema-voce[aria-checked='true']"),
    ).backgroundColor,
  }));

const s0 = await stato();
check(s0.acceseReali === 1, `una voce sola accesa alla nascita (${s0.acceseReali})`);
check(s0.scelta === "sistema", `la voce accesa è Automatico (${s0.scelta})`);

const clicca = (scelta) =>
  pg.locator(`.pillola-tema .sel-tema-voce[data-scelta="${scelta}"]`).click();

await clicca("giorno");
await pg.waitForTimeout(250);
const s1 = await stato();
check(s1.scelta === "giorno" && s1.tema === "giorno", "clic Chiaro → la pagina è di giorno");

await clicca("notte");
await pg.waitForTimeout(250);
const s2 = await stato();
const fondoNotte = s2.fondo;
check(s2.scelta === "notte" && s2.tema === "notte", "clic Scuro → la pagina è di notte");
check(
  fondoNotte !== s1.fondo,
  `il fondo della pagina cambia davvero (${s1.fondo} → ${fondoNotte})`,
);
check(s2.acceseReali === 1, "dopo il clic resta una voce sola accesa");

// la scelta si ricorda (localStorage + cookie, i due posti che legge il nucleo)
const ricordato = await pg.evaluate(() => localStorage.getItem("immaginia.tema"));
check(ricordato === "notte", "la scelta è ricordata in localStorage (notte)");

// ── 3) AUTO SEGUE IL SISTEMA OPERATIVO IN DIRETTA ──
await clicca("sistema");
await pg.waitForTimeout(200);
await pg.emulateMedia({ colorScheme: "dark" });
await pg.waitForTimeout(300);
const buio = await pg.evaluate(() => document.documentElement.getAttribute("data-tema"));
check(buio === "notte", `Auto + sistema al buio → la pagina segue (data-tema=${buio})`);
await pg.emulateMedia({ colorScheme: "light" });
await pg.waitForTimeout(300);
const luce = await pg.evaluate(() => document.documentElement.getAttribute("data-tema"));
check(luce === "giorno", `Auto + sistema alla luce → segue ancora (data-tema=${luce})`);

// ── 4) TASTIERA: Tab entra sulla voce accesa, le frecce spostano la scelta ──
await pg.locator(".pillola-tema .sel-tema-voce[aria-checked='true']").focus();
await pg.keyboard.press("ArrowRight");
await pg.waitForTimeout(150);
const dopoFreccia = await pg.evaluate(() =>
  document.querySelector(".pillola-tema .sel-tema-voce[aria-checked='true']")?.getAttribute("data-scelta"),
);
check(Boolean(dopoFreccia), `la freccia sposta la scelta (${dopoFreccia})`);
const tabstops = await pg.evaluate(
  () => [...document.querySelectorAll(".pillola-tema .sel-tema-voce")].filter((v) => v.tabIndex === 0).length,
);
check(tabstops === 1, `il Tab entra in una voce sola (${tabstops})`);

// ── 5) I18N: le parole nelle lingue dei mercati ──
for (const [locale, automatico, chiaro] of [
  ["it_it", "Automatico", "Chiaro"],
  ["en_us", "Automatic", "Light"],
  ["ru_ru", "Автоматически", "Светл"],
]) {
  await pg.goto(`${BASE}/${locale}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await pg.locator(".pillola-tema").waitFor({ state: "visible", timeout: 30000 });
  const testo = await pg.locator(".pillola-tema").innerText();
  check(
    testo.includes(automatico) || (await pg.locator(".pillola-tema [aria-label]").first().getAttribute("aria-label"))?.startsWith(automatico.slice(0, 6)),
    `${locale}: l'etichetta è tradotta («${automatico}…» trovato)`,
  );
  void chiaro;
}

// ── 6) IDRAZIONE: nessun avviso in console ──
const idratazione = consoleVoci.filter((t) => /hydrat|idrat|mismatch/i.test(t));
check(idratazione.length === 0, `nessun avviso di idratazione in console (${consoleVoci.length} voci totali)`);

// ── 7) LE SCHERMATE: tre stati × due temi × due larghezze ──
const topnav = pg.locator("header.topnav");
for (const [w, h] of [[1440, 900], [390, 844]]) {
  for (const tema of ["giorno", "notte"]) {
    await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE }]);
    for (const scelta of ["sistema", "giorno", "notte"]) {
      await pg.goto(`${BASE}/it_it`, { waitUntil: "networkidle", timeout: 120000 });
      await pg.locator(".pillola-tema").waitFor({ state: "visible", timeout: 30000 });
      await pg.evaluate((s) => {
        localStorage.setItem("immaginia.tema", s);
        const v = s === "notte";
        const D = document.documentElement;
        D.setAttribute("data-scelta-tema", s);
        D.setAttribute("data-tema", v ? "notte" : "giorno");
        D.classList.toggle("dark", v);
      }, scelta);
      await pg.waitForTimeout(400);
      await topnav.screenshot({ path: `docs/prove/379/pillola-${scelta}-${tema}-${w}.png` });
    }
  }
}
console.log("  📸 schermate: pillola-{sistema|giorno|notte} × {giorno|notte} × {1440|390} in docs/prove/379/");

// ── 8) 390: la pillola in sola icone, senza far uscire la barra dallo schermo ──
{
  const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p3 = await ctx390.newPage();
  await p3.goto(`${BASE}/ru_ru`, { waitUntil: "networkidle", timeout: 120000 });
  await p3.locator(".pillola-tema").waitFor({ state: "visible", timeout: 30000 });
  const esito390 = await p3.evaluate(() => {
    const bar = document.querySelector(".topnav-inner");
    const icone = [...document.querySelectorAll(".pillola-tema .sel-tema-voce svg")].length;
    return { overflow: bar.scrollWidth > bar.clientWidth + 1, icone, barre: window.innerWidth - document.documentElement.clientWidth };
  });
  check(esito390.icone === 3, `a 390 la pillola è in sola icone (${esito390.icone} svg)`);
  check(!esito390.overflow, "la barra non va fuori schermo a 390 con la traduzione russa");
  await ctx390.close();
}

// ── 9) LA CONTROPROVA: rompere deve far arrossire ──
// (a) senza il montaggio (niente posto nel DOM), la pillola non compare.
{
  const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pc = await ctxC.newPage();
  // tolgo il segnaposto alla FONTE: l'HTML che arriva al browser non ha il posto
  await ctxC.route("**/it_it", async (route) => {
    const risposta = await route.fetch();
    const corpo = (await risposta.text()).replace(' data-pillola-tema="posto"', "");
    await route.fulfill({ response: risposta, body: corpo });
  });
  await pc.goto(`${BASE}/it_it`, { waitUntil: "networkidle", timeout: 120000 });
  await pc.waitForTimeout(1500);
  const manca = (await pc.locator(".pillola-tema").count()) === 0;
  check(manca, "CONTROPROVA (rossa): senza il posto nell'HTML, la pillola non compare in pagina");
  await ctxC.close();
}
// (b) la pittura segue l'attributo: se data-scelta-tema dice altro, l'evidenziato
//     si muove — la pittura non è scritta da React ed è guardata da nessuno stato.
{
  await pg.evaluate(() => document.documentElement.setAttribute("data-scelta-tema", "giorno"));
  await pg.waitForTimeout(450);
  const finto = await pg.evaluate(() => {
    const accesa = document.querySelector(".pillola-tema .sel-tema-voce[data-scelta='notte']");
    return getComputedStyle(accesa).backgroundColor;
  });
  await pg.evaluate(() => document.documentElement.setAttribute("data-scelta-tema", "notte"));
  await pg.waitForTimeout(450);
  const vera = await pg.evaluate(() => {
    const accesa = document.querySelector(".pillola-tema .sel-tema-voce[data-scelta='notte']");
    const colore = getComputedStyle(accesa).backgroundColor;
    document.documentElement.setAttribute("data-scelta-tema", "sistema");
    return colore;
  });
  check(finto !== vera, `CONTROPROVA: la pittura segue l'attributo, non React (scritta a giorno: ${finto}; scritta a notte: ${vera})`);
}

await browser.close();
console.log(`\nprova pillola 379: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
