// Le sezioni storiche della homepage, modificabili dal pannello (voce 44).
//
// Due metà, e servono tutte e due:
//  · il PANNELLO, con le API simulate: si verifica che cosa manda al server;
//  · la PAGINA vera, resa con un modello, su `/dev/home-sezioni-preview`: si
//    verifica che quello che il pannello manderebbe **si veda davvero**.
//
// La seconda metà esiste perché in questo progetto una funzione senza prova in
// browser è già costata tre consegne: `tsc` pulito e prove unitarie verdi non
// dicono niente su ciò che conta, cioè che premendo un pulsante succeda
// qualcosa di visibile.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const ADMIN_KEY = "imm-setup-2026";

// Il registro vero lo manda il server; qui se ne simula la forma con le due
// sezioni che servono alle prove.
const SEZIONI = [
  {
    id: "hero",
    etichetta: "Apertura",
    descrizione: "Il titolo grande e i due pulsanti.",
    campi: [
      { chiave: "hero.pill", etichetta: "Pillola", tipo: "testo", max: 80 },
      { chiave: "hero.lead", etichetta: "Frase", tipo: "paragrafo", max: 400 },
      { chiave: "hero.cta", etichetta: "Pulsante", tipo: "azione", max: 60 },
    ],
  },
  {
    id: "close",
    etichetta: "Chiusura",
    descrizione: "L'ultimo invito.",
    campi: [
      { chiave: "close.title", etichetta: "Titolo", tipo: "paragrafo", max: 200 },
    ],
  },
];

const VALORI = {
  it_it: {
    sezioni: ["hero", "close"],
    valori: {
      "hero.pill": { testo: "Studio creativo italiano · AI inclusa" },
      "hero.lead": { testo: "Crea, lavora, pubblica." },
      "hero.cta": { testo: "Crea gratis il tuo primo progetto", href: "/sign-up" },
      "close.title": { testo: "La tua prossima idea può iniziare qui." },
    },
  },
  ja_jp: {
    // In giapponese la chiusura c'è, ma per la prova si finge che manchi un
    // campo: il pannello deve dirlo invece di far scrivere nel vuoto.
    sezioni: ["hero"],
    valori: {
      "hero.pill": { testo: "ヨーロッパ発のクリエイティブスタジオ" },
      "hero.lead": { testo: "作って、働いて、公開する。" },
      "hero.cta": { testo: "無料で最初のプロジェクトを作成", href: "/sign-up" },
    },
  },
};

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1400, height: 1400 } });

let salvato = null; // l'ultimo corpo ricevuto dal finto server
let versioni = [
  { id: "v-vecchia", createdAt: "2026-08-01T10:00:00Z", stato: "pubblicata" },
];
let ripristinato = null;

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/me")) return json({ role: "superuser" });

  const lingua = url.pathname.match(/\/pages\/home\/lingua\/([a-z_]+)$/);
  if (lingua) {
    const q = VALORI[lingua[1]] ?? { sezioni: [], valori: {} };
    return json({ ok: true, lingua: lingua[1], ...q, assenti: [] });
  }

  if (/\/pages\/home\/ripristina$/.test(url.pathname)) {
    ripristinato = JSON.parse(route.request().postData() || "{}");
    return json({ ok: true, content: null });
  }

  if (/\/pages\/[a-z]+$/.test(url.pathname)) {
    if (route.request().method() === "POST") {
      salvato = JSON.parse(route.request().postData() || "{}");
      return json({ ok: true, stato: salvato.stato, content: salvato.content });
    }
    return json({
      ok: true,
      page: "home",
      label: "Homepage",
      path: "/",
      pages: [{ key: "home", label: "Homepage", path: "/" }],
      content: null,
      bozza: null,
      bozzaViva: false,
      sezioniHome: SEZIONI,
      lingue: [
        { codice: "en_us", etichetta: "Global · en-US" },
        { codice: "it_it", etichetta: "Italia · it-IT" },
        { codice: "ja_jp", etichetta: "日本 · ja-JP" },
      ],
      immagini: [
        { file: "/templates/mega-sale.png", etichetta: "Mega sale", kb: 120 },
      ],
      history: versioni,
    });
  }

  if (url.pathname.endsWith("/abuse")) {
    return json({ available: false, entries: [], counts: {}, rateLimit: null });
  }
  if (url.pathname.endsWith("/tickets/count")) return json({ ok: true, open: 0, working: 0, urgent: 0 });
  if (url.pathname.endsWith("/stats")) return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
  return json({ ok: true, data: [] });
});

