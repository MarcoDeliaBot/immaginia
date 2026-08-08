// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO SU UN TELEFONO (2/8) — Marco: «a livello mobile l'esperienza sia
// piacevole e non adattata. ci sono orrori di visualizzazione».
//
// ── PERCHÉ QUESTA PROVA ESISTE ──
// Gli orrori erano misurabili, e infatti li ho misurati: documento largo 406px
// su uno schermo da 375 (la pagina scorreva di lato), undici comandi sotto i
// 44px, la barra delle aree su tre righe. Ma una misura fatta a mano una volta
// non protegge da niente: la prossima riga di CSS può rimetterli tutti, e il
// giorno in cui succede nessuno se ne accorge — sono difetti che non fanno
// eccezioni, non colorano un test di rosso, si vedono solo guardando.
//
// ── I TRE CONTROLLI, E PERCHÉ PROPRIO QUESTI ──
// 1. NIENTE SCORRIMENTO ORIZZONTALE. Non è estetica: una pagina più larga
//    dello schermo si trascina di lato mentre provi a scorrerla in giù, e ogni
//    tocco cade dove non volevi.
// 2. LA VOCE ATTIVA SI VEDE. La barra delle aree scorre invece di andare a
//    capo, e la ragione per cui la barra esiste è che un'area si possa mandare
//    per link. Se apro `?area=sistema` e la barra resta ferma all'inizio,
//    «Sistema» è fuori schermo e il link che doveva orientare disorienta.
//    ⚠️ Questo difetto c'è stato davvero, ed è costato tre tentativi: prima
//    `offsetLeft` (relativo all'`offsetParent`, non alla barra), poi i conti
//    giusti ma eseguiti col carattere di ripiego ancora attivo — le etichette
//    erano più strette e il numero, calcolato benissimo, valeva per una pagina
//    che mezzo secondo dopo non esisteva più.
// 3. I COMANDI SI TOCCANO. Sotto i 44px il dito sbaglia bersaglio; sotto i
//    16px di carattere, un campo di testo fa INGRANDIRE la pagina su iPhone —
//    e con la pagina ingrandita torna lo scorrimento del punto 1.
//
// Si gira su più larghezze perché i difetti hanno soglie diverse: l'ultima
// voce della barra usciva a 375 ma non a 576, e l'intestazione sbordava a 320
// e non a 375. Una larghezza sola avrebbe dichiarato «a posto» tre volte su
// quattro.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

const LARGHEZZE = [320, 375, 430];
const AREE = ["numeri", "persone", "contenuti", "moderazione", "sistema"];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const finte = (page) =>
  page.route("**/api/admin/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (path.endsWith("/me")) return json({ role: "superuser" });
    if (path.endsWith("/stats")) return json({ ok: true, users: 128, projects: 940, feedback: 12, activity: 3100, product: 44 });
    if (path.endsWith("/manage-templates"))
      return json({ ok: true, list: Array.from({ length: 4 }, (_, i) => ({
        id: `t${i}`, name: `Locandina evento aziendale primavera ${i}`, width: 1080, height: 1350,
        userId: "u1", ownerEmail: "anna@studio.it", thumbnailUrl: null,
      })) });
    if (path.endsWith("/activity"))
      return json({ ok: true, data: Array.from({ length: 6 }, (_, i) => ({
        id: `a${i}`, createdAt: "2026-08-02T10:00:00Z", action: "design.publish",
        meta: `Locandina evento aziendale primavera ${i}`, userId: `utente-lunghissimo-${i}`,
      })) });
    if (path.endsWith("/abuse"))
      return json({ available: true, entries: [], counts: { suspect: 0, watch: 0, reviewed: 0 },
        moderazione: {}, rateLimit: { store: "memoria", distributed: false, note: "" } });
    if (path.endsWith("/tickets/count")) return json({ ok: true, open: 3, working: 1, urgent: 1 });
    return json({ ok: true, data: [], list: [] });
  });

/** Larghezza del documento contro quella dello schermo. */
const larghezze = (page) =>
  page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    schermo: document.documentElement.clientWidth,
  }));

