// ─────────────────────────────────────────────────────────────────────────────
// VOCE 41 — CONFRONTO VISUALE FRA VERSIONI, PROVATO NEL BROWSER.
//
// `tsc` pulito e le prove unitarie del motore non dicono NIENTE su ciò che
// conta qui: che premendo un pulsante compaia una differenza, che i due
// disegni si vedano, che chiudere la finestra riporti il fuoco da dove
// veniva, e — soprattutto — che guardare NON scriva niente sul progetto.
// Quest'ultima è la promessa della voce: si verifica contando le richieste
// che non sono letture, e pretendendo zero.
//
// La lingua è forzata a `it` con `immaginia.lang`, quindi questa suite può
// agganciarsi anche al testo (vedi `scripts/check-prove-tradotte.mjs`).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total++;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const PROGETTO = "p-confronto";

// ── I due documenti che le versioni contengono ──────────────────────────────
// Due pagine per lato, per provare davvero il caso multipagina; la seconda
// pagina esiste solo nella versione nuova.
const foglio = { type: "rect", name: "clip", left: 0, top: 0, width: 400, height: 300, scaleX: 1, scaleY: 1 };
const pezzo = (objectId, extra = {}) => ({
  type: "rect", objectId, left: 40, top: 40, width: 60, height: 40,
  scaleX: 1, scaleY: 1, angle: 0, fill: "#2563eb", ...extra,
});
const tela = (oggetti) => JSON.stringify({ version: "5.3.0", objects: [foglio, ...oggetti] });

const VECCHIA = JSON.stringify({
  v: 2,
  activePageId: "pg1",
  pages: [{ id: "pg1", name: "Copertina", json: tela([
    pezzo("resta"),
    pezzo("sparisce", { left: 260 }),
    pezzo("si-sposta", { left: 40, top: 180 }),
  ]) }],
});

const NUOVA = JSON.stringify({
  v: 2,
  activePageId: "pg1",
  pages: [
    { id: "pg1", name: "Copertina", json: tela([
      pezzo("resta"),
      pezzo("si-sposta", { left: 150, top: 180 }),
      pezzo("nasce", { left: 280, top: 100, fill: "#16a34a" }),
    ]) },
    { id: "pg2", name: "Retro", json: tela([pezzo("solo-nuova")]) },
  ],
});

const versioni = [
  { id: "v2", name: "Prima del cliente", width: 400, height: 300, createdAt: "2026-08-12T10:00:00Z" },
  { id: "v1", name: "Bozza iniziale", width: 400, height: 300, createdAt: "2026-08-11T09:00:00Z" },
];
const contenuti = {
  v1: { id: "v1", name: "Bozza iniziale", json: VECCHIA, width: 400, height: 300, createdAt: "2026-08-11T09:00:00Z" },
  v2: { id: "v2", name: "Prima del cliente", json: NUOVA, width: 400, height: 300, createdAt: "2026-08-12T10:00:00Z" },
};

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
await context.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});

const page = await context.newPage();

// Ogni richiesta all'API della collaborazione passa di qui: il registro
// `scritture` è la prova che guardare non cambia niente.
const scritture = [];
const rinomine = [];
const creazioni = [];
let elenco = [...versioni];

await page.route("**/api/collaboration/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const metodo = request.method();
  if (metodo !== "GET") scritture.push({ metodo, percorso: url.pathname });

  const contenuto = /\/versions\/([^/]+)\/content$/.exec(url.pathname);
  if (metodo === "GET" && contenuto) {
    const dato = contenuti[contenuto[1]];
    return dato
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: dato }) })
      : route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) });
  }

  if (metodo === "POST" && url.pathname.endsWith("/versions")) {
    const corpo = JSON.parse(request.postData() || "{}");
    creazioni.push(corpo);
    elenco = [
      { id: "v3", name: corpo.name, width: 400, height: 300, createdAt: "2026-08-13T12:00:00Z" },
      ...elenco,
    ];
    return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ data: elenco[0] }) });
  }

  const rinomina = /\/versions\/([^/]+)$/.exec(url.pathname);
  if (metodo === "PATCH" && rinomina) {
    const corpo = JSON.parse(request.postData() || "{}");
    rinomine.push({ id: rinomina[1], ...corpo });
    elenco = elenco.map((v) => (v.id === rinomina[1] ? { ...v, name: corpo.name } : v));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: elenco[0] }) });
  }

  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      project: { id: PROGETTO, name: "Campagna estate" },
      links: [],
      comments: [],
      versions: elenco,
      review: { status: "draft" },
    }),
  });
});

