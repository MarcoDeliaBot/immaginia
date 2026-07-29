// ─────────────────────────────────────────────────────────────────────────────
// IL BLOG, PROVATO NEL BROWSER (29/7).
//
// ── PERCHE' ESISTE ──
// Il blog e' stato consegnato il 29/7 con le sole prove unitarie sul modulo
// dati. Il modulo dati non e' la pagina: la regola del progetto, scritta dopo
// averla pagata tre volte, dice che «una funzione senza prova in browser non e'
// consegnata» — `tsc` pulito e unitari verdi non dicono NIENTE su ciò che
// conta, cioè che aprendo un indirizzo si veda qualcosa.
//
// ── IL CONTROLLO PIU' IMPORTANTE E' IL PRIMO ──
// Le pagine erano online, corrette e in sitemap, e **nessuna pagina del sito le
// collegava**: raggiungibili solo digitando l'indirizzo o arrivando da Google.
// E' la quarta volta in questo progetto (bacchetta magica rel. 19,
// pagine-strumento rel. 25, menu dei social rel. 51). Quindi qui non si parte
// dal blog: si parte dalla **home**, si cerca la porta e ci si passa. Una prova
// che aprisse `/blog` direttamente sarebbe stata verde per tutto il tempo in
// cui il blog era irraggiungibile.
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const pg = await ctx.newPage();

try {
  console.log("— la porta: dalla home al blog —");
  await pg.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const porta = pg.locator('footer a[href="/blog"]').first();
  check((await porta.count()) > 0, "la home ha un collegamento al blog nel footer");

  // Non basta che il collegamento ci sia: si PREME, e si aspetta l'indirizzo.
  // `waitForSelector` come attesa di navigazione e' una trappola gia' pagata il
  // 27/7 — se il selettore esiste anche sulla pagina di partenza torna subito.
  await porta.scrollIntoViewIfNeeded();
  await porta.click();
  await pg.waitForURL(/\/blog$/, { timeout: 30_000 });
  check(true, "premendola si arriva davvero su /blog");

  console.log("— l'indice —");
  await pg.waitForSelector('[data-testid="blog-index"]', { timeout: 30_000 });
  const schede = pg.locator('[data-testid="blog-card"]');
  const quante = await schede.count();
  check(quante >= 1, `l'indice elenca almeno un articolo (${quante})`);

  // Il collegamento si legge dalla pagina invece di scriverlo qui: uno slug
  // copiato nella prova resterebbe giusto anche il giorno che l'articolo
  // cambia indirizzo, cioe' proprio il giorno in cui deve diventare rosso.
  const primo = schede.first();
  const href = await primo.getAttribute("href");
  check(
    typeof href === "string" && /^\/blog\/[a-z0-9-]+$/.test(href),
    `la scheda punta a un articolo (${href})`,
  );

  console.log("— l'articolo —");
  await primo.click();
  await pg.waitForURL(new RegExp(`${href.replace(/[/-]/g, "\\$&")}$`), { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="blog-article"]', { timeout: 30_000 });

  const titolo = (await pg.locator("h1").first().textContent())?.trim() ?? "";
  check(titolo.length > 10, `l'articolo ha un titolo vero (${titolo.slice(0, 40)}…)`);

  // Il canonical e' la ragione per cui una pagina viene indicizzata come se
  // stessa e non come la home: il 25/7 questo audit ha trovato canonical che
  // puntavano tutti alla home, e il 27/7 una pagina intera fuori dai motori.
  const canonical = await pg
    .locator('link[rel="canonical"]')
    .first()
    .getAttribute("href");
  check(
    typeof canonical === "string" && canonical.endsWith(href),
    `il canonical punta all'articolo, non alla home (${canonical})`,
  );

  // La lingua dell'articolo e' dichiarata sul contenuto: l'interfaccia parla 32
  // lingue, il blog ne vuole di piu' (vedi `lib/blog.ts`), quindi il documento
  // non basta e la marcatura sta sul sottoalbero.
  const lang = await pg.locator('[data-testid="blog-article"]').getAttribute("lang");
  check(Boolean(lang), `il contenuto dichiara la propria lingua (${lang})`);

  // SI CONTANO le righe, non si verifica che la tabella «ci sia»: una tabella
  // vuota e' presente quanto una piena, e su questo articolo le misure SONO il
  // contenuto. Se il render dei blocchi si rompe, questo numero va a zero.
  const righe = await pg.locator('[data-testid="blog-article"] table tbody tr').count();
  check(righe >= 20, `le tabelle delle misure rendono le loro righe (${righe})`);

  console.log("— un indirizzo inventato —");
  const risposta = await pg.goto(`${BASE_URL}/blog/questo-articolo-non-esiste`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  check(risposta?.status() === 404, `uno slug inventato risponde 404 (${risposta?.status()})`);

  console.log("— sul telefono —");
  const tel = await ctx.newPage();
  await tel.setViewportSize({ width: 390, height: 844 });
  await tel.goto(`${BASE_URL}${href}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await tel.waitForSelector('[data-testid="blog-article"]', { timeout: 30_000 });
  // Una tabella larga deve scorrere DENTRO il suo contenitore: se sfonda, e'
  // tutta la pagina a scorrere di lato, e su un telefono si legge come un
  // difetto della pagina.
  const largo = await tel.evaluate(() => document.body.scrollWidth);
  check(largo <= 390, `nessuno scorrimento orizzontale della pagina a 390px (${largo})`);
  await tel.close();
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nBlog: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nBlog: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
