// ─────────────────────────────────────────────────────────────────────────────
// LE CHIAVI ESTRATTE NON DEVONO COMPARIRE GREZZE SULLO SCHERMO (7/8, voce 32)
//
// ── PERCHÉ ESISTE ──
// `src/lib/i18n/en.ts` è l'unico dizionario dentro il pacchetto iniziale, ed è
// il tappo che impedisce all'editor di crescere. Lo si sta svuotando un gruppo
// alla volta: le chiavi di una superficie che l'editor non mostra mai escono in
// un `en-<gruppo>.ts` che quella superficie **registra all'import**.
//
// Se una superficie usa le sue chiavi ma nessuno registra il pezzo, `t()` non
// trova niente e mostra **la chiave**: «account.usage.small» al posto di «Piccola
// impresa». Non è un errore, non è un rosso: è testo sbagliato sullo schermo di
// qualcuno, e lo vedrebbe Marco in produzione.
//
// ── PERCHÉ NON BASTA IL CONTROLLO CHE C'È GIÀ ──
// `check-quality-budgets.mjs` verifica la stessa cosa **leggendo il codice**: chi
// usa il prefisso deve registrare il modulo. È utile e trova il caso comune, ma
// legge il sorgente — e il sorgente non dice se l'ordine di esecuzione a runtime
// mette la registrazione prima del primo `t()`, né vede le chiavi costruite a
// runtime (`` `quest.${x}` ``), che quel controllo stesso dichiara di non poter
// vedere. Questa prova guarda i pixel: è la stessa distinzione di
// `smoke-elaborazione` — un controllo verifica che il cablaggio ESISTA, l'altro
// che PRODUCA qualcosa.
//
// ── ⚠️ L'ELENCO SI DERIVA DAI FILE, NON È SCRITTO A MANO ──
// I gruppi da estrarre erano 88 e ne restano 25: un elenco di pagine scritto a
// mano resterebbe indietro al primo gruppo nuovo, e la prova continuerebbe a
// dire verde su una copertura che si è ristretta. Qui i gruppi si LEGGONO da
// `src/lib/i18n/en-*.ts`: se ne compare uno senza una pagina che lo mostri,
// questa prova diventa **rossa** e chiede dove guardare. È la stessa forma del
// controllo del manifesto degli strumenti lenti.
// ─────────────────────────────────────────────────────────────────────────────
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ── Dove si vede ogni gruppo ────────────────────────────────────────────────
// Una pagina per gruppo, quella che mostra davvero quelle stringhe. Le pagine
// della dashboard stanno dietro `useSession()`, quindi si usa la loro anteprima
// `/dev/*` — che rende solo con `NEXT_PUBLIC_E2E=true` e in produzione fa 404.
const PAGINE = {
  auth: [
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password?token=prova",
    "/verify-email?token=prova",
  ],
  account: ["/dev/account-preview"],
  // ⚠️ Gruppo nato il 10/8 con le chiavi `oauth.*` in `en-auth.ts`. La
  // pagina vera (`/oauth/authorize`) pretende sessione, client registrato e
  // richiesta firmata: in prova rimanda all'accesso, quindi le sue stringhe
  // non le guarderebbe nessuno. Si monta dall'anteprima.
  oauth: ["/dev/consenso-oauth-preview"],
  // ⚠️ Gruppo nato il 24/8 col trasloco della scheda MCP in /admin (f4d94b14).
  // La pagina vera pretende la sessione superuser o la chiave d'avvio: senza,
  // /admin mostra solo il modulo della chiave e la scheda non c'è. Come per
  // «oauth», si guarda dall'anteprima — che monta il blocco APERTO, perché un
  // <details> chiuso non consegna il suo testo a `innerText`.
  mcp: ["/dev/mcp-preview"],
  // ⚠️ Gruppo nato con la voce 265, «Crea con l'AI» in /admin → Blog. La
  // pagina vera pretende la sessione superuser: senza, /admin mostra solo il
  // modulo della chiave e il pannello non c'e'. Il 2/9 questo gruppo era
  // l'unico senza pagina, e questa prova lo diceva — l'anteprima e' la stessa
  // strada gia' battuta da «oauth» e «mcp».
  blogAi: ["/dev/blog-ai-preview"],
  an: ["/dev/analytics-preview"],
  support: ["/dev/support-preview"],
  rep: ["/dev/reputazione-preview"],
  video: ["/video"],
  vva: ["/converti-video-audio"],
  // voce 32, 17/8: i tre scaffali nuovi — si vedono dove si usano davvero
  np: ["/demo"],
  planner: ["/demo"],
  settings: ["/demo"],
  cockpit: ["/dev/dashboard-preview"],
  dash: ["/dev/dashboard-preview"],
  // voce 132, 19/8: il selettore tema vive nella barra della Dashboard
  tema: ["/dev/dashboard-preview"],
  social: ["/gallery", "/dev/dashboard-preview"],
  // ── Il gruppo nato il 13/8 con la voce 36 ──────────────────────────────
  // ⚠️ Le chiavi `contatti.*` vivono dentro `en-social.ts`, ma qui i gruppi si
  // derivano dal PREFISSO: «contatti» è un gruppo a sé e vuole la sua pagina.
  // `/contatti` si apre SENZA account — da sloggato mostra titolo, descrizione
  // e l'invito ad accedere — quindi le sue stringhe qualcuno le guarda davvero.
  contatti: ["/contatti"],
  // ⚠️ Ha un segmento dinamico: `/dev/collaboration-preview` da solo è 404, e
  // il controllo sulle chiavi grezze passava perché non c'era niente da
  // leggere. È il motivo per cui accanto c'è sempre la misura dei caratteri.
  collab: ["/dev/collaboration-preview/anteprima"],
  board: ["/dev/board-preview"],
  // VOCE 154 (gemella): le chiavi table.* vivono nell editor; la tranche 2
  // (il pannello di modifica) le montera — per ora la superficie editor e
  // /demo, come per np e planner.
  table: ["/demo"],
  // ── I tre gruppi usciti l'8/8 (voce 32) ────────────────────────────────
  // Ognuno ha la superficie che lo mostra davvero: senza una pagina dove
  // guardarlo, l'estrazione sarebbe verde e le chiavi grezze le vedrebbe solo
  // un utente.
  // ⚠️ La chiave è «brand», non «brandkit»: il gruppo si deriva dal PREFISSO
  // delle chiavi (`brand.*`), non dal nome del file che le contiene. Scritto
  // col nome del file, questo controllo era rosso.
  notif: ["/dev/notif-preview"],
  // ── La coda lunga della voce 32, uscita il 12/9 (lettera 263) ──────────
  // Ogni prefisso nuovo ha la superficie che lo mostra davvero: /admin
  // senza chiave d'avvio mostra il modulo (dichiarato, come per blogAi);
  // la dashboard e le sue anteprime /dev/* coprono il resto.
  admin: ["/admin"],
  quality: ["/dev/dashboard-preview"],
  attivita: ["/dev/dashboard-preview"],
  data: ["/dev/dashboard-preview"],
  premi: ["/dev/dashboard-preview"],
  messages: ["/messages", "/contatti"],
  nav: ["/contatti", "/gallery"],
  collections: ["/gallery"],
  tags: ["/d"],
  a11y: ["/video"],
  memories: ["/memories"],
  footer: ["/sign-in", "/sign-up"],

  // ── Il gruppo uscito il 2/9 (voce 32, incarico 58) ────────────────────
  // ⚠️ `blogAi` si vede solo in /admin, che pretende la chiave d'avvio: senza, la pagina mostra il modulo della chiave e le stringhe del gruppo non si vedono — dichiarato, come per `ordine` e `quest`.
  blogAi: ["/admin"],
  brand: ["/dev/brand-kit-preview"],
  todo: ["/dev/dashboard-preview"],
  gallery: ["/gallery"],
  // ── Il gruppo uscito il 9/8 per pagare la barra legata all'account ──
  // ⚠️ La superficie vera e' , che pero' vuole un disegno pubblicato:
  // senza, la sezione non si monta e questo controllo passerebbe **perche' non
  // c'e' niente da leggere**. Per questo c'e' un'anteprima che la monta sempre.
  critique: ["/dev/critica-preview"],
  // ── Il gruppo uscito l'8/8 con la schermata d'ordine ───────────────────
  // ⚠️ `/acquista` si apre SENZA account e mostra «i piani a pagamento non
  // sono ancora attivi»: e' vero per chiunque, oggi, ed e' il motivo per cui
  // dentro la pagina il controllo sui piani spenti sta PRIMA di quello
  // sull'accesso. Dietro l'accesso questa riga sarebbe verde su una pagina che
  // la prova non ha mai potuto guardare.
  ordine: ["/acquista"],
  // ── Il gruppo uscito il 9/8 per pagare la scala proporzionale (voce 32) ──
  // Le 78 chiavi di `quest.*` le mostra il pannello Quest della Dashboard, che
  // l'anteprima di sviluppo monta col contenuto vero. ⚠️ Le altre due
  // superfici che le usano — la pagina dell'attestato pubblico e la sua
  // immagine social — vogliono un token vero, quindi qui non si aprono: e'
  // scritto perche' resti chiaro che quel pezzo NON e' guardato da questa
  // prova, invece di sembrarlo.
  quest: ["/dev/dashboard-preview"],
  // ── I 50 gruppi dei pannelli dell'editor (voce 82) ──────────────────────
  // Si vedono tutti su `/demo`, l'unica superficie dell'editor senza account.
  // ⚠️ Qui si prova che la superficie NON mostra chiavi grezze appena aperta;
  // la prova profonda — che dentro OGNI pannello ci sia il testo — la fanno le
  // suite dei pannelli (smoke-mask-shapes, smoke-clone-stamp, smoke-animate,
  // smoke-barcode-artistico, smoke-diagramma-testo…), che aprono il pannello e
  // leggono quello che c'e' scritto dentro.
  ai: ["/demo"],
  animate: ["/demo"],
  barcode: ["/demo"],
  bc: ["/demo"],
  bg: ["/demo"],
  blocks: ["/demo"],
  bulk: ["/demo"],
  buttons: ["/demo"],
  collage: ["/demo"],
  color: ["/demo"],
  ctx: ["/demo"],
  decor: ["/demo"],
  demo: ["/demo"],
  diagram: ["/demo"],
  dock: ["/demo"],
  draw: ["/demo"],
  editor: ["/demo"],
  // Gruppo «elab» (le scritte dell'overlay di elaborazione): si vedono nel
  // guscio dell'editor mentre un'operazione gira — ingrandisci dal 7/8,
  // vectorizza col censimento bucket 1. La pagina dove «si vedono» e` /demo
  // come gli altri gruppi dell'editor.
  elab: ["/demo"],
  // Gruppo «apps» (Fase 2): le card del pannello App — si vedono aprendo
  // l'omonimo strumento nella rail, cioe` su /demo come gli altri gruppi.
  apps: ["/demo"],
  effects: ["/demo"],
  elements: ["/demo"],
  fill: ["/demo"],
  filters: ["/demo"],
  font: ["/demo"],
  frames: ["/demo"],
  fx: ["/demo"],
  help: ["/demo"],
  hero: ["/demo"],
  layers: ["/demo"],
  magicEraser: ["/demo"],
  magicLayers: ["/demo"],
  mask: ["/demo"],
  mockup: ["/demo"],
  navbar: ["/demo"],
  note: ["/demo"],
  opacity: ["/demo"],
  palette: ["/demo"],
  pen: ["/demo"],
  presenter: ["/demo"],
  props: ["/demo"],
  qr: ["/demo"],
  removeBg: ["/demo"],
  sc: ["/demo"],
  shapes: ["/demo"],
  share: ["/demo"],
  stamp: ["/demo"],
  stats: ["/demo"],
  stickers: ["/demo"],
  strokeColor: ["/demo"],
  strokeWidth: ["/demo"],
  styles: ["/demo"],
  text: ["/demo"],
  toolbar: ["/demo"],
  wand: ["/demo"],
  watermark: ["/demo"],
  // ⚠️ Gruppo nato il 28/8 con la voce 243: le chiavi `frame.*` NON sono
  // nodi di testo — si DISEGNANO dentro la cornice vuota sul canvas
  // (fillText del segnaposto). La pagina dove «si vedono» è l'editor della
  // demo: il pittogramma e i testi d'invito sono lì, dipinti.
  frame: ["/demo"],
  // ⚠️ Due prefissi di en-editor.ts senza pagina: la smoke era rossa su di
  // loro prima della voce 32 dell'incarico 58 — sono pannelli dell'editor
  // come i cinquanta sopra, e si vedono su /demo allo stesso modo.
  spell: ["/demo"],
  media: ["/demo"],
  campaign: ["/demo"],
  workflow: ["/demo", "/review/i18n-local-review"],
  scarica: ["/demo"],
  // I messaggi di esito appartengono alla traduzione delle immagini nell'AI.
  traduci: ["/demo"],
  billing: ["/dev/dashboard-preview"],
  review: ["/review/i18n-local-review"],
  ospite: ["/review/i18n-local-review/modifica"],
};

