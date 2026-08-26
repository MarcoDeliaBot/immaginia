// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// Turno DB (#177-180): pannello /admin, feedback online, log attività
// (export + template), note persistenti. DB simulato con page.route
// (Neon è irraggiungibile dalla sandbox — i mock verificano il CONTRATTO).
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

// ════ A) PANNELLO /admin ════
console.log("— A) pannello /admin —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  const GOOD = "imm-setup-2026";
  /** Il corpo dell'ultima decisione mandata dal pannello, per poterlo leggere. */
  let decisione = null;
  // ⚠️ Il pannello si prova in DUE stati, e il secondo e' quello scomodo (10/8):
  // spazio occupato sotto il GiB, e registro dei recessi muto. Tutti e due sono
  // difetti trovati misurando il sito vero, non immaginandoli.
  let chiusa = null;
  let occupatiFinti = 3 * 1024 ** 3;
  let recessiFinti = [
    { id: "r1", email: "tizio@example.com", tipo: "rimborso", quando: "2026-07-20 09:00", giorniRimasti: -3 },
    { id: "r2", email: null, tipo: "recesso", quando: "2026-08-09 09:00", giorniRimasti: 13 },
  ];
  await page.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    // La chiave viaggia nell'INTESTAZIONE, non nella URL. Questo mock leggeva
    // `?key=` e quindi rispondeva 401 a ogni richiesta: il pannello non si
    // apriva mai e il test moriva sul primo `admin-stats`. È lo stesso
    // fraintendimento che il 24/7 è costato un pomeriggio sul vero endpoint di
    // migrazione, ed è scritto in CLAUDE.md: `?key=…` non viene letto.
    const keyOk = route.request().headers()["x-admin-key"] === GOOD;
    if (!keyOk) return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) });
    if (url.pathname.endsWith("/stats"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, users: 7, projects: 42, feedback: 2, activity: 31 }) });
    if (url.pathname.endsWith("/feedback"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [
        { id: "f1", userId: "u123456789", email: "tizio@example.com", message: "Bellissimo, ma vorrei più font!", page: "/demo", createdAt: "2026-07-19T10:00:00Z" },
        { id: "f2", userId: null, email: null, message: "Il glitch è fantastico", page: "/editor/abc", createdAt: "2026-07-19T09:30:00Z" },
      ] }) });
    if (url.pathname.endsWith("/activity"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [
        { id: "a1", userId: "u123456789", action: "export.png", targetId: null, meta: null, createdAt: "2026-07-19T10:05:00Z" },
        { id: "a2", userId: "u987654321", action: "project.create", targetId: "p1", meta: "Nuovo design", createdAt: "2026-07-19T09:00:00Z" },
      ] }) });
    // ── ⚠️ LA DECISIONE SU UNA SEGNALAZIONE (9/8) ────────────────────────────
    // Si registra il CORPO, perche' e' li' che vive la promessa dei Termini:
    // «se non accogliamo una segnalazione ti diciamo quale delle tre condizioni
    // manca». Una prova che controllasse solo lo stato 200 sarebbe verde anche
    // con un rifiuto in bianco — che e' esattamente cio' che il contratto
    // esclude.
    // ── LO STATO DEI PAGAMENTI (10/8) ────────────────────────────────────────
    // Si risponde con un caso SCOMODO — una conferma d'ordine non partita e un
    // prezzo mancante — perche' un pannello che si prova solo a tutto verde non
    // dice niente su cio' per cui esiste: farsi accorgere di un guasto.
    // La chiusura di una richiesta: si registra CHI, perche' un pulsante che
    // chiama la rotta con l'id sbagliato chiuderebbe la pratica di un altro.
    const chiudi = url.pathname.match(/\/recesso\/([^/]+)\/chiudi$/);
    if (chiudi) {
      chiusa = decodeURIComponent(chiudi[1]);
      recessiFinti = [];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    }
    if (url.pathname.endsWith("/abbonamenti"))
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: {
        venditeAccese: false,
        totale: 3,
        perStato: [{ stato: "active", quanti: 2 }, { stato: "past_due", quanti: 1 }],
        confermeMancanti: [{ id: "c1", quando: "2026-08-10 09:00", email: "tizio@example.com", piano: "pro" }],
        prezzi: { mancanti: ["ultra · annuale · primoAnno"], duplicati: [["A","B"]], presenti: 7, attese: 8 },
        // Un Pro attivo: la capacita' deve valere bacino + 25 GiB, e il margine
        // deve essere quello che resta davvero.
        capacita: {
          byteOccupati: occupatiFinti,
          bacinoGratuito: 8 * 1024 ** 3,
          impegnataDagliAbbonati: 25 * 1024 ** 3,
          capacitaTotale: 33 * 1024 ** 3,
          margine: 30 * 1024 ** 3,
          abbonati: { pro: 1, ultra: 0 },
          costoMensileDollari: 0,
          aiBase: 20000,
          aiImpegnata: 400,
        },
        // ⚠️ Una in ritardo: un pannello provato solo col verde non dice niente
        // su cio' per cui esiste.
        recessi: recessiFinti,
      } }) });
    if (url.pathname.endsWith("/decidi")) {
      decisione = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    }
    return route.continue();
  });

  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-login"]', { timeout: 20000 });
  pass("form d'ingresso visibile");

  // chiave sbagliata
  await page.fill('[data-testid="admin-key"]', "chiave-sbagliata");
  await page.click('[data-testid="admin-enter"]');
  await page.waitForSelector('[data-testid="admin-error"]', { timeout: 8000 });
  check((await page.textContent('[data-testid="admin-error"]'))?.includes("Chiave sbagliata"), "chiave errata → messaggio d'errore");

  // chiave giusta
  await page.fill('[data-testid="admin-key"]', GOOD);
  await page.click('[data-testid="admin-enter"]');
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 8000 });
  const statsTxt = await page.textContent('[data-testid="admin-stats"]');
  check(statsTxt.includes("7") && statsTxt.includes("42") && statsTxt.includes("31"), "contatori renderizzati (7 utenti, 42 progetti, 31 azioni)");
  // ⚠️ `textContent` LEGGE ANCHE IL NASCOSTO (2/8). Dal giro dei blocchi
  // feedback e attività vivono dentro un `<details>` chiuso: restano nel DOM,
  // quindi queste due righe passavano identiche anche se il contenuto non si
  // fosse visto MAI. Una prova che non sa distinguere «c'è» da «si vede» non
  // stava più provando quello che dice il suo messaggio.
  // Quindi: prima si apre il blocco come farebbe una persona, e poi si legge.
  await apriBlocco(page, "admin-feedback", 8000);
  const fbTxt = await page.textContent('[data-testid="admin-feedback-list"]');
  check(fbTxt.includes("più font") && fbTxt.includes("tizio@example.com"), "lista feedback con messaggio ed email");
  check(
    await page.locator('[data-testid="admin-feedback-list"]').isVisible(),
    "e la lista feedback si VEDE davvero, non è solo nel DOM",
  );
  // ── ⚠️ IL GESTO CHE VALE I MESI, PROVATO PER LA PRIMA VOLTA (9/8) ─────────
  // `feedback-toggle-accetta` esiste dal 30 luglio e **nessuna suite lo aveva
  // mai premuto**: il gesto che decide se una persona riceve tre o dodici mesi
  // di Pro non era coperto da niente. E il rifiuto col motivo, nato oggi, e' la
  // meta' che i Termini promettono da due giorni senza che il codice potesse
  // mantenerla.
  const primo = page.locator('[data-testid="feedback-item"]').first();
  await primo.locator('[data-testid="feedback-condizione"]').selectOption("pubblicata");
  await primo.locator('[data-testid="feedback-non-accolgo"]').click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="feedback-item"]')
        ?.getAttribute("data-esito") === "non-accolta",
    { timeout: 8000 },
  );
  check(
    decisione?.esito === "non-accolta" && decisione?.condizione === "pubblicata",
    `il rifiuto parte col motivo dentro (${JSON.stringify(decisione)})`,
  );
  check(
    (await primo.locator('[data-testid="feedback-esito"]').innerText()).includes(
      "Non accolta",
    ),
    "e la riga lo dice a chi amministra, invece di tornare com'era",
  );
  // ⚠️ Senza una condizione scelta NON deve partire niente: la rotta risponde
  // 400, ma un pulsante che manda una richiesta destinata a fallire fa credere
  // di aver risposto a qualcuno. Si riparte da una riga pulita.
  decisione = null;
  const secondo = page.locator('[data-testid="feedback-item"]').nth(1);
  await secondo.locator('[data-testid="feedback-non-accolgo"]').click();
  await page.waitForTimeout(400);
  check(decisione === null, `senza motivo non parte nessun rifiuto (${JSON.stringify(decisione)})`);

  // ── ⚠️ IL PANNELLO DEI PAGAMENTI (10/8) ───────────────────────────────────
  // Prima non esisteva: nessuna superficie diceva quanti abbonati ci fossero,
  // a chi non fosse arrivata la conferma d'ordine, o quale prezzo mancasse.
  // Qui si pretende che i tre guasti finti si VEDANO, e che siano marcati come
  // guasti: un pannello che li elenca in grigio non fa accorgere di niente.
  await apriBlocco(page, "admin-abbonamenti", 8000);
  const pag = await page.textContent('[data-testid="admin-abbonamenti"]');
  check(pag.includes("2") && pag.includes("active"), "gli abbonamenti si contano per stato");
  check(
    await page.locator('[data-testid="abbonamenti-conferme"]').getAttribute("data-ok") === "0",
    "una conferma d'ordine non partita e' segnata come guasto, non come nota",
  );
  check(
    await page.locator('[data-testid="abbonamenti-prezzi-mancanti"]').getAttribute("data-ok") === "0" &&
      (await page.textContent('[data-testid="abbonamenti-prezzi-mancanti"]')).includes("ultra"),
    "e la fascia senza prezzo si legge, col suo nome",
  );
  check(
    await page.locator('[data-testid="abbonamenti-prezzi-duplicati"]').getAttribute("data-ok") === "0",
    "e due variabili con lo stesso identificativo sono un guasto",
  );
  check(
    await page.locator('[data-testid="abbonamenti-interruttore"]').getAttribute("data-ok") === "1",
    "e si vede che le vendite sono spente",
  );

  // ── ⚠️ LA CAPACITA' SI VEDE, E DICE DA DOVE VIENE (10/8) ──────────────────
  // Occupato, totale e margine: sono i tre numeri che rispondono a «quanto
  // manca prima che qualcuno venga bloccato». Prima non ce n'era nessuno.
  const cap = await page.textContent('[data-testid="abbonamenti-capacita"]');
  check(
    cap.includes("33") && cap.includes("8") && cap.includes("25"),
    `la capacita' dice totale, bacino e venduto (${cap.replace(/\s+/g, " ").slice(0, 90)})`,
  );
  check(
    (await page.textContent('[data-testid="cap-margine"]')).includes("30"),
    "e il margine residuo e' quello vero",
  );
  check(
    (await page.textContent('[data-testid="cap-occupato"]')).includes("3"),
    "e l'occupato e' distinto dalla capacita'",
  );

  // ── ⚠️ E UN TERMINE DI LEGGE SCADUTO E' UN GUASTO, NON UNA NOTA ───────────
  check(
    await page.locator('[data-testid="abbonamenti-recessi"]').getAttribute("data-ok") === "0",
    "una richiesta di rimborso oltre i 14 giorni e' segnata come guasto",
  );
  check(
    (await page.textContent('[data-testid="recessi-elenco"]')).includes("in ritardo di 3"),
    "e si legge di quanti giorni siamo in ritardo",
  );

  // ── ⚠️ IL SECONDO STATO: I DUE DIFETTI TROVATI SUL SITO VERO (10/8) ───────
  // 1. 22 MB occupati si leggevano «0 GiB»: il numero che esiste per dire
  //    quanto spazio c'e' diceva «non ce n'e'».
  // 2. Il registro dei recessi rispondeva «Nessuna richiesta aperta» anche
  //    quando la tabella NON esisteva — cioe' quando le richieste si perdono.
  //    Una sonda che rassicura da spenta non e' una sonda.
  occupatiFinti = 22 * 1024 ** 2; // 22 MiB: sotto il GiB
  recessiFinti = null; // il registro non risponde
  await page.reload({ waitUntil: "domcontentloaded" });
  await apriBlocco(page, "admin-abbonamenti", 8000);
  await page.waitForSelector('[data-testid="cap-occupato"]', { timeout: 8000 });
  const occ = (await page.textContent('[data-testid="cap-occupato"]')).trim();
  check(
    occ.includes("22") && occ.includes("MiB"),
    `22 MB occupati si leggono, non si arrotondano a zero (${occ})`,
  );
  const rec2 = await page.textContent('[data-testid="abbonamenti-recessi"]');
  check(
    /NON risponde/.test(rec2) && !/Nessuna richiesta/.test(rec2),
    `un registro muto lo dice, invece di rassicurare (${rec2.replace(/\s+/g, " ").slice(0, 70)})`,
  );
  check(
    await page.locator('[data-testid="abbonamenti-recessi"]').getAttribute("data-ok") === "0",
    "e un registro muto e' segnato come guasto, non come normalita'",
  );

  // ── ⚠️ UNA RICHIESTA EVASA SI CHIUDE (10/8) ───────────────────────────────
  // Senza questo pulsante il registro era a senso unico: le richieste
  // entravano e non uscivano piu', e «quante ne abbiamo aperte» — l'unico
  // numero che dice se rispettiamo i 14 giorni — sarebbe diventato inutile al
  // secondo cliente. ⛔ Chiudere NON rimborsa: il denaro si e' mosso a mano su
  // Stripe, e questo dice soltanto che e' successo.
  recessiFinti = [
    { id: "r1", email: "tizio@example.com", tipo: "rimborso", quando: "2026-07-20 09:00", giorniRimasti: -3 },
  ];
  await page.reload({ waitUntil: "domcontentloaded" });
  await apriBlocco(page, "admin-abbonamenti", 8000);
  await page.waitForSelector('[data-testid="recesso-chiudi-r1"]', { timeout: 8000 });
  await page.click('[data-testid="recesso-chiudi-r1"]');
  await page
    .waitForFunction(
      () => !document.querySelector('[data-testid="recesso-chiudi-r1"]'),
      { timeout: 8000 },
    )
    .catch(() => {});
  check(
    chiusa === "r1",
    `«gestita» chiama la rotta di chiusura con l'id giusto (${chiusa ?? "nessuna chiamata"})`,
  );
  check(
    (await page.locator('[data-testid="recesso-chiudi-r1"]').count()) === 0,
    "e l'elenco si rilegge dal database invece di togliere la riga a mano",
  );

  await apriBlocco(page, "admin-activity", 8000);
  const actTxt = await page.textContent('[data-testid="admin-activity-list"]');
  check(actTxt.includes("export.png") && actTxt.includes("project.create"), "attività globale con azioni");
  check(
    await page.locator('[data-testid="admin-activity-list"]').isVisible(),
    "e il registro attività si VEDE davvero",
  );

  // la chiave resta: reload → dentro senza form
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 10000 });
  pass("chiave ricordata: al reload entra da solo");
  await page.close();
}

