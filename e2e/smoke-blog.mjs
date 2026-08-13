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

  // Il corpo rende i suoi blocchi. Vale per QUALUNQUE articolo sia il piu'
  // recente, quindi non si rompe il giorno che ne esce uno nuovo.
  const paragrafi = await pg.locator('[data-testid="blog-article"] p').count();
  check(paragrafi >= 3, `il corpo dell'articolo rende i suoi paragrafi (${paragrafi})`);

  // ⚠️ E LE RIGHE DELLE MISURE SI CONTANO SULL'ARTICOLO CHE LE CONTIENE (13/8).
  // Questa asserzione stava qui sopra, cioe' sulla PRIMA scheda dell'indice —
  // l'articolo piu' recente. Reggeva solo finche' il piu' recente era quello
  // delle misure: il primo articolo pubblicato dopo l'avrebbe fatta diventare
  // rossa senza che niente fosse rotto, ed e' successo il 13/8 con i formati.
  // Il resto della prova resta senza slug scritti dentro, per la ragione
  // spiegata piu' su; ma un'asserzione sul CONTENUTO di un articolo deve
  // nominarlo, e se un giorno quello slug cambia e' giusto che qui sia rosso.
  await pg.goto(`${BASE_URL}/blog/misure-immagini-social-2026`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="blog-article"]', { timeout: 30_000 });
  const righe = await pg.locator('[data-testid="blog-article"] table tbody tr').count();
  check(righe >= 20, `le tabelle delle misure rendono le loro righe (${righe})`);

  console.log("— la copertina, sul blog VERO (voce 74) —");
  // Fino a oggi la copertina si provava solo su `/dev/blog-copertina-preview`,
  // con dati finti: quella prova dice che il COMPONENTE funziona, non che un
  // articolo pubblicato ne abbia una. La voce 74 chiede l'altra cosa, ed e'
  // l'unica che si vede da fuori.
  //
  // Si cerca la scheda CHE HA una copertina invece di prendere la prima: cosi'
  // la prova non si lega a quale articolo sia il piu' recente — l'errore che
  // questa stessa suite aveva appena pagato tre righe piu' su.
  await pg.goto(`${BASE_URL}/blog`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="blog-index"]', { timeout: 30_000 });
  const conCopertina = pg
    .locator('[data-testid="blog-card"]:has([data-testid="blog-card-copertina"])')
    .first();
  check((await conCopertina.count()) > 0, "almeno un articolo pubblicato ha una copertina");
  const hrefCop = await conCopertina.getAttribute("href");

  // ⚠️ `naturalWidth > 0` e non la presenza del nodo: un <img> con l'indirizzo
  // sbagliato esiste nel DOM esattamente come uno buono. Contare i nodi farebbe
  // passare la prova con l'immagine invisibile, cioe' proprio il caso che la
  // voce 74 doveva chiudere.
  const caricata = (l) => l.evaluate((el) => el.complete && el.naturalWidth > 0);
  check(
    await caricata(conCopertina.locator('[data-testid="blog-card-copertina"]')),
    "e la miniatura nell'indice si e' caricata davvero (naturalWidth > 0)",
  );

  await conCopertina.click();
  await pg.waitForURL(new RegExp(`${hrefCop.replace(/[/-]/g, "\\$&")}$`), {
    timeout: 30_000,
  });
  const copertina = pg.locator('[data-testid="blog-copertina"] img');
  check((await copertina.count()) === 1, "l'articolo mostra la sua copertina");
  check(await caricata(copertina), "e anche li' l'immagine si e' caricata davvero");
  const altCop = await copertina.getAttribute("alt");
  check(
    Boolean(altCop && altCop.trim().length > 0),
    `con il testo alternativo scritto («${(altCop ?? "").slice(0, 40)}…»)`,
  );

  // L'ANTEPRIMA SOCIAL DISEGNATA DAVVERO, non il ripiego. `og-image` rimanda
  // all'immagine generica ogni volta che qualcosa va storto — copertina
  // assente, formato che Satori non sa leggere, scaricamento fallito — e lo fa
  // in SILENZIO, perche' per un crawler un rimando e' meglio di un errore.
  // Senza questa riga la copertina potrebbe non arrivare mai all'anteprima e
  // nessuno se ne accorgerebbe: e' uno dei tre mestieri per cui il campo esiste.
  const og = await pg.request.get(`${BASE_URL}${hrefCop}/og-image`, { maxRedirects: 0 });
  check(og.status() === 200, `og-image dell'articolo con copertina risponde 200 (${og.status()})`);
  check(
    (og.headers()["content-type"] ?? "").includes("image/png"),
    `ed e' un PNG disegnato da noi (${og.headers()["content-type"]})`,
  );

  // ⚠️ E LO STATO 200 NON BASTA: questa prova e' stata VERDE su un'immagine
  // completamente NERA. Stato giusto, tipo giusto, misura giusta, e dentro un
  // rettangolo di tinta unita — il campo `copertina` che perde uno dei suoi
  // tre mestieri in silenzio. Quindi si guardano i PIXEL.
  //
  // ⚠️ MA IL CONTENUTO QUI E' VERIFICABILE SOLO A META', e vale la pena
  // saperlo prima di inseguire un rosso che non c'e'. La rotta risolve la
  // copertina su `CANONICAL_ORIGIN` — l'origine PUBBLICA, scelta apposta per
  // non fidarsi dell'intestazione `Host` (vedi `og-image/route.tsx`) — quindi
  // in locale l'immagine viene scaricata da www.immaginia.com. Una copertina
  // appena scritta li' non c'e' ancora: 404, e l'anteprima esce a tinta unita
  // **qualunque sia il formato**. E' atteso, non un difetto.
  //
  // Percio' i pixel si pretendono SOLO se la copertina e' gia' online. Farlo
  // sempre renderebbe la suite rossa a ogni copertina nuova fino al rilascio,
  // e una prova che si impara a ignorare ha smesso di proteggere qualcosa.
  const srcCop = await copertina.getAttribute("src");
  const online = await pg.request
    .get(`https://www.immaginia.com${srcCop}`, { maxRedirects: 0 })
    .catch(() => null);
  if (online?.status() !== 200) {
    console.log(
      `  ——   i pixel dell'anteprima non si controllano qui: ${srcCop} non e'` +
        ` ancora su www.immaginia.com (stato ${online?.status() ?? "irraggiungibile"}).` +
        ` Si ricontrolla dopo il rilascio.`,
    );
  } else {
  const anteprima = await pg.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob());
    const tela = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = tela.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    const d = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    // Passo primo, per non campionare sempre la stessa colonna.
    const colori = new Set();
    for (let i = 0; i < d.length; i += 4 * 997) colori.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
    return { larghezza: bitmap.width, altezza: bitmap.height, colori: colori.size };
  }, `${BASE_URL}${hrefCop}/og-image`);
  check(
    anteprima.larghezza === 1200 && anteprima.altezza === 630,
    `l'anteprima e' 1200x630 (${anteprima.larghezza}x${anteprima.altezza})`,
  );
  check(
    anteprima.colori > 5,
    `e dentro c'e' la copertina, non una tinta unita (${anteprima.colori} colori campionati)`,
  );
  }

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