const dirI18n = path.join(process.cwd(), "src", "lib", "i18n");
const gruppi = readdirSync(dirI18n)
  .filter((f) => /^en-.+\.ts$/.test(f))
  .flatMap((f) => [
    ...new Set(
      [...readFileSync(path.join(dirI18n, f), "utf8").matchAll(/^\s*"([a-zA-Z0-9]+)\./gm)].map(
        (m) => m[1],
      ),
    ),
  ]);

console.log(`\n── gruppi estratti da en.ts: ${gruppi.join(", ")} ──\n`);

// ⚠️ Prima di aprire il browser: ogni gruppo estratto ha una pagina? Un gruppo
// senza pagina non è un buco piccolo — è l'unico gruppo di cui nessuno vedrebbe
// le chiavi grezze prima dell'utente.
for (const g of gruppi) {
  check(Array.isArray(PAGINE[g]) && PAGINE[g].length > 0, `il gruppo «${g}» ha una pagina dove si vede`);
}

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ locale: "en-US" });

// Queste porte richiedono dati: il contratto viene simulato solo per il gettone
// della prova. Nessuna richiesta di revisione raggiunge un database remoto.
const progettoI18n = {
  id: "i18n-local", name: "Local translation check", json: "", width: 900,
  height: 900, thumbnailUrl: null, userId: "local", updatedAt: "2026-09-07T00:00:00Z",
};
await ctx.route("**/api/collaboration/review/i18n-local-review**", (route) => {
  const guest = new URL(route.request().url()).pathname.endsWith("/progetto");
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(
    guest ? { data: progettoI18n } : {
      project: progettoI18n, role: "approver", expiresAt: "2030-01-01T00:00:00Z",
      comments: [], versions: [], review: { status: "in_review", revision: "a".repeat(64), receipts: [] },
    },
  ) });
});
await ctx.route("**/api/subscriptions/current**", (route) => route.fulfill({
  status: 200, contentType: "application/json",
  body: JSON.stringify({ data: { active: true, stato: "in-ritardo", puoAprire: true, puoCreare: true } }),
}));