// ════ B+C+D+E) EDITOR su progetto vero: feedback, log export, template, note ════
console.log("— B) feedback online dal menu File —");
const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
await page.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "en");
    localStorage.setItem("imm-template-choice", "page"); // niente dialog scelta
  } catch {}
});

let feedbackPayload = null;
const activityPayloads = [];
await page.route("**/api/feedback", async (route) => {
  feedbackPayload = route.request().postDataJSON();
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, stored: true, mailed: false }) });
});
await page.route("**/api/activity", async (route) => {
  if (route.request().method() === "POST") {
    activityPayloads.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) });
});
await page.route("**/api/projects/templates**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [
    { id: "t1", name: "Template di prova", json: JSON.stringify({ version: "5.3.0", objects: [] }), width: 900, height: 1200, thumbnailUrl: null, isPro: false, isTemplate: true, userId: "sys", createdAt: "2026-07-01", updatedAt: "2026-07-01" },
  ], nextPage: null }) }),
);
page.on("download", () => {}); // gli export scaricano davvero: ignora

const registroEditor = await apriEditorReale(page);
// ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
// conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
// inattesa arriva durante la suite, non al suo avvio.
await pretendiNessunaInattesa(registroEditor);
await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
await page.waitForTimeout(1000);

// apri File → Send feedback
await page.locator('button:text-is("File")').first().click();
await page.waitForTimeout(400);
await page.locator('text="Send feedback"').first().click();
await page.waitForSelector('[data-testid="feedback-dialog"]', { timeout: 8000 });
pass("dialog feedback aperto dal menu File");
await page.fill('[data-testid="feedback-message"]', "Test end-to-end del giro database!");
await page.fill('[data-testid="feedback-email"]', "marco@test.it");
await page.click('[data-testid="feedback-send"]');
await page.waitForTimeout(1200);
check(feedbackPayload?.message === "Test end-to-end del giro database!", "POST /api/feedback col messaggio giusto");
check(feedbackPayload?.email === "marco@test.it", "email inclusa nel payload");
check(typeof feedbackPayload?.page === "string" && feedbackPayload.page.includes("/editor/e2e-reale"), `pagina di provenienza nel payload (${feedbackPayload?.page})`);
check(await page.locator('[data-testid="feedback-dialog"]').isHidden().catch(() => true), "dialog chiuso dopo l'invio");

