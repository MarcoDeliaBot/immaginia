// SOCIAL S1: la galleria pubblica, /u/<handle>, e il bottone "Pubblica".
//
// ── PERCHE' QUESTO FILE ERA FERMO AL 20 LUGLIO (riparato il 27/7) ──
// Non era referenziato ne' in `package.json` ne' nei workflow: nessuno lo
// eseguiva. Nel frattempo `/esplora` e' stata rinominata `/gallery` (con un 301
// per i link gia' condivisi) e lo stato vuoto ha cambiato identificatore da
// `explore-empty` a `feed-empty`. Il file cercava una pagina che non esisteva
// piu' e nessuno se n'e' accorto per una settimana.
//
// Un test orfano e' PEGGIO di un test mancante: quello che manca si vede
// nell'elenco, quello che c'e' ma non gira da' la sensazione che una superficie
// sia coperta mentre non lo e'. Da oggi gira dentro `test:e2e:social`.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const DESIGNS = [
  { id: "d1", projectId: "p1", title: "Poster estate", thumbnailUrl: null, width: 800, height: 1000, likeCount: 3, authorName: "Marco Delia", authorHandle: "marco", authorImage: null },
  { id: "d2", projectId: "p2", title: "Post social", thumbnailUrl: null, width: 1000, height: 1000, likeCount: 0, authorName: "Ada", authorHandle: "ada", authorImage: null },
  { id: "d3", projectId: "p3", title: "Storia IG", thumbnailUrl: null, width: 1080, height: 1920, likeCount: 7, authorName: "Marco", authorHandle: "marco", authorImage: null },
];

