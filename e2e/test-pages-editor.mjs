// Editor pagine statiche in /admin (25/7, variante B+A): contenuti a blocchi e
// tema, mai markup libero. API mockate: si verifica il comportamento del
// pannello e che cosa manda al server.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const ADMIN_KEY = "imm-setup-2026";

const PAGES = [
  { key: "home", label: "Homepage", path: "/" },
  { key: "modelli", label: "Modelli", path: "/modelli" },
  { key: "gallery", label: "Galleria", path: "/gallery" },
];

// ⚠️ IL BROWSER DAL RISOLUTORE CANONICO (15/8). Qui c'era la forma pre-12/8,
// `process.env.CHROMIUM_PATH || undefined`. Senza quella variabile dichiarata
// `undefined` non vuol dire «arrangiati»: vuol dire «cercalo nella cache di
// Playwright». Dove la cache non c'e' — questa macchina — la prova non parte
// AFFATTO, e una prova che non parte non e' un rosso: e' zero misura. Il 15/8
// e' andata cosi', mentre nello stesso ambiente il driver della voce 44
// partiva, perche' usa `launchOptions`. `launchOptions` risolve da solo, e la
// sua terza regola e' il browser di sistema (`/usr/bin/google-chrome`).
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });

let published = null;
// Stato iniziale: nessun contenuto salvato → la pagina usa i testi predefiniti
let stored = null;
// La revisione che il finto server dichiara, e quella che si è vista arrivare.
let revisioneServer = "v1";
// Quando è acceso, il finto server risponde 409 come farebbe dopo che
// qualcun altro ha pubblicato: serve a provare che il pannello non finge.
let simulaConflitto = false;