console.log("— C) log attività: export —");
await page.evaluate(() => window.__ed.savePng("test-log"));
await page.waitForTimeout(900);
await page.evaluate(() => window.__ed.saveJson("test-log"));
await page.waitForTimeout(900);
const actions = activityPayloads.map((p) => p?.action);
check(actions.includes("export.png"), `export PNG loggato (${JSON.stringify(actions)})`);
check(actions.includes("export.json"), "export JSON loggato");

console.log("— D) log attività: uso template —");
await page.locator('button:has(span:text-is("Templates"))').first().click();
await page.waitForTimeout(1500);
const card = page.locator('text="Template di prova"').first();
if (await card.isVisible().catch(() => false)) {
  await card.click();
  await page.waitForTimeout(1500);
  const acts2 = activityPayloads.map((p) => p?.action);
  check(acts2.includes("template.use"), `template.use loggato (${JSON.stringify(acts2)})`);
  const tpl = activityPayloads.find((p) => p?.action === "template.use");
  check(tpl?.meta === "page", `meta della scelta ("page")`);
} else {
  // fallback: clicca la prima card della sidebar template
  const anyCard = page.locator('[class*="template"] img, aside img').first();
  if (await anyCard.isVisible().catch(() => false)) {
    await anyCard.click();
    await page.waitForTimeout(1500);
    check(activityPayloads.some((p) => p?.action === "template.use"), "template.use loggato (card generica)");
  } else {
    fail("card template non trovata nella sidebar");
  }
}