// VOCE 243: il gruppo «frame» si vede nell'editor della demo, ma SOLO con il
// pannello Cornici aperto (nella rail di default è spento). Con il pannello
// acceso la pagina mostra i suggerimenti del gruppo, e il pittogramma con i
// suoi testi è disegnato nella cornice vuota.
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "en");
    localStorage.setItem("immaginia.onboarding.v1", "1");
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ frames: true, bulk: true }));
  } catch {}
});

// Una chiave grezza si riconosce da sola: prefisso noto, punto, e nessuno
// spazio. Il confronto è ristretto ai prefissi ESTRATTI, così una frase inglese
// che contiene un punto non produce falsi rossi.
const SPIA = new RegExp(`\\b(${gruppi.join("|")})\\.[a-zA-Z0-9_]+(\\.[a-zA-Z0-9_]+)*`, "g");

// ⚠️ Una pagina si apre UNA volta sola, anche se la dichiarano cinquanta gruppi
// (i pannelli dell'editor stanno tutti su `/demo`). Aprirla cinquanta volte non
// aggiungeva un controllo: aggiungeva cinquanta minuti.
const perPagina = new Map();
for (const [gruppo, pagine] of Object.entries(PAGINE)) {
  if (!gruppi.includes(gruppo)) continue; // gruppo non ancora estratto: niente da provare
  for (const url of pagine) {
    if (!perPagina.has(url)) perPagina.set(url, []);
    perPagina.get(url).push(gruppo);
  }
}

