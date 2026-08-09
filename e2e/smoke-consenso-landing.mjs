// ─────────────────────────────────────────────────────────────────────────────
// IL CONSENSO, IL PIXEL, E LE DUE PAGINE NUOVE (30/7).
//
// ── LA VERIFICA CHE CONTA PIÙ DI TUTTE ──
// Che il pixel **non parta** senza un sì. Non «parta e si spenga»: non deve
// esistere nessuna richiesta verso Facebook finché qualcuno non ha acconsentito.
// Qui si guardano le richieste di rete vere, non lo stato di una variabile —
// perché è quello che vedrebbe un'autorità, ed è l'unica prova che vale.
//
// ── E CHE IL «NO» SIA UN NO ──
// Un banner che ripresenta la domanda a chi ha rifiutato è consenso per
// sfinimento. Si ricarica la pagina e si controlla che non torni.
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
const pg = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

/** Ogni richiesta verso Facebook/Meta: è questo che non deve succedere. */
const versoMeta = [];
/** E lo stesso per Google Analytics (3/8, voce 31). */
const versoGoogle = [];
pg.on("request", (r) => {
  const u = r.url();
  if (/facebook\.(net|com)|fbevents/.test(u)) versoMeta.push(u);
  if (/googletagmanager|google-analytics/.test(u)) versoGoogle.push(u);
});

try {
  // ═══ LE DUE PAGINE NUOVE ════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/prova`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-prova"]', { timeout: 30_000 });
  check(true, "la landing degli annunci si apre");
  const cta = await pg.locator('[data-testid="prova-cta"]').count();
  const link = await pg.locator("a").count();
  check(cta === 1, "ha il suo pulsante");
  check(
    link <= 2,
    `UNA COSA SOLA DA FARE: ${link} collegamenti in tutto — ogni altro è un modo di non iscriversi`,
  );
  const robots = await pg.getAttribute('meta[name="robots"]', "content");
  check(
    (robots ?? "").includes("noindex"),
    `la landing pubblicitaria non compete nei risultati con la home e /prezzi (${robots})`,
  );

  await pg.goto(`${BASE_URL}/beta`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-beta"]', { timeout: 30_000 });
  const scala = await pg.locator('[data-testid="beta-scala"]').textContent();
  check(
    (scala ?? "").includes("3") && (scala ?? "").includes("12"),
    `la scala dice i numeri decisi da Marco (${(scala ?? "").replace(/\s+/g, " ").slice(0, 60)})`,
  );
  // ⚠️ QUESTE ASSERZIONI CERCAVANO IL CRITERIO SBAGLIATO (aggiornate il 9/8).
  // Pretendevano «correzione» e «roadmap», cioè la formulazione che la pagina
  // aveva prima: due cose che decidiamo NOI, dopo. I Termini (sez. 23)
  // dichiarano invece tre condizioni verificabili, e i Termini sono il
  // documento vincolante. La prova che blindava la formulazione da superare
  // sarebbe diventata rossa sulla correzione: la si aggiorna insieme, o
  // proteggerebbe il difetto.
  const criterio = (await pg.locator('[data-testid="beta-criterio"]').innerText())
    .replace(/\s+/g, " ");
  check(
    /tutte e tre/i.test(criterio) && /verificabili/i.test(criterio),
    "IL CRITERIO È SCRITTO, e dice che le condizioni sono tre e verificabili",
  );
  // Le tre, una per una: se una sparisce dalla pagina, il contratto ne promette
  // una che nessuno legge.
  for (const [pezzo, nome] of [
    [/segu.ndo i tuoi passi/i, "si rivede seguendo i passi"],
    [/non la sapevamo gi./i, "non era già nota"],
    [/funzione che esiste gi./i, "riguarda una funzione pubblicata"],
  ]) {
    check(pezzo.test(criterio), `la pagina elenca la condizione: ${nome}`);
  }
  check(
    /quale delle tre manca/i.test(criterio),
    "e promette di dire QUALE delle tre manca: è la riga dei Termini messa in pagina",
  );
  check(
    criterio.includes("Bello"),
    "e si dice anche cosa NON conta, prima invece che dopo",
  );
  check(
    /Manca una funzione che vorrei/i.test(criterio),
    "⚠️ e una richiesta di funzione sta fra le cose che NON contano, come nel contratto",
  );

  // ═══ IL PIXEL NON PARTE SENZA UN SÌ ═════════════════════════════════════
  // Questa è la verifica che conta: nessuna richiesta verso Meta.
  check(
    versoMeta.length === 0,
    `NESSUNA RICHIESTA A META prima del consenso (${versoMeta.length}${versoMeta.length ? ": " + versoMeta[0] : ""})`,
  );

  // Senza `NEXT_PUBLIC_META_PIXEL_ID` configurato il banner NON si mostra: un
  // banner che chiede il permesso per una cosa che non esiste è un fastidio
  // gratuito, e fa perdere fiducia in quelli veri.
  const banner = await pg.locator('[data-testid="consenso-banner"]').count();
  check(
    banner === 0,
    "senza pixel configurato non si disturba nessuno con un banner inutile",
  );

  // ═══ IL «NO» RESTA UN NO ════════════════════════════════════════════════
  await pg.evaluate(() => localStorage.setItem("immaginia.consenso", "no"));
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(700);
  check(
    (await pg.locator('[data-testid="consenso-banner"]').count()) === 0,
    "chi ha rifiutato non se lo vede richiedere: il consenso per sfinimento non è consenso",
  );
  check(
    versoMeta.length === 0,
    `e continua a non partire niente verso Meta (${versoMeta.length})`,
  );
  await pg.evaluate(() => localStorage.removeItem("immaginia.consenso"));


  // GOOGLE ANALYTICS: LA PROVA E' CHE LA RICHIESTA NON PARTA (3/8, voce 31).
  //
  // Non «il tag e' spento» e nemmeno «gtag non e' definito»: uno script di
  // Google caricato ha GIA' fatto la sua richiesta ai loro server, e a quel
  // punto il consenso arriverebbe tardi. L'unica prova che vale e' contare le
  // richieste di rete verso googletagmanager — zero.
  //
  // ⚠️ E lo zero ha DUE cause, che vanno dette tutte e due: questa suite gira
  // su `localhost`, dove `idGa` torna `undefined` per costruzione. Quindi
  // sarebbe zero anche senza consenso. Che sia il CONSENSO a fermarlo lo
  // provano le unitarie in `tests/pixel.test.ts`, dove la funzione riceve un
  // identificativo vero e la risposta resta «no». Le due prove insieme coprono
  // le due strade; una sola sarebbe un verde che non dimostra quello che dice.
  await pg.goto(`${BASE_URL}/prezzi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForTimeout(1500);
  check(
    versoGoogle.length === 0,
    `NESSUNA richiesta a Google senza consenso (${versoGoogle.length})`,
  );

  check(
    errori.length === 0,
    `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`,
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nConsenso e landing: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nConsenso e landing: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