console.log("— E) note post-it: persistenza save/load —");
const noteRoundtrip = await page.evaluate(async () => {
  const ed = window.__ed;
  const c = ed.canvas;
  ed.addNote("Promemoria: comprare il pane", { x: 300, y: 300 });
  await new Promise((r) => setTimeout(r, 300));
  const KEYS = ["name", "gradientAngle", "selectable", "hasControls", "linkData", "editable", "extensionType", "extension", "locked", "filterName", "adjust", "textEffect", "effectBaseFill", "curve", "label", "frameName", "isFrame", "frameId", "frameImageSrc", "labelAnchor", "attachedTo", "labelOffset", "rx", "ry", "fx"];
  const json = c.toJSON(KEYS);
  const before = json.objects.filter((o) => o.name === "note").length;
  ed.loadJson(JSON.stringify(json));
  await new Promise((r) => setTimeout(r, 2000));
  const after = c.getObjects().filter((o) => o.name === "note").length;
  const noteObj = c.getObjects().find((o) => o.name === "note");
  return { before, after, text: noteObj?.text ?? "" };
});
check(noteRoundtrip.before === 1, "nota nel JSON salvato (name=note serializzato)");
check(noteRoundtrip.after === 1 && noteRoundtrip.text.includes("pane"), `nota SOPRAVVIVE al load ("${noteRoundtrip.text}")`);

