// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA AI DELL'EDITOR SI ACCODA, POI SI RITIRA (23/8/2026).
//
// ── IL FATTO ──
// Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore,
// sempre con `504 FUNCTION_INVOCATION_TIMEOUT` a 60,1 secondi: il muro è
// `maxDuration = 60`, e dentro una sola chiamata dovevano starci invio, attesa,
// scaricamento, misura, conservazione e risposta. Il 23 agosto
// `/genera-immagini` è passata a due chiamate. La barra AI dell'editor no: su
// quella superficie il muro c'era ancora tutto, e nessuna prova se ne accorgeva.
//
// ── PERCHÉ QUESTA PROVA È NEL BROWSER E NON FRA GLI UNITARI ──
// Perché la domanda è sull'EFFETTO, e le domande sull'effetto non si fanno al
// sorgente. `tests/barra-ai-due-fasi.test.ts` verifica il tetto dell'attesa e
// quali rotte il programma nomina; qui si guarda che premendo il pulsante
// succeda davvero qualcosa di visibile — la regola scritta in `CLAUDE.md` e già
// pagata tre volte col timbro clone: «tsc pulito, unitari verdi» non dice
// niente su ciò che conta.
//
// ── LE TRE DOMANDE ──
//   1. SI ACCODA: la prima chiamata è l'accodamento, non la rotta unica.
//   2. SI RITIRA: la seconda porta il biglietto della prima, non ne accoda un
//      altro, e l'immagine finisce sul foglio.
//   3. IL CASO BRUTTO: se la rete cade FRA le due, l'attesa non resta a girare
//      per sempre — compare una frase leggibile, con «Riprova», e il pannello
//      torna usabile.
//
// ⚠️ Il caso 3 è quello per cui questa prova esiste. Un'interfaccia che dice
// «sto lavorando» e non smette mai è il modo peggiore di rompersi: chi guarda
// non ha nessun modo di distinguerlo dal lavoro vero, e aspetta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
let fatte = 0;
// ⚠️ Il totale si CONTA, non si scrive a mano in fondo: un numero ricopiato
// nella riga finale diventa falso alla prima verifica aggiunta, e sarebbe la
// riga che qualcuno legge per sapere quanto è stato provato.
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// Un PNG 1×1 vero: `addImage` deve poterlo caricare davvero, altrimenti
// l'inserimento fallisce e la prova leggerebbe un errore inventato da lei.
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

// ⚠️ `launchOptions` e non un `executablePath` scritto a mano: la scelta del
// browser sta in `e2e-base.mjs`, ed è già stata sbagliata una volta (#143).
const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });

const json = (dati) => (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(dati),
  });

/**
 * Una scheda con l'editor aperto sulla barra AI, in modalità «genera».
 *
 * ⚠️ Le rotte della generazione si registrano PRIMA di aprire la pagina, e le
 * chiamate si raccolgono in un elenco condiviso: è l'unico modo di rispondere
 * alla domanda «quante volte e in che ordine», che è tutta la prova.
 */
const apriBarraAi = async (registra) => {
  const pg = await context.newPage();
  const erroriPagina = [];
  pg.on("pageerror", (e) => erroriPagina.push(String(e).slice(0, 200)));

  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.route("**/api/admin/me**", json({ role: "user" }));
  await registra(pg);

  await pg.goto(`${BASE_URL}/demo?strumento=ai`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 60_000,
  });
  // Dal testid e non dal nome: la demo parte in inglese, e una prova agganciata
  // a una parola tradotta è una prova che scade (27/7, ramo rosso).
  await pg.click('[data-testid="ai-entra-genera"]');
  await pg.waitForSelector('[data-testid="ai-prompt"]', { timeout: 20_000 });
  return { pg, erroriPagina };
};

/**
 * Comincia a GUARDARE se lo strato d'attesa compare, invece di rincorrerlo.
 *
 * ⚠️ QUESTA È LA PARTE CHE HO SBAGLIATO PRIMA, e vale la pena scriverlo. La
 * versione precedente faceva `waitForSelector('[data-testid="elaborazione-strato"]')`
 * subito dopo il clic. Lo strato ESISTE ed è visibile — misurato: compare a
 * ~750 ms e sparisce a ~1250 ms, quando l'immagine prende il suo posto — ma la
 * finestra è di mezzo secondo, e l'attesa la vinceva o la perdeva a seconda di
 * quanto era carica la macchina: rossa tre volte di fila da sola, verde quando
 * girava insieme ad altre chiamate. È la stessa corsa che il 23/8 ha fatto
 * 70/72 dentro `npm run staging` sull'altra superficie.
 *
 * Un osservatore non corre: registra il fatto quando succede, e la prova lo
 * legge con comodo alla fine. Se lo strato non comparisse affatto — il difetto
 * vero — il contatore resterebbe a zero e la prova sarebbe rossa, che è
 * esattamente ciò che si vuole.
 */