try {
  // ══ PARTE 1 — IL PANNELLO ═════════════════════════════════════════════════
  await page.addInitScript((k) => localStorage.setItem("immaginia.adminKey", k), ADMIN_KEY);
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await apriBlocco(page, "admin-pages-editor");

  await page.waitForSelector('[data-testid="admin-home-sezioni"]', { timeout: 15_000 });
  pass("il pannello delle sezioni storiche compare");

  // ── I campi si aprono col testo che c'è ADESSO, non vuoti ──
  await page.selectOption('[data-testid="home-lingua"]', "it_it");
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="campo-testo-hero.pill"]')
        ?.getAttribute("placeholder")
        ?.includes("Studio creativo"),
    { timeout: 10_000 },
  );
  pass("il campo mostra il testo attuale della lingua scelta");

  const hrefAttuale = await page
    .locator('[data-testid="campo-href-hero.cta"]')
    .getAttribute("placeholder");
  check(hrefAttuale === "/sign-up", "mostra anche dove porta il pulsante adesso");

  // ── Cambiando lingua cambia il testo mostrato ──
  await page.selectOption('[data-testid="home-lingua"]', "ja_jp");
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="campo-testo-hero.pill"]')
        ?.getAttribute("placeholder")
        ?.includes("ヨーロッパ"),
    { timeout: 10_000 },
  );
  pass("cambiando lingua cambiano i testi attuali");

  check(
    (await page.locator('[data-testid="home-sezione-assente-close"]').count()) === 1,
    "dice che una sezione non esiste in quella lingua, invece di farla riscrivere",
  );

  // ── Si scrive in giapponese: deve finire SOTTO ja_jp, non altrove ──
  await page.fill('[data-testid="campo-testo-hero.pill"]', "テスト");
  await page.click('[data-testid="home-salva-bozza"]');
  await page.waitForFunction(() => !!document.querySelector('[data-testid="pages-message"]'), {
    timeout: 10_000,
  });

  check(salvato?.stato === "bozza", "«Salva bozza» manda davvero una bozza, non una pubblicazione");
  check(
    salvato?.content?.home?.testi?.ja_jp?.["hero.pill"] === "テスト",
    "la riscrittura è salvata SOTTO la lingua scelta",
  );
  check(
    !salvato?.content?.home?.testi?.it_it,
    "e NON tocca le altre lingue",
  );

  // ── Riordinare e nascondere ──
  await page.click('[data-testid="home-giu-hero"]');
  await page.click('[data-testid="home-visibile-close"]');
  await page.click('[data-testid="home-pubblica"]');
  await page.waitForFunction(
    () => document.querySelector('[data-testid="pages-message"]')?.textContent?.includes("Pubblicato"),
    { timeout: 10_000 },
  );
  check(salvato?.stato === "pubblicata", "«Pubblica» manda una pubblicazione");
  check(
    JSON.stringify(salvato?.content?.home?.ordine?.slice(0, 2)) === JSON.stringify(["benefits", "hero"]),
    "l'ordine scelto arriva al server",
  );
  check(
    salvato?.content?.home?.nascoste?.includes("close"),
    "la sezione nascosta arriva al server",
  );

  // ── Il ripristino ──
  await page.click('[data-testid="home-storia"]');
  await page.waitForSelector('[data-testid="home-ripristina-v-vecchia"]', { timeout: 5_000 });
  await page.click('[data-testid="home-ripristina-v-vecchia"]');
  await page.waitForFunction(
    () => document.querySelector('[data-testid="pages-message"]')?.textContent?.includes("ripristinata"),
    { timeout: 10_000 },
  );
  check(
    ripristinato?.versionId === "v-vecchia",
    "«Ripristina» chiede al server proprio quella versione",
  );

  // ── Su telefono ──
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(300);
  const larghezza = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    finestra: window.innerWidth,
  }));
  check(
    larghezza.documento <= larghezza.finestra + 1,
    `su telefono il pannello non sporge (${larghezza.documento} ≤ ${larghezza.finestra})`,
  );
  const altezzaCampo = await page
    .locator('[data-testid="campo-testo-hero.pill"]')
    .evaluate((el) => Number(getComputedStyle(el).fontSize.replace("px", "")));
  check(
    altezzaCampo >= 16,
    `i campi hanno testo ≥16px (${altezzaCampo}px): sotto, il telefono ingrandisce la pagina da solo`,
  );
  await page.setViewportSize({ width: 1400, height: 1400 });

  // ══ PARTE 2 — LA PAGINA VERA ══════════════════════════════════════════════
  const apri = async (modello, lingua = "it_it") => {
    const q = new URLSearchParams({ lingua, modello: JSON.stringify(modello) });
    await page.goto(`${BASE_URL}/dev/home-sezioni-preview?${q}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="home-sezioni-preview"]', { timeout: 15_000 });
  };

  // ⚠️ `textContent` e NON `innerText`, e questa riga è costata due rossi.
  // `innerText` restituisce il testo **come lo disegna il CSS**: la pillola
  // dell'apertura è `text-transform: uppercase`, quindi tornava
  // «STUDIO CREATIVO ITALIANO» e il confronto falliva mentre la pagina era
  // perfetta. Qui si verifica che cosa DICE la pagina, non come lo veste.
  const testoDi = (selettore) =>
    page.locator(selettore).evaluate((el) => el.textContent.trim());

  // ── Senza modello, la home è quella di sempre ──
  await apri({});
  const testoBase = await testoDi("main");
  check(
    testoBase.includes("Studio creativo italiano"),
    "senza riscritture la home mostra i suoi testi di sempre",
  );
  const sezioniBase = await page.$$eval("main section[data-od-id]", (n) =>
    n.map((e) => e.getAttribute("data-od-id")),
  );
  check(
    sezioniBase.join(",") === "hero,benefits,gratis,how,template,prezzi,close",
    `le sette sezioni sono al loro posto (${sezioniBase.join(",")})`,
  );

  // ── Riscrivere: si vede in pagina ──
  await apri({ testi: { it_it: { "hero.pill": "Pillola riscritta dal pannello" } } });
  const pill = await testoDi('[data-od-slot="hero.pill"]');
  check(
    pill === "Pillola riscritta dal pannello",
    `il testo riscritto si vede davvero in pagina («${pill}»)`,
  );
  check(
    (await page.locator('[data-od-slot="hero.pill"]').evaluate(
      (el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0,
    )),
    "ed è visibile, non solo presente nell'HTML",
  );

  // ── La riscrittura italiana NON compare in giapponese ──
  await apri({ testi: { it_it: { "hero.pill": "Pillola riscritta dal pannello" } } }, "ja_jp");
  const pillJa = await testoDi('[data-od-slot="hero.pill"]');
  check(
    pillJa !== "Pillola riscritta dal pannello",
    `la riscrittura italiana non arriva sulla home giapponese («${pillJa}»)`,
  );

  // ── Nascondere: la sezione sparisce dallo SCHERMO ──
  await apri({ nascoste: ["prezzi"] });
  check(
    (await page.locator('main section[data-od-id="prezzi"]').count()) === 0,
    "una sezione nascosta sparisce dalla pagina",
  );

  // ── Riordinare ──
  await apri({ ordine: ["close", "hero"] });
  const riordinate = await page.$$eval("main section[data-od-id]", (n) =>
    n.map((e) => e.getAttribute("data-od-id")),
  );
  check(riordinate[0] === "close", `la sezione spostata è la prima (${riordinate.join(",")})`);
  check(
    riordinate.length === sezioniBase.length,
    "riordinare non perde nessuna sezione",
  );
  const posizioni = await page.$$eval("main section[data-od-id]", (n) =>
    n.map((e) => e.getBoundingClientRect().top),
  );
  check(
    posizioni.every((y, i) => i === 0 || y >= posizioni[i - 1]),
    "e l'ordine è quello vero sullo schermo, non solo nell'HTML",
  );

  // ── XSS: il markup arriva come testo, e non esegue ──
  let esplosioni = 0;
  page.on("dialog", async (d) => { esplosioni += 1; await d.dismiss(); });
  await apri({
    testi: {
      it_it: {
        "close.title": '<img src=x onerror=alert(1)><script>alert(2)</script>',
      },
    },
  });
  const titoloChiusura = await testoDi('[data-od-slot="close.title"]');
  check(
    titoloChiusura.includes("<img") && titoloChiusura.includes("<script"),
    "il markup si legge come testo sullo schermo",
  );
  check(
    (await page.locator('[data-od-slot="close.title"] img, [data-od-slot="close.title"] script').count()) === 0,
    "e non è diventato un elemento del documento",
  );
  await page.waitForTimeout(500);
  check(esplosioni === 0, "nessuno script è stato eseguito");

  // ── Telefono e scrivania sulla pagina vera ──
  for (const [nome, w, h] of [["telefono", 375, 812], ["scrivania", 1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await apri({ testi: { it_it: { "hero.pill": "Prova" } }, nascoste: ["prezzi"] });
    const misure = await page.evaluate(() => ({
      documento: document.documentElement.scrollWidth,
      finestra: window.innerWidth,
    }));
    check(
      misure.documento <= misure.finestra + 1,
      `su ${nome} la home non sporge di lato (${misure.documento} ≤ ${misure.finestra})`,
    );
  }
} catch (errore) {
  fail(`eccezione: ${errore.message}`);
} finally {
  await browser.close();
}

console.log(`\n${ok.length} verdi · ${ko.length} rossi`);
if (ko.length) {
  for (const m of ko) console.log("  ❌", m);
  process.exit(1);
}