// screenshot admin per Marco
const shot = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await shot.route("**/api/admin/**", (route) => {
  const url = new URL(route.request().url());
  if (url.pathname.endsWith("/stats")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, users: 7, projects: 42, feedback: 2, activity: 31 }) });
  // ⚠️ Anche qui: senza questa riga `/abbonamenti` cadeva nel ripiego qui
  // sotto, che risponde con un ELENCO. Il pannello dei pagamenti si aspetta un
  // oggetto, e con la forma sbagliata faceva cadere l'INTERA pagina admin —
  // difetto vero, trovato cosi' e corretto: adesso il pannello degrada.
  if (url.pathname.endsWith("/abbonamenti")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: {
    venditeAccese: false, totale: 0, perStato: [], confermeMancanti: [],
    prezzi: { mancanti: [], duplicati: [], presenti: 8, attese: 8 },
  } }) });
  if (url.pathname.endsWith("/feedback")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [
    { id: "f1", userId: "u123456789", email: "tizio@example.com", message: "Bellissimo, ma vorrei più font!", page: "/demo", createdAt: "2026-07-19T10:00:00Z" },
    { id: "f2", userId: null, email: null, message: "Il glitch è fantastico", page: "/editor/abc", createdAt: "2026-07-19T09:30:00Z" },
  ] }) });
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [
    { id: "a1", userId: "u123456789", action: "export.png", targetId: null, meta: null, createdAt: "2026-07-19T10:05:00Z" },
    { id: "a2", userId: "u987654321", action: "template.use", targetId: null, meta: "page", createdAt: "2026-07-19T09:50:00Z" },
    { id: "a3", userId: "u987654321", action: "project.create", targetId: "p1", meta: "Nuovo design", createdAt: "2026-07-19T09:00:00Z" },
  ] }) });
});
await shot.addInitScript(() => { try { localStorage.setItem("immaginia.adminKey", "imm-setup-2026"); } catch {} });
await shot.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
await shot.waitForSelector('[data-testid="admin-stats"]', { timeout: 10000 });
await shot.waitForTimeout(500);
await scattoDiagnostico(shot, { path: "e2e/out-admin-final.png", fullPage: true });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