try {
  for (const larghezza of LARGHEZZE) {
    console.log(`\n— ${larghezza}px —`);
    const context = await browser.newContext({
      viewport: { width: larghezza, height: 812 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });

    // ── 1) la pagina non scorre di lato ──
    {
      const page = await context.newPage();
      await finte(page);
      await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForSelector('[data-testid="admin-templates"]', { timeout: 30_000 });
      // Il carattere self-hosted arriva dopo il primo disegno e sposta tutto:
      // misurare prima vorrebbe dire misurare una pagina che non esiste più.
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(400);

      const chiuso = await larghezze(page);
      check(
        chiuso.documento <= chiuso.schermo,
        `col pannello chiuso il documento sta nello schermo (${chiuso.documento}/${chiuso.schermo})`,
      );

      // ── e non scorre nemmeno con un blocco APERTO ──
      // Il contenuto richiuso è quello che nessuno guarda mentre scrive il CSS:
      // è lì che uno sbordo sopravvive più a lungo.
      await apriBlocco(page, "admin-templates", 20_000);
      await page.waitForSelector('[data-testid="tpl-item"]', { state: "visible", timeout: 10_000 });
      const aperto = await larghezze(page);
      check(
        aperto.documento <= aperto.schermo,
        `e nemmeno con «Gestione template» aperto (${aperto.documento}/${aperto.schermo})`,
      );

      // ── 3) i comandi si toccano ──
      const piccoli = await page.evaluate(() =>
        [...document.querySelectorAll("button, a, summary, select")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.height < 44;
          })
          .slice(0, 6)
          .map((el) => `«${(el.textContent || "").trim().slice(0, 20)}» ${Math.round(el.getBoundingClientRect().height)}px`),
      );
      check(piccoli.length === 0, `nessun comando sotto i 44px${piccoli.length ? " → " + piccoli.join(", ") : ""}`);

      // Un campo di testo sotto i 16px fa ingrandire la pagina su iPhone, e la
      // pagina ingrandita si trascina di lato: è il punto 1 che rientra dalla
      // finestra. Si guarda il carattere CALCOLATO, non la classe scritta.
      const minuti = await page.evaluate(() =>
        [...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]), textarea, select")]
          .filter((el) => el.getBoundingClientRect().width > 0)
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
          .slice(0, 6)
          .map((el) => `${el.tagName.toLowerCase()}[${el.getAttribute("data-testid") || el.getAttribute("placeholder") || "?"}] ${getComputedStyle(el).fontSize}`),
      );
      check(minuti.length === 0, `nessun campo sotto i 16px (iPhone ingrandirebbe)${minuti.length ? " → " + minuti.join(", ") : ""}`);
      await page.close();
    }

    // -- 2) arrivando da un link si sa DOVE SI E', e la voce si raggiunge --
    // RISCRITTO L'8/8, col guscio nuovo. La versione di prima confrontava la
    // voce attiva col riquadro DELLA BARRA, non con lo schermo: con la rotaia
    // diventata un cassetto fuori campo sarebbe rimasta VERDE mentre la
    // navigazione era invisibile. Una prova che passa per il motivo sbagliato
    // e' peggio di una che manca.
    // Adesso pretende le due meta' della stessa garanzia:
    //   (a) a cassetto CHIUSO la testata dice in che area sei;
    //   (b) aprendo il cassetto la voce attiva si vede DENTRO LO SCHERMO.
    for (const area of AREE) {
      const page = await context.newPage();
      await finte(page);
      await page.goto(`${BASE_URL}/admin?area=${area}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForSelector('[data-testid="admin-sidebar"]', { timeout: 30_000 });
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(400);

      const etichetta = await page.evaluate(() => {
        const e = document.querySelector('[data-testid="admin-area-attiva"]');
        if (!e) return { testo: "ASSENTE", visibile: false };
        const r = e.getBoundingClientRect();
        return {
          testo: e.textContent.trim(),
          visibile:
            getComputedStyle(e).display !== "none" && r.width > 0 && r.right <= innerWidth + 1,
        };
      });
      check(etichetta.visibile, `?area=${area} -> la testata dice «${etichetta.testo}»`);

      await page.click('[data-testid="admin-hamburger"]');
      await page.waitForTimeout(320); // la transizione del cassetto e' 220ms
      const esito = await page.evaluate(() => {
        const voce = document.querySelector('[data-attiva="1"]');
        if (!voce) return { voce: "NESSUNA", dentro: false };
        const v = voce.getBoundingClientRect();
        return {
          voce: voce.textContent.trim(),
          // dentro lo SCHERMO, non dentro la barra: 1px di tolleranza perche'
          // le misure sono frazionarie.
          dentro: v.left >= -1 && v.right <= innerWidth + 1 && v.top >= -1 && v.bottom <= innerHeight + 1,
        };
      });
      check(esito.dentro, `?area=${area} -> col cassetto aperto «${esito.voce}» si vede sullo schermo`);
      await page.close();
    }

    await context.close();
  }
} catch (e) {
  fail(`eccezione: ${e.message}`);
} finally {
  await browser.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exit(1);
}