const guardaLoStrato = (pg) =>
  pg.evaluate(() => {
    window.__attesaVista = 0;
    const guarda = () => {
      if (document.querySelector('[data-testid="elaborazione-strato"]')) {
        window.__attesaVista += 1;
      }
    };
    new MutationObserver(guarda).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    guarda();
  });

/** Quante immagini ci sono sul foglio adesso. */
const quanteImmagini = (pg) =>
  pg.evaluate(() =>
    window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
  );

try {
  // ═══ 1 e 2 — SI ACCODA, POI SI RITIRA ═════════════════════════════════════
  {
    const chiamate = [];
    const { pg, erroriPagina } = await apriBarraAi(async (page) => {
      // ⚠️ LA ROTTA UNICA SI INTERCETTA APPOSTA, e risponde con un rifiuto
      // rumoroso: se il programma la chiamasse ancora, questa prova deve
      // accorgersene con un nome, non con un timeout misterioso trenta secondi
      // dopo. Il glob senza `/` finale non cattura le due figlie.
      await page.route("**/api/ai/generate-image", (route) => {
        chiamate.push({ dove: "unica", corpo: route.request().postDataJSON() });
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "la-rotta-unica-non-va-piu-chiamata" }),
        });
      });
      await page.route("**/api/ai/generate-image/avvia", (route) => {
        chiamate.push({ dove: "avvia", corpo: route.request().postDataJSON() });
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            lavoro: "biglietto-di-prova-1",
            attesaMassimaMs: 49_000,
          }),
        });
      });
      await page.route("**/api/ai/generate-image/ritira", async (route) => {
        chiamate.push({ dove: "ritira", corpo: route.request().postDataJSON() });
        // Il ritiro è LENTO apposta: senza un ritardo lo strato d'attesa vive
        // meno della sua soglia (400 ms) e nessuno può guardarlo.
        await new Promise((r) => setTimeout(r, 1_200));
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: PNG, width: 1, height: 1 }),
        });
      });
    });

    const prima = await quanteImmagini(pg);
    await pg.fill('[data-testid="ai-prompt"]', "un molo di legno al tramonto");
    await guardaLoStrato(pg);
    await pg.click('[data-testid="ai-genera"]');

    // Si aspetta la FINE — l'immagine sul foglio — che dura, e non l'attesa,
    // che è un lampo. Il resto lo racconta l'osservatore.
    //
    // ⚠️ L'attesa è avvolta perché un `TimeoutError` nudo non dice NIENTE a chi
    // legge il rosso: dice «trenta secondi», non «ha chiamato la rotta
    // sbagliata». Verificato sul codice di ieri — quello a chiamata unica —
    // dove questa prova deve essere rossa: senza l'elenco delle chiamate il
    // messaggio era `page.waitForFunction: Timeout 30000ms exceeded`, e da lì
    // nessuno risalirebbe alla causa.
    try {
      await pg.waitForFunction(
        (n) =>
          window.__ed.canvas.getObjects().filter((o) => o.type === "image").length > n,
        prima,
        { timeout: 30_000 },
      );
      check(true, "l'immagine ritirata finisce sul foglio");
    } catch {
      check(
        false,
        "l'immagine non è mai arrivata sul foglio. Rotte chiamate: " +
          (chiamate.map((c) => c.dove).join(" → ") || "nessuna"),
      );
    }

    // L'attesa si vede sul FOGLIO: è l'ancora scelta dalla voce 95, perché
    // l'immagine non esiste ancora e non può reggere il proprio stato.
    check(
      (await pg.evaluate(() => window.__attesaVista)) > 0,
      "mentre aspettava, il foglio ha detto che stava lavorando",
    );

    const avvii = chiamate.filter((c) => c.dove === "avvia");
    const ritiri = chiamate.filter((c) => c.dove === "ritira");
    const uniche = chiamate.filter((c) => c.dove === "unica");

    check(uniche.length === 0, "⛔ la rotta unica — quella col muro dei 60 s — non viene più chiamata");
    check(avvii.length === 1, `si accoda UNA volta sola (${avvii.length})`);
    check(
      avvii[0]?.corpo?.prompt?.includes("molo di legno"),
      "l'accodamento porta il testo che la persona ha scritto",
    );
    check(ritiri.length === 1, `si ritira UNA volta sola (${ritiri.length})`);
    check(
      ritiri[0]?.corpo?.lavoro === "biglietto-di-prova-1",
      `il ritiro porta il biglietto dell'accodamento (letto: ${ritiri[0]?.corpo?.lavoro})`,
    );
    check(
      chiamate.findIndex((c) => c.dove === "avvia") <
        chiamate.findIndex((c) => c.dove === "ritira"),
      "⚠️ e nell'ordine giusto: prima si accoda, poi si ritira",
    );
    check(
      erroriPagina.length === 0,
      `nessuna eccezione sfuggita alla pagina (${erroriPagina.join(" | ")})`,
    );
    await pg.close();
  }

  // ═══ 3 — IL CASO BRUTTO: LA RETE CADE FRA LE DUE FASI ═════════════════════
  //
  // ⚠️ È il momento scoperto della cura: il lavoro esiste già dal generatore, e
  // il biglietto esiste SOLO nella memoria di questa scheda. Quel disegno è
  // perso — è un debito noto, scritto in `use-generate-image.ts` — ma la
  // persona non deve restare a guardare un'animazione che non finisce mai.
  {
    const chiamate = [];
    const { pg, erroriPagina } = await apriBarraAi(async (page) => {
      await page.route("**/api/ai/generate-image/avvia", (route) => {
        chiamate.push("avvia");
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ lavoro: "biglietto-di-prova-2", attesaMassimaMs: 49_000 }),
        });
      });
      await page.route("**/api/ai/generate-image/ritira", async (route) => {
        chiamate.push("ritira");
        // La rete cade DOPO che il lavoro è stato accodato: il momento peggiore.
        await new Promise((r) => setTimeout(r, 900));
        return route.abort("failed");
      });
    });

    await pg.fill('[data-testid="ai-prompt"]', "una barca rossa nella nebbia");
    await pg.click('[data-testid="ai-genera"]');

    // ⚠️ IL LIMITE DI TEMPO È LA PROVA. Se l'attesa non finisse mai — che è il
    // difetto che questa suite esiste per escludere — qui si arriverebbe in
    // timeout, ed è giusto che sia rosso.
    await pg.waitForSelector('[data-testid="elaborazione-errore"]', { timeout: 20_000 });
    check(true, "⚠️ l'attesa FINISCE: al posto dell'animazione compare un messaggio");

    const testo = (await pg.textContent('[data-testid="elaborazione-errore"]')) || "";
    check(
      testo.includes("rete non raggiungibile"),
      `e la frase dice la cosa vera (letto: ${testo.slice(0, 90)}…)`,
    );
    check(
      !/Unexpected token|JSON|undefined|\[object/i.test(testo),
      "⛔ e non le parole di un guasto interno: il 22/8 qui c'era «Unexpected token 'A'…»",
    );
    check(
      (await pg.locator('[data-testid="elaborazione-riprova"]').count()) === 1,
      "c'è «Riprova»: un vicolo cieco non è un messaggio d'errore",
    );
    check(
      await pg.locator('[data-testid="ai-genera"]').isEnabled(),
      "⚠️ e il pulsante torna premibile: l'interfaccia non resta in ostaggio",
    );
    check(
      chiamate.filter((c) => c === "avvia").length === 1,
      "⛔ una rete caduta non fa riaccodare da sola: sarebbe quota spesa due volte",
    );
    check(
      erroriPagina.length === 0,
      `nessuna eccezione sfuggita alla pagina (${erroriPagina.join(" | ")})`,
    );
    await pg.close();
  }
} catch (e) {
  check(false, `eccezione: ${e?.message || e}`);
} finally {
  await browser.close();
}

if (fallite.length > 0) {
  console.error(`BARRA-AI-DUE-FASI: ${fallite.length} difetti`);
  process.exit(1);
}
console.log(
  `BARRA-AI-DUE-FASI: si accoda, si ritira, e la rete caduta non lascia l'attesa a girare — ${fatte}/${fatte}`,
);