// ═══ 0) il vecchio indirizzo continua a portare a casa ═══
// I link a /esplora sono stati condivisi per settimane: il 301 non e' un
// dettaglio di configurazione, e' la promessa che non si rompono.
console.log("— /esplora → /gallery (301) —");
{
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/esplora`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForURL(/\/gallery/, { timeout: 30000 });
  check(true, "il vecchio /esplora reindirizza alla galleria");
  await page.close();
}

// ═══ 1) galleria con dati ═══
console.log("— /gallery (con design) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: DESIGNS, nextPage: null }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="design-grid"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(await page.locator('[data-testid="public-design"]').count() === 3, "3 design nella galleria");
  const authorHref = await page.locator('[data-testid="design-author"]').first().getAttribute("href");
  check(authorHref === "/u/marco", `chip autore linka al profilo (${authorHref})`);
  await page.close();
}

// ═══ 2) galleria vuota ═══
console.log("— /gallery (vuota) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="feed-empty"]', { timeout: 30000 });
  check(true, "stato vuoto mostrato quando non ci sono design");
  await page.close();
}

// ═══ 3) /u/marco profilo pubblico ═══
console.log("— /u/marco (profilo) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      profile: { name: "Marco Delia", image: null, handle: "marco", bio: "Designer e founder di Immaginia.", country: "IT", website: "https://immaginia.com", publicEmail: "ciao@immaginia.com", links: ["https://instagram.com/immaginia"] },
      designs: DESIGNS.filter((d) => d.authorHandle === "marco"),
    }) }));
  await page.goto(`${BASE_URL}/u/marco`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="profile-header"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  check((await page.textContent('[data-testid="profile-handle"]')).includes("@marco"), "mostra @marco");
  const main = await page.textContent("main");
  check(/Designer e founder/.test(main), "mostra la bio");
  check(/Italia/.test(main), "mostra il paese localizzato (Italia)");
  check(await page.locator('[data-testid="design-grid"] [data-testid="public-design"]').count() === 2, "2 design pubblicati di marco");
  // sito + email cliccabili
  check(await page.locator('a[href="mailto:ciao@immaginia.com"]').count() === 1, "email pubblica cliccabile");
  await page.close();
}

// ═══ 4) /u/ghost non trovato ═══
console.log("— /u/ghost (404) —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) =>
    r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) }));
  await page.goto(`${BASE_URL}/u/ghost`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="profile-notfound"]', { timeout: 30000 });
  check(true, "profilo inesistente → stato 'non trovato'");
  await page.close();
}

// ═══ 5) Dashboard (anteprima dev): bottone Pubblica ═══
console.log("— Dashboard preview: Pubblica nel profilo —");
{
  const page = await ctx.newPage();
  const publishCalls = [];
  await page.route("**/api/social/publish/**", (r) => {
    publishCalls.push({ url: r.request().url(), method: r.request().method() });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, published: true, handle: "marco" }) });
  });

  await page.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 30000 });
  await page.waitForTimeout(500);

  // Il menu mostra UNA sola delle due voci, quella pertinente allo stato del
  // progetto. Prima le mostrava entrambe, e offrire «Pubblica» su una cosa gia'
  // pubblica e' un modo di far dubitare l'utente di aver capito lo stato.
  // Questo test pretendeva le due voci insieme: era fermo alla versione vecchia.
  // ── SI CHIAMA PER NOME, NON PER POSIZIONE (29/7) ─────────────────────────
  // Qui c'era `.first()` con accanto il commento «Locandina concerto, gia'
  // pubblica». Era vero finche' l'elenco era piatto e ordinato per data. La
  // release 50 ha introdotto le SEZIONI: le schede si raggruppano, quindi la
  // prima del DOM non e' piu' la piu' recente — e questa prova ha iniziato ad
  // aprire il menu di un progetto NON pubblicato, aspettando «Ritira» per
  // cinque secondi su una voce che non poteva esserci. `main` e' rimasto rosso
  // cinque commit.
  //
  // Un commento che dice quale scheda si sta usando non e' un controllo: il
  // commento resta giusto mentre il codice smette di esserlo. Se il test ha
  // bisogno del progetto pubblicato, lo nomina.
  const pubblica = page
    .locator('[data-testid="project-card"]', { hasText: "Locandina concerto" })
    .first();
  await pubblica.hover();
  await pubblica.locator('[data-testid="card-menu"]').click();
  await page.waitForSelector('[data-testid="unpublish-design"]', { timeout: 5000 });
  check(
    await page.locator('[data-testid="publish-design"]').count() === 0,
    "su un progetto gia' pubblico il menu offre solo «Ritira»",
  );
  // Ricarico invece di premere Escape: il menu Radix lascia dietro di se' uno
  // strato che intercetta il puntatore ancora per un attimo dopo la chiusura, e
  // il clic successivo finiva sulla miniatura. Una pagina pulita costa mezzo
  // secondo e toglie di mezzo un'attesa a tempo, che e' sempre una scommessa.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 30000 });
  await page.waitForTimeout(500);

  // E su uno privato, l'opposto — piu' la chiamata vera.
  // Stesso motivo del `.first()` qui sopra: `.nth(1)` non e' «il deck», e' «la
  // seconda scheda del DOM». Con le sezioni della release 50 le due cose hanno
  // smesso di coincidere, e la POST partiva per un altro progetto — il
  // controllo sull'id 2 era l'unico che se ne accorgeva. Serve proprio quella
  // scheda, perche' e' la multipagina: la si chiama per nome.
  const privata = page
    .locator('[data-testid="project-card"]', { hasText: "Deck lavoro ibrido" })
    .first();
  await privata.hover();
  await page.waitForTimeout(400);

  // ── LA SCHEDA MULTIPAGINA E' IL CASO CHE SI ROMPE ──
  // Su un deck, al passaggio del mouse compare l'anteprima a scorrimento delle
  // pagine a `z-20`: copriva la barra rapida e il menu, e le azioni NON
  // rispondevano. Nessun errore, il pulsante si vedeva — semplicemente il clic
  // finiva sulla miniatura. Contare i pulsanti non l'avrebbe mai trovato: si
  // chiede al browser CHI riceve davvero il puntatore in quel punto.
  const raggiungibile = await privata.locator('[data-testid="card-menu"]').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const sopra = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return sopra === el || el.contains(sopra);
  });
  check(raggiungibile, "su una scheda multipagina il menu riceve davvero il clic, non l'anteprima");

  // Il pulsante compare al passaggio del mouse: portare il puntatore SU DI LUI
  // prima di premere, altrimenti la miniatura intercetta il clic. Un `force`
  // qui avrebbe nascosto il problema invece di rispettare come funziona.
  const menuPrivata = privata.locator('[data-testid="card-menu"]');
  await menuPrivata.hover();
  await menuPrivata.click();
  await page.waitForSelector('[data-testid="publish-design"]', { timeout: 5000 });
  check(
    await page.locator('[data-testid="unpublish-design"]').count() === 0,
    "su un progetto privato il menu offre solo «Pubblica»",
  );
  await page.click('[data-testid="publish-design"]');
  await page.waitForTimeout(700);
  check(
    publishCalls.some((c) => /\/api\/social\/publish\/2$/.test(c.url) && c.method === "POST"),
    `POST /api/social/publish/<id> inviata (${publishCalls.length})`,
  );
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