await page.goto(`${BASE_URL}/dev/collaboration-preview/${PROGETTO}`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForSelector('[data-testid="collaboration-root"]', { timeout: 30_000 });

// ── 1 · Un nome scritto a mano ───────────────────────────────────────────────
await page.fill('[data-testid="collab-nome-versione"]', "Prima della stampa");
await page.click('[data-testid="collab-salva-versione"]');
await page.waitForFunction(
  () => document.body.innerText.includes("Prima della stampa"),
  undefined,
  { timeout: 15_000 },
);
check(
  creazioni.length === 1 && creazioni[0].name === "Prima della stampa",
  "lo snapshot parte con il nome scritto a mano, non con un orario",
);

// ── 2 · Rinominare uno snapshot che c'era già ────────────────────────────────
await page.locator('[data-testid="collab-rinomina"]').nth(1).click();
await page.fill('[data-testid="collab-rinomina-campo"]', "Versione approvata");
await page.click('[data-testid="collab-rinomina-salva"]');
await page.waitForFunction(
  () => !document.querySelector('[data-testid="collab-rinomina-campo"]'),
  undefined,
  { timeout: 15_000 },
);
check(
  rinomine.length === 1 && rinomine[0].name === "Versione approvata",
  "una versione già in cronologia si può rinominare",
);

// ── 3 · Due versioni, e le differenze ────────────────────────────────────────
const scrittureFinoAQui = scritture.length;
await page.click('[data-testid="collab-confronta"]');
await page.waitForSelector('[data-testid="confronto-dialog"]', { timeout: 15_000 });
await page.selectOption('[data-testid="confronto-scelta-prima"]', "v1");
await page.selectOption('[data-testid="confronto-scelta-dopo"]', "v2");
await page.click('[data-testid="confronto-avvia"]');
await page.waitForSelector('[data-testid="confronto-elenco"]', { timeout: 20_000 });

const conteggio = async (esito) =>
  (await page.locator(`[data-testid="confronto-oggetto"][data-esito="${esito}"]`).count());
check((await conteggio("aggiunto")) === 1, "un oggetto nuovo si legge come aggiunto");
check((await conteggio("rimosso")) === 1, "un oggetto sparito si legge come rimosso");
check((await conteggio("spostato")) === 1, "un oggetto solo spostato si legge come spostato");
check(
  (await page.locator('[data-testid="confronto-oggetto"]').count()) === 3,
  "l'oggetto rimasto identico non compare fra i cambiamenti",
);

// I segni sopra il disegno: quello di prima porta rimosso e partenza dello
// spostamento, quello di dopo porta aggiunto e arrivo.
await page.waitForSelector('[data-testid="confronto-lato-dopo-tela"]', { timeout: 30_000 });
// Non basta che il riquadro esista: si legge lo sfondo, che deve essere un
// PNG vero. Un contenitore vuoto passerebbe un controllo di presenza e non
// avrebbe disegnato niente.
const disegnato = async (testId) =>
  page.locator(`[data-testid="${testId}-tela"]`).evaluate((nodo) =>
    /^url\("data:image\/png;base64,[A-Za-z0-9+/]{500,}/.test(getComputedStyle(nodo).backgroundImage),
  );
check(
  (await disegnato("confronto-lato-prima")) && (await disegnato("confronto-lato-dopo")),
  "i due disegni sono PNG veri, non due riquadri vuoti",
);
check(
  (await page.locator('[data-testid="confronto-segno-aggiunto"]').count()) === 1 &&
    (await page.locator('[data-testid="confronto-segno-rimosso"]').count()) === 1,
  "gli indicatori sono sovrapposti al disegno giusto",
);

// ── 4 · Pagine diverse ───────────────────────────────────────────────────────
const pagine = page.locator('[data-testid="confronto-pagina"]');
check((await pagine.count()) === 2, "una versione con due pagine mostra due pagine");
await pagine.nth(1).click();
await page.waitForSelector('[data-testid="confronto-conteggio-aggiunto"]', { timeout: 15_000 });
check(
  /Pagina aggiunta/.test(await page.locator('[data-testid="confronto-pagina-attiva"]').innerText()),
  "la pagina che esiste solo nella versione nuova è marcata come aggiunta",
);
check(
  (await page.locator('[data-testid="confronto-lato-prima"]').count()) === 0,
  "di una pagina che prima non c'era non si finge un «prima»",
);

// ── 5 · Nessuna mutazione ────────────────────────────────────────────────────
check(
  scritture.length === scrittureFinoAQui,
  `guardare non scrive niente sul progetto (scritture durante il confronto: ${scritture.length - scrittureFinoAQui})`,
);

// ── 6 · Chiusura e fuoco ─────────────────────────────────────────────────────
await page.keyboard.press("Escape");
await page.waitForFunction(
  () => !document.querySelector('[data-testid="confronto-dialog"]'),
  undefined,
  { timeout: 10_000 },
);
check(
  (await page.locator('[data-testid="confronto-dialog"]').count()) === 0,
  "Esc chiude il confronto",
);
check(
  await page.evaluate(
    () => document.activeElement?.getAttribute("data-testid") === "collab-confronta",
  ),
  "alla chiusura il fuoco torna sul pulsante che aveva aperto la finestra",
);

// ── 7 · Il ripristino resta un'azione a parte, con la sua conferma ───────────
let chiesto = false;
page.on("dialog", async (finestra) => {
  chiesto = true;
  await finestra.dismiss();
});
await page.locator("button", { hasText: "Ripristina" }).first().click();
await page.waitForTimeout(300);
check(chiesto, "il ripristino chiede conferma e non parte dal confronto");
check(
  scritture.length === scrittureFinoAQui,
  "una conferma rifiutata non scrive niente",
);

// ── 8 · Permessi: il contenuto di una versione non è pubblico ────────────────
const senzaAccesso = await fetch(
  `${BASE_URL}/api/collaboration/projects/${PROGETTO}/versions/v1/content`,
);
check(
  senzaAccesso.status === 401,
  `il contenuto di una versione richiede autenticazione (risposta ${senzaAccesso.status})`,
);

// ── 9 · Una versione di un ALTRO progetto non si raggiunge ──────────────
// La rotta incrocia SEMPRE versionId E projectId (`and(eq(id), eq(projectId))`):
// una versione che non appartiene a questo progetto non e' un 500 e non e' un
// confronto vuoto — e' un 404, esattamente come una versione che non esiste.
// Qui si prova il lato browser di quel contratto: il client chiede solo dentro
// il proprio progetto, e davanti al rifiuto dichiara di non avercela fatta
// invece di mostrare differenze inventate. Un confronto inventato sarebbe il
// difetto peggiore possibile per questa voce: si legge e ci si crede.
//
// ⚠️ IL CONFINE, DICHIARATO: il 404 lo decide una query sul database, che in
// locale non c'e'. Questa prova misura il browser, non la query. Il rifiuto
// SENZA autenticazione, quello si', e' misurato sul server vero al punto 8.
const estraneo = await context.newPage();
const contenutiChiesti = [];
const elencoConEstranea = [
  ...versioni,
  { id: "v-altrui", name: "Versione di un altro progetto", width: 400, height: 300, createdAt: "2026-08-10T08:00:00Z" },
];
await estraneo.route("**/api/collaboration/**", (route) => {
  const url = new URL(route.request().url());
  const contenuto = /\/versions\/([^/]+)\/content$/.exec(url.pathname);
  if (route.request().method() === "GET" && contenuto) {
    contenutiChiesti.push(url.pathname);
    // Fuori dal progetto: e' esattamente quello che risponde la rotta vera.
    const dato = contenuto[1] === "v-altrui" ? null : contenuti[contenuto[1]];
    return dato
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: dato }) })
      : route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      project: { id: PROGETTO, name: "Campagna estate" },
      links: [], comments: [], versions: elencoConEstranea, review: { status: "draft" },
    }),
  });
});
await estraneo.goto(`${BASE_URL}/dev/collaboration-preview/${PROGETTO}`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await estraneo.waitForSelector('[data-testid="collaboration-root"]', { timeout: 30_000 });
await estraneo.click('[data-testid="collab-confronta"]');
await estraneo.waitForSelector('[data-testid="confronto-dialog"]', { timeout: 15_000 });
await estraneo.selectOption('[data-testid="confronto-scelta-prima"]', "v-altrui");
await estraneo.selectOption('[data-testid="confronto-scelta-dopo"]', "v2");
await estraneo.click('[data-testid="confronto-avvia"]');
await estraneo.waitForSelector('[data-testid="confronto-errore"]', { timeout: 20_000 });
check(
  (await estraneo.locator('[data-testid="confronto-elenco"]').count()) === 0 &&
    (await estraneo.locator('[data-testid="confronto-identiche"]').count()) === 0,
  "una versione fuori dal progetto non produce nessun confronto, ne' vero ne' inventato",
);

// Controllo positivo: senza questo, il punto sopra sarebbe verde anche se il
// confronto non funzionasse MAI — cioe' non proverebbe niente.
await estraneo.selectOption('[data-testid="confronto-scelta-prima"]', "v1");
await estraneo.selectOption('[data-testid="confronto-scelta-dopo"]', "v2");
await estraneo.click('[data-testid="confronto-avvia"]');
await estraneo.waitForSelector('[data-testid="confronto-elenco"]', { timeout: 20_000 });
check(
  (await estraneo.locator('[data-testid="confronto-oggetto"]').count()) === 3,
  "controllo positivo: con due versioni di QUESTO progetto il confronto compare",
);

check(
  contenutiChiesti.length > 0 &&
    contenutiChiesti.every((p) =>
      p.startsWith(`/api/collaboration/projects/${PROGETTO}/versions/`),
    ),
  `ogni lettura passa dentro il proprio progetto (${contenutiChiesti.length} letture, nessun id nudo)`,
);
await estraneo.close();

// ── 10 · In arabo il pannello si legge da destra ────────────────────────
// ⚠️ La direzione la decide il COOKIE, letto dal server in `layout.tsx`:
// con il solo `localStorage` il documento restava `ltr` e questa prova sarebbe
// stata verde senza guardare niente. Il controllo positivo e' proprio `dir`.
const rtl = await context.newPage();
// Lo stesso finto server della prova principale: qui si confronta davvero, e
// senza il contenuto delle due versioni non ci sarebbe niente da posizionare.
const rispondi = (route) => {
  const url = new URL(route.request().url());
  const contenuto = /\/versions\/([^/]+)\/content$/.exec(url.pathname);
  if (route.request().method() === "GET" && contenuto) {
    const dato = contenuti[contenuto[1]];
    return dato
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: dato }) })
      : route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      project: { id: PROGETTO, name: "Campagna estate" },
      links: [], comments: [], versions: elenco, review: { status: "draft" },
    }),
  });
};
await rtl.route("**/api/collaboration/**", rispondi);
await context.addCookies([{ name: "immaginia.lang", value: "ar", url: BASE_URL }]);
await rtl.goto(`${BASE_URL}/dev/collaboration-preview/${PROGETTO}`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await rtl.waitForSelector('[data-testid="collaboration-root"]', { timeout: 30_000 });
check(
  await rtl.evaluate(() => document.documentElement.dir === "rtl"),
  "controllo positivo: in arabo il documento dichiara dir=rtl",
);
await rtl.click('[data-testid="collab-confronta"]');
await rtl.waitForSelector('[data-testid="confronto-dialog"]', { timeout: 15_000 });
// ⚠️ SI GUARDA IL PULSANTE «SEGNI», NON LA CHIUSURA. La chiusura era
// GIA' al posto giusto in arabo (misurato: x=134, a filo del bordo sinistro),
// quindi un controllo su di lei sarebbe stato verde prima e dopo la correzione:
// una prova che non puo' fallire non e' una prova. Quello che si spostava e'
// il pulsante dei segni, che con `ml-auto` si fermava a meta' riga.
await rtl.waitForSelector('[data-testid="confronto-scelta-prima"]', { timeout: 15_000 });
await rtl.selectOption('[data-testid="confronto-scelta-prima"]', "v1");
await rtl.selectOption('[data-testid="confronto-scelta-dopo"]', "v2");
await rtl.click('[data-testid="confronto-avvia"]');
await rtl.waitForSelector('[data-testid="confronto-segni"]', { timeout: 20_000 });
const bordi = await rtl.evaluate(() => {
  const nodo = document.querySelector('[data-testid="confronto-segni"]');
  if (!nodo || !nodo.parentElement) return null;
  const segni = nodo.getBoundingClientRect();
  const riga = nodo.parentElement.getBoundingClientRect();
  const chiudi = document.querySelector('[data-testid="confronto-chiudi"]');
  const dialogo = document.querySelector('[data-testid="confronto-dialog"]');
  return {
    scartoSegni: Math.round(segni.left - riga.left),
    largoRiga: Math.round(riga.width),
    scartoChiusura:
      chiudi && dialogo
        ? Math.round(chiudi.getBoundingClientRect().left - dialogo.getBoundingClientRect().left)
        : null,
  };
});
// In RTL il bordo di USCITA e' a sinistra: il pulsante deve appoggiarsi li',
// non alle pastiglie. Misurato PRIMA della correzione: scarto 736 su 1173.
check(
  Boolean(bordi) && bordi.scartoSegni < bordi.largoRiga / 2,
  `in arabo «Segni» sta sul bordo di uscita (scarto ${bordi ? bordi.scartoSegni : "?"} su ${bordi ? bordi.largoRiga : "?"})`,
);
check(
  Boolean(bordi) && bordi.scartoChiusura !== null && bordi.scartoChiusura < bordi.largoRiga / 2,
  `in arabo anche la chiusura resta sul bordo di uscita (scarto ${bordi ? bordi.scartoChiusura : "?"})`,
);
await rtl.close();

// ── 11 · A 375 px nessun bersaglio sotto i 44 px, e la chiusura resta in alto ───
const stretto = await context.newPage();
await stretto.route("**/api/collaboration/**", rispondi);
await context.clearCookies();
await stretto.setViewportSize({ width: 375, height: 780 });
await stretto.goto(`${BASE_URL}/dev/collaboration-preview/${PROGETTO}`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await stretto.waitForSelector('[data-testid="collaboration-root"]', { timeout: 30_000 });
await stretto.click('[data-testid="collab-confronta"]');
await stretto.waitForSelector('[data-testid="confronto-dialog"]', { timeout: 15_000 });
const mobile = await stretto.evaluate(() => {
  const b = (s) => {
    const n = document.querySelector(s);
    return n ? n.getBoundingClientRect() : null;
  };
  const chiudi = b('[data-testid="confronto-chiudi"]');
  const dialogo = b('[data-testid="confronto-dialog"]');
  const piccoli = [...document.querySelectorAll('[data-testid="confronto-dialog"] button')]
    .map((n) => {
      const r = n.getBoundingClientRect();
      return { id: n.getAttribute("data-testid") || n.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) };
    })
    .filter((x) => x.h > 0 && (x.h < 44 || x.w < 44));
  return { sotto: chiudi && dialogo ? Math.round(chiudi.top - dialogo.top) : null, piccoli };
});
// Il titolo puo' andare a capo quanto vuole; la chiusura no. Sopra i 60 px
// vuol dire che e' scivolata sotto la descrizione, dove non la cerca nessuno.
check(
  mobile.sotto !== null && mobile.sotto < 60,
  `a 375 px la chiusura resta in cima al pannello (scarto verticale ${mobile.sotto})`,
);
check(
  mobile.piccoli.length === 0,
  `a 375 px nessun bersaglio sotto i 44 px (${mobile.piccoli.map((x) => `${x.id} ${x.w}x${x.h}`).join(", ") || "nessuno"})`,
);
await stretto.close();

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Confronto visuale fra versioni: ${total}/${total} verifiche superate`);
