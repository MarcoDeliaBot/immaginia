// ─────────────────────────────────────────────────────────────────────────────
// LA COPERTINA DELL'ARTICOLO — PROVA IN BROWSER (4/8, voce 24).
//
// ── PERCHÉ ESISTE, VISTO CHE CI SONO GIÀ LE UNITARIE ──
// Le unitarie coprono la **sanificazione**: che il campo sopravviva al literal,
// che senza `alt` non passi, che un host estraneo venga rifiutato. Tutte cose
// vere e nessuna delle quali dice che **l'immagine si vede**. La regola del
// progetto è scritta in `CLAUDE.md` dopo averla pagata tre volte: «una funzione
// senza prova in browser non è consegnata», e la prova guarda l'**effetto**.
//
// ── PERCHÉ PASSA DA `/dev/blog-copertina-preview` ──
// Il blog vero legge da `articoloPubblico`, cioè dal database: provarlo lì
// vorrebbe dire dipendere da un articolo salvato, e una prova che dipende dai
// dati di produzione non è ripetibile. La pagina di anteprima rende **lo stesso
// componente** che usano `/blog` e `/blog/[slug]` — non una copia — quindi se
// `BlogCopertina` smette di funzionare questa prova diventa rossa.
//
// ── E LA ROTTA `og-image` SI PROVA COL FALLBACK ──
// Senza un articolo con copertina nel database, quello che si può provare qui è
// il ramo che conta di più per un crawler: che la rotta **risponda sempre**,
// anche per uno slug che non esiste. Il ramo con l'immagine vera è stato
// misurato a mano il 4/8 (PNG 1200×630, 200, 592 kB) ed è scritto in ROADMAP.md:
// qui non si finge di provarlo.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ⚠️ L'INDIRIZZO ARRIVA DAL MODULO CONDIVISO (corretto il 9/8).
// Qui c'era una copia locale che leggeva SOLO `E2E_BASE_URL`, mentre
// `e2e-base.mjs` legge anche `BASE_URL` — cioe' la variabile che si usa
// quando due sessioni lavorano sulla stessa macchina e ognuna ha la sua
// porta. Risultato: questa prova andava a bussare sulla 3000 comunque, cioe'
// **al server dell'altra sessione**. Qui e' finita in un rifiuto di
// connessione, che almeno si vede; se sulla 3000 ci fosse stato un server
// compatibile sarebbe passata verde contro il codice sbagliato — ed e'
// esattamente il caso che `e2e-base.mjs` e' nato per impedire.
const BASE = BASE_URL;
const failures = [];
let total = 0;
const check = (ok, msg) => {
  total += 1;
  console.log(ok ? "  OK" : "  FAIL", msg);
  if (!ok) failures.push(msg);
};

const browser = await chromium.launch(launchOptions);
try {
  const pg = await browser.newPage();
  await pg.goto(`${BASE}/dev/blog-copertina-preview`, { waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="blog-copertina-preview"]', { timeout: 15_000 });

  // ── 1. L'immagine dell'articolo c'è, e si è DAVVERO caricata ──────────────
  // ⚠️ `naturalWidth > 0` e non la presenza del nodo: un `<img>` con un
  // indirizzo rotto esiste nel DOM esattamente come uno buono. Contare i nodi
  // farebbe passare la prova con l'immagine invisibile, che è il caso che
  // interessa a chi legge l'articolo.
  const articolo = pg.locator('[data-testid="blog-copertina"] img');
  check((await articolo.count()) === 1, "nell'articolo c'è una copertina");
  const caricata = await articolo.evaluate(
    (el) => el.complete && el.naturalWidth > 0,
  );
  check(caricata, "e l'immagine si è caricata davvero (naturalWidth > 0)");

  // ── 2. Il testo alternativo c'è dove l'immagine porta contenuto ────────────
  const alt = await articolo.getAttribute("alt");
  check(Boolean(alt && alt.trim().length > 0), `nell'articolo l'alt è scritto («${alt}»)`);

  // ── 3. E NON c'è nell'indice, dove è decorativa ───────────────────────────
  // Non è una svista: il titolo che segue la miniatura dice già dove porta la
  // scheda, e un alt qui farebbe sentire due volte la stessa cosa.
  const indice = pg.locator('[data-testid="blog-card-copertina"]');
  check((await indice.count()) === 1, "nell'indice c'è la miniatura");
  check((await indice.getAttribute("alt")) === "", "e nell'indice l'alt è vuoto, perché è decorativa");

  // ── 4. Il caricamento è pigro solo dove serve ─────────────────────────────
  check(
    (await articolo.getAttribute("loading")) === "eager",
    "l'immagine dell'articolo non è pigra: sta sopra la piega",
  );
  check(
    (await indice.getAttribute("loading")) === "lazy",
    "quella dell'indice sì: nell'elenco ce ne sono molte",
  );

  // ── 5. Lo spazio è riservato prima che l'immagine arrivi ──────────────────
  // Senza, il testo sotto scivola quando si carica e chi legge perde la riga.
  const rapporto = await articolo.evaluate((el) => getComputedStyle(el).aspectRatio);
  check(
    rapporto.replace(/\s/g, "") === "1200/630",
    `la copertina riserva il suo spazio (aspect-ratio: ${rapporto})`,
  );

  // ── 6. Senza copertina non si rende NIENTE ────────────────────────────────
  // Un riquadro vuoto al posto dell'immagine è peggio dell'assenza.
  const assente = await pg
    .locator('[data-testid="blog-copertina-assente"] img')
    .count();
  check(assente === 0, "senza copertina non compare nessun riquadro vuoto");

  // ── 7. La rotta dell'anteprima social risponde SEMPRE ─────────────────────
  // Per un crawler un link che non risponde è peggio di un'immagine brutta.
  const r = await pg.request.get(`${BASE}/blog/non-esiste-affatto/og-image`, {
    maxRedirects: 0,
  });
  check(
    r.status() === 302,
    `og-image di uno slug inesistente rimanda invece di fallire (stato ${r.status()})`,
  );
  check(
    (r.headers().location ?? "").endsWith("/og.png"),
    "e rimanda all'immagine generica del sito",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} blog copertina: ${total - failures.length}/${total}`,
);
if (failures.length) {
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