// Le sezioni storiche che il server dichiara per ogni pagina. Sono quelle di
// `SEZIONI_PER_PAGINA`: la home ne ha cinque, le altre solo l'apertura.
const SEZIONI_HOME = [
  { id: "hero", label: "Apertura (titolo grande)" },
  { id: "gratis", label: "Le tre funzioni gratuite" },
  { id: "how", label: "Come funziona" },
  { id: "prezzi", label: "Gratis e Pro" },
  { id: "close", label: "Chiusura (invito finale)" },
];
const SEZIONI_APERTURA = [{ id: "hero", label: "Apertura (titolo e sommario)" }];

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname.endsWith("/me")) return json({ role: "superuser" });

  const match = url.pathname.match(/\/pages\/([a-z]+)$/);
  if (match) {
    if (route.request().method() === "POST") {
      published = JSON.parse(route.request().postData() || "{}");
      if (simulaConflitto) {
        return json(
          {
            ok: false,
            conflitto: true,
            error: "qualcun altro ha pubblicato nel frattempo: ricarica la pagina e riprova",
          },
          409,
        );
      }
      // Il server risponde col contenuto RIPULITO: qui simuliamo lo scarto di
      // una destinazione esterna, come fa `safeHref`.
      const clean = {
        ...published.content,
        blocks: published.content.blocks.map((block) => ({
          ...block,
          ctaHref:
            typeof block.ctaHref === "string" && block.ctaHref.startsWith("/")
              ? block.ctaHref
              : undefined,
        })),
      };
      stored = clean;
      revisioneServer = `v${Number(revisioneServer.slice(1)) + 1}`;
      return json({ ok: true, content: clean, revisione: revisioneServer });
    }
    return json({
      ok: true,
      page: match[1],
      label: "Homepage",
      path: "/",
      pages: PAGES,
      tema: match[1] === "home",
      sezioni: match[1] === "home" ? SEZIONI_HOME : SEZIONI_APERTURA,
      revisione: stored ? revisioneServer : null,
      content: stored,
      history: stored ? [{ id: "v1", createdAt: new Date().toISOString(), blocks: 1 }] : [],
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
  await page.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(page, "admin-pages-editor");
  pass("l'editor delle pagine compare nel pannello");

  // ── 1. Senza contenuto salvato lo dice, invece di mostrare il vuoto ──
  await page.waitForSelector('[data-testid="pages-using-defaults"]', { timeout: 10_000 });
  const defaults = await page.textContent('[data-testid="pages-using-defaults"]');
  check(
    defaults.includes("predefiniti"),
    "dice chiaramente che la pagina sta usando i testi predefiniti",
  );

  // ── 2. Le pagine modificabili sono un elenco chiuso ──
  for (const option of PAGES) {
    check(
      (await page.locator(`[data-testid="page-tab-${option.key}"]`).count()) === 1,
      `la pagina «${option.label}» è modificabile`,
    );
  }

  // ── 3. Aggiungere una sezione e compilarla ──
  await page.click('[data-testid="block-add"]');
  await page.waitForSelector('[data-testid="page-block-0"]', { timeout: 5_000 });
  await page.fill('[data-testid="block-heading-0"]', "Crea gratis, davvero");
  await page.fill('[data-testid="block-body-0"]', "Tutte le funzioni, senza carta di credito.");
  await page.fill('[data-testid="block-cta-label-0"]', "Inizia");
  await page.fill('[data-testid="block-cta-href-0"]', "/sign-up");
  check(
    (await page.locator('[data-testid="pages-dirty"]').count()) === 1,
    "avvisa che ci sono modifiche non ancora pubblicate",
  );

  // ── 4. Niente salvataggio automatico: pubblicare è un gesto deliberato ──
  await page.waitForTimeout(1200);
  check(published === null, "non pubblica da solo mentre scrivi");

  // ── 5. Riordino e visibilità ──
  await page.click('[data-testid="block-add"]');
  await page.fill('[data-testid="block-heading-1"]', "Seconda sezione");
  await page.click('[data-testid="block-down-0"]');
  check(
    (await page.inputValue('[data-testid="block-heading-0"]')) === "Seconda sezione",
    "le sezioni si riordinano",
  );
  await page.click('[data-testid="block-visible-0"]');
  const hiddenLabel = await page.textContent('[data-testid="page-block-0"]');
  check(
    hiddenLabel.includes("nascosta"),
    "una sezione si nasconde senza perdere il testo",
  );

  // ── 6. Tema ──
  await page.selectOption('[data-testid="theme-density"]', "ariosa");
  check(
    (await page.inputValue('[data-testid="theme-density"]')) === "ariosa",
    "il tema si cambia dai token, non dal CSS",
  );

  // ── 7. Pubblicazione ──
  await page.click('[data-testid="pages-publish"]');
  await page.waitForSelector('[data-testid="pages-message"]', { timeout: 10_000 });
  check(published !== null, "il pulsante Pubblica invia il contenuto");
  check(
    Array.isArray(published?.content?.blocks) && published.content.blocks.length === 2,
    "manda tutte le sezioni, comprese quelle nascoste",
  );
  check(
    published?.content?.blocks?.some((b) => b.visible === false),
    "la sezione nascosta viaggia con visible:false, non cancellata",
  );
  check(
    published?.content?.theme?.density === "ariosa",
    "il tema viene pubblicato insieme ai contenuti",
  );
  check(
    typeof published?.content === "object" &&
      !JSON.stringify(published.content).includes("<script"),
    "non esiste alcun campo in cui incollare markup",
  );

  const message = await page.textContent('[data-testid="pages-message"]');
  check(message.includes("Pubblicato"), "conferma la pubblicazione");
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="pages-dirty"]'),
    { timeout: 5_000 },
  );
  pass("dopo la pubblicazione l'avviso di modifiche pendenti sparisce");

  // ── 8. Il pannello mostra ciò che il server ha DAVVERO salvato ──
  await page.click('[data-testid="block-add"]');
  const externalIndex = 2;
  await page.fill(`[data-testid="block-heading-${externalIndex}"]`, "Con link esterno");
  await page.fill(`[data-testid="block-cta-href-${externalIndex}"]`, "https://evil.example.com");
  await page.click('[data-testid="pages-publish"]');
  await page.waitForTimeout(1500);
  check(
    (await page.inputValue(`[data-testid="block-cta-href-${externalIndex}"]`)) === "",
    "un link esterno viene scartato e il pannello lo mostra svuotato, senza fingere",
  );
  // ── 9. Una risposta di forma inattesa NON deve far crollare il pannello ──
  // Questo componente vive dentro /admin: un errore di rendering qui porta via
  // anche coda antifrode e migrazione. È successo davvero (staging 25/7).
  const oddPage = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await oddPage.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    const json = (body) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/me")) return json({ role: "superuser" });
    if (url.pathname.endsWith("/abuse")) {
      return json({ available: false, entries: [], counts: {}, rateLimit: null });
    }
    if (url.pathname.endsWith("/tickets/count")) return json({ ok: true, open: 3, working: 0, urgent: 0 });
    // forma inattesa proprio per le pagine: nessun `history`, nessun `path`
    return json({ ok: true, data: [] });
  });
  await oddPage.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(oddPage, "admin-pages-editor");
  pass("con una risposta di forma inattesa l'editor compare lo stesso");
  check(
    (await oddPage.locator('[data-testid="admin-migrate"]').count()) === 1 &&
      (await oddPage.locator('[data-testid="admin-abuse-console"]').count()) === 1,
    "e il resto del pannello resta in piedi, invece di sparire tutto",
  );
  check(
    (await oddPage.locator('[data-testid="admin-ticket-badge"]').count()) === 1,
    "anche la notifica ticket continua a funzionare",
  );
  await oddPage.close();

  // ══ 10. LE SEZIONI STORICHE DELLA HOMEPAGE (voce 44) ══════════════════════
  // Fin qui si erano provati solo i blocchi nuovi. Queste sono le cinque
  // sezioni che nella landing esistono già e che si potevano toccare solo
  // riscrivendo l'HTML a mano.
  await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await apriBlocco(page, "admin-pages-editor");
  await page.waitForSelector('[data-testid="pages-sections"]', { timeout: 10_000 });

  const SEZIONI = ["hero", "gratis", "how", "prezzi", "close"];
  let campiTrovati = 0;
  for (const id of SEZIONI) {
    if (
      (await page.locator(`[data-testid="section-heading-${id}"]`).count()) === 1 &&
      (await page.locator(`[data-testid="section-body-${id}"]`).count()) === 1
    ) {
      campiTrovati += 1;
    }
  }
  check(
    campiTrovati === SEZIONI.length,
    `le cinque sezioni storiche sono campi tipizzati (${campiTrovati}/5)`,
  );
  check(
    (await page.locator('[data-testid="pages-no-sections"]').count()) === 0,
    "sulla home non si dice che non ci sono sezioni riscrivibili",
  );

  // Nessun campo dove incollare markup: titolo e testo, e basta.
  check(
    (await page.locator('[data-testid="pages-sections"] input, [data-testid="pages-sections"] textarea').count()) ===
      SEZIONI.length * 2,
    "due soli campi per sezione: nessuna casella per l'HTML",
  );

  // ── Ogni campo ha un nome accessibile ──
  // Prima erano un <input> e un <textarea> nudi sotto un <p>: con un lettore
  // di schermo si sentiva «casella di testo» dieci volte, senza sapere quale.
  const senzaNome = [];
  for (const id of SEZIONI) {
    for (const tipo of ["heading", "body"]) {
      const nome = await page
        .locator(`[data-testid="section-${tipo}-${id}"]`)
        .evaluate((el) => {
          const etichette = el.labels ? [...el.labels].map((l) => l.textContent).join(" ") : "";
          const gruppo = el.closest("[role=group]");
          const nomeGruppo = gruppo?.getAttribute("aria-labelledby")
            ? document.getElementById(gruppo.getAttribute("aria-labelledby"))?.textContent
            : "";
          return `${nomeGruppo ?? ""} ${etichette}`.trim();
        });
      if (!nome) senzaNome.push(`${tipo}-${id}`);
    }
  }
  check(senzaNome.length === 0, `ogni campo ha un nome leggibile (senza: ${senzaNome.join(",") || "nessuno"})`);

  // ── Il limite di lingua è dichiarato, non da scoprire ──
  const avvisoLingua = await page.locator('[data-testid="pages-sezioni-lingua"]').textContent();
  check(
    !!avvisoLingua && /lingue/i.test(avvisoLingua),
    "il pannello dice che la riscrittura vale per tutte le lingue",
  );

  // ── Bersagli da dito e testo che non fa zoomare iPhone ──
  const misure = await page.locator('[data-testid="section-heading-hero"]').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { altezza: r.height, corpo: parseFloat(getComputedStyle(el).fontSize) };
  });
  check(misure.altezza >= 44, `il campo titolo è alto ${Math.round(misure.altezza)}px (>= 44)`);
  check(misure.corpo >= 16, `il testo del campo è ${misure.corpo}px (>= 16)`);

  // ── Si scrive, e il pannello se ne accorge ──
  await page.fill('[data-testid="section-heading-close"]', "Il tuo prossimo progetto ti aspetta.");
  await page.fill('[data-testid="section-body-close"]', "Apri l'editor e comincia: e' gratis.");
  check(
    (await page.locator('[data-testid="pages-dirty"]').count()) === 1,
    "toccando una sezione compare l'avviso di modifiche non pubblicate",
  );

  // ── Si pubblica: sezioni e revisione viaggiano ──
  published = null;
  await page.click('[data-testid="pages-publish"]');
  await page.waitForFunction(() => !document.querySelector('[data-testid="pages-dirty"]'), {
    timeout: 10_000,
  });
  check(
    published?.content?.sections?.close?.heading === "Il tuo prossimo progetto ti aspetta.",
    "la riscrittura della chiusura arriva al server",
  );
  check(
    published?.content?.sections?.close?.body === "Apri l'editor e comincia: e' gratis.",
    "e con lei il testo, non solo il titolo",
  );
  check(
    "revision" in (published ?? {}),
    "la revisione viaggia con la pubblicazione",
  );
  check(
    !JSON.stringify(published?.content?.sections ?? {}).includes("<"),
    "nelle riscritture non c'e' nessun campo per il markup",
  );

  // ── Un conflitto non si maschera da successo ──
  simulaConflitto = true;
  await page.fill('[data-testid="section-heading-close"]', "Testo scritto durante il conflitto");
  await page.click('[data-testid="pages-publish"]');
  await page.waitForSelector('[data-testid="pages-message"]', { timeout: 10_000 });
  const messaggioConflitto = await page.textContent('[data-testid="pages-message"]');
  check(
    /ricarica/i.test(messaggioConflitto || ""),
    `dopo un 409 il pannello dice di ricaricare (${(messaggioConflitto || "").slice(0, 60)})`,
  );
  // Non si cerca una parola: «pubblicato» il messaggio ce l'ha per forza,
  // visto che parla di qualcun altro che ha pubblicato. Si guarda l'esito
  // dichiarato, che è anche quello che l'icona e il lettore di schermo dicono.
  check(
    (await page.getAttribute('[data-testid="pages-message"]', "data-esito")) === "errore",
    "il messaggio è dichiarato un errore, non un successo",
  );
  check(
    (await page.getAttribute('[data-testid="pages-message"]', "role")) === "status",
    "e viene annunciato a chi non guarda lo schermo",
  );
  check(
    (await page.inputValue('[data-testid="section-heading-close"]')) ===
      "Testo scritto durante il conflitto",
    "il testo appena scritto resta nel campo: non lo si perde per un conflitto",
  );
  simulaConflitto = false;

  // ── ⚠️ I FONT PRIMA DELLA CHIUSURA (sincronizzazione di smontaggio) ──────
  // `domcontentloaded` non aspetta i font: su una cache fredda un `woff2`
  // ancora in volo verrebbe annullato da `browser.close()`, cioe' un
  // `net::ERR_ABORTED` in fase di smontaggio. Qui non c'e' una sorveglianza
  // che lo raccolga, ma la battuta di sincronizzazione va messa lo stesso —
  // stretta, con un tetto e un'asserzione: si aspetta che il set dei font si
  // CHIUDA prima di chiudere, e se non ci riesce il rosso lo dice.
  const font = await page.evaluate(async () => {
    document.body.getBoundingClientRect();
    const esito = await Promise.race([
      document.fonts.ready.then(() => "pronti"),
      new Promise((r) => setTimeout(() => r("scaduti"), 5000)),
    ]);
    return { esito, stato: document.fonts.status };
  });
  check(
    font.esito === "pronti" && font.stato === "loaded",
    `i font si sono chiusi prima della chiusura del browser (${font.esito}, ${font.stato})`,
  );
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