{
  for (const [url, suoi] of perPagina) {
    const gruppo = suoi.length > 3 ? `${suoi.length} gruppi` : suoi.join(", ");
    const page = await ctx.newPage();
    let testo = "";
    try {
      await page.goto(BASE_URL + url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      // Il dizionario si carica dopo il mount: senza attesa si legge la pagina
      // prima che `t()` abbia qualcosa da dire, e ogni chiave sembra grezza.
      // L'editor della demo monta pigro (fabric, dizionari extra): il
      // DOMContentLoaded lo becca ancora sul giradischi. Si aspetta che la
      // rete si acquieti — con il vecchio attesa come minimo garantito.
      await page
        .waitForLoadState("networkidle", { timeout: 8_000 })
        .catch(() => {});
      await page.waitForTimeout(1200);
      testo = await page.evaluate(() => document.body.innerText);
      if (url === "/demo") {
        await page.getByRole("button", { name: "Guided workflows", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Guided workflows", exact: true });
        await dialog.waitFor();
        testo += "\n" + await dialog.innerText();
        await dialog.getByRole("button", { name: "Close", exact: true }).click();
        await page.getByTestId("sidebar-bulk").click();
        await page.getByTestId("bulk-file").setInputFiles({
          name: "i18n.csv", mimeType: "text/csv", buffer: Buffer.from("id,name,price\nA,Example,9"),
        });
        await page.getByText("Campaigns you can update", { exact: true }).waitFor();
        testo += "\n" + await page.locator("body").innerText();
        await page.getByRole("button", { name: "Export", exact: true }).click();
        await page.getByTestId("pannello-scarica").waitFor();
        testo += "\n" + await page.getByTestId("pannello-scarica").innerText();
      }
      if (url === "/review/i18n-local-review") {
        await page.getByTestId("review-name").waitFor();
        testo = await page.locator("body").innerText();
      }
      if (url === "/review/i18n-local-review/modifica") {
        await page.getByTestId("ospite-nome").waitFor();
        testo = await page.locator("body").innerText();
      }
    } catch (e) {
      check(false, `${url} si apre (${String(e).split("\n")[0]})`);
      await page.close();
      continue;
    }
    const grezze = [...new Set(testo.match(SPIA) || [])];
    check(testo.trim().length > 60, `${url} rende del testo (${testo.trim().length} caratteri)`);
    check(grezze.length === 0, `${url} [${gruppo}] senza chiavi grezze${grezze.length ? `: ${grezze.slice(0, 6).join(", ")}` : ""}`);
    await page.close();
  }
}

await ctx.close();
await browser.close();

console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
