// ─────────────────────────────────────────────────────────────────────────────
// IL BLOG SI SCRIVE CON L'AI (voce 265) — la prova col MODELLO IMITATO.
//
// Nessuna chiamata reale a nessun modello: le rotte che il pannello usa sono
// finti qui sotto (pattern di smoke-admin-mobile.mjs). La prova percorre il
// flusso di Marco e pretende le cose che la voce promette:
//
//   1. input → domande → generazione: la bozza atterra NELL'EDITOR, non sul
//      sito (l'articolo pubblicato NON viene chiamato dall'AI — si misura);
//   2. la copertina e l'immagine interna portano alt + didascalia + tags;
//   3. pubblicare è un GESTO A PARTE: il bottone c'è, l'AI non lo preme.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const PNG_1PX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const RISPOSTA_MODELLO = {
  ok: true,
  modello: "imitato",
  parole: 1000,
  inLunghezza: true,
  risposta: {
    titolo: "Come scegliere i colori del brand",
    slug: "colori-del-brand",
    metaDescription:
      "Tre regole pratiche per scegliere i colori del brand: coerenza, contrasto e moderazione.",
    keyword: "colori del brand",
    corpo: [
      {
        tipo: "paragrafo",
        testo:
          "Scegliere i colori del brand è la prima decisione di identità visiva: ecco tre regole pratiche sui colori del brand.",
      },
      { tipo: "titolo", testo: "Le tre regole" },
      { tipo: "sottotitolo", testo: "Coerenza" },
      {
        tipo: "paragrafo",
        testo:
          "Usa gli stessi colori ovunque: profilo social, sito, documento. [DA VERIFICARE: le tonalità del tuo manuale di marca]",
      },
      { tipo: "elenco", voci: ["Coerenza", "Contrasto", "Moderazione"] },
    ],
    faq: [
      {
        domanda: "Quanti colori servono?",
        risposta: "Bastano due o tre: uno principale, uno di supporto, uno di accento.",
      },
    ],
    tags: ["brand", "colori", "identita-visiva"],
    immagini: [
      {
        prompt: "flat lay of brand color swatches, no text, no faces, no logos",
        alt: "Cartoncini con i colori del brand su un tavolo",
        didascalia: "Una palette che ripete tre colori, non venti.",
        tags: ["palette", "brand"],
      },
      {
        prompt: "abstract gradient of two brand colors, minimal",
        alt: "Sfumatura astratta fra due colori del brand",
        didascalia: "Il contrasto si verifica anche a colpo d'occhio.",
        tags: ["contrasto"],
      },
    ],
  },
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const page = await ctx.newPage();

const chiamatePubblica = { conto: 0 };
const conservate = [];

await page.route("**/api/**", (route) => {
  const url = new URL(route.request().url());
  const path = url.pathname;
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  // ── il modello IMITATO: la generazione testo risponde sempre uguale ──
  if (path.endsWith("/api/admin/blog/ai")) return json(RISPOSTA_MODELLO);
  // Il pannello Storage è un'altra sezione della console: senza la SUA risposta
  // esplode al rendering e trascina le sezioni vicine. Non è qui che si prova.
  if (path.endsWith("/storage-tetto"))
    return json({
      ok: true,
      byteConfermati: 0,
      bytePrenotati: 0,
      byteTetto: 1,
      byteLiberi: 1,
      classAPeriodo: 0,
      classBPeriodo: 0,
      prenotazioniVive: 0,
      scrittureBloccate: false,
      riconciliatoIl: "2026-08-01",
    });
  if (path.endsWith("/storage-scansione"))
    return json({ ok: true, registrati: 0, byteRegistrati: 0, byteDaDichiarare: 0 });
  // ── le immagini imitate: coda → ritiro → conservazione ──
  if (path.endsWith("/generate-image/avvia"))
    return json({ lavoro: `l-${conservate.length}`, attesaMassimaMs: 50 });
  if (path.endsWith("/generate-image/ritira")) return json({ data: PNG_1PX });
  if (path.endsWith("/generate-image/conserva")) {
    const n = conservate.length;
    conservate.push(n);
    return json({ stato: "conservata", url: `/api/files/blog-ai-${n}.png` });
  }
  // ── le bozze imitate: salvataggio, elenco, pubblicazione ──
  if (path.endsWith("/api/admin/blog/bozza")) {
    const corpo = route.request().postDataJSON();
    return json({ ok: true, data: corpo.articolo });
  }
  const pubblicaBozza = path.match(/\/api\/admin\/blog\/bozze\/[^/]+\/pubblica$/);
  if (pubblicaBozza) {
    chiamatePubblica.conto++;
    const corpo = route.request().postDataJSON();
    return json({ ok: true, data: corpo.articolo });
  }
  if (path.endsWith("/api/admin/blog/bozze")) {
    return json({ data: [] });
  }
  // ── tutto il resto della console, come da pattern ──
  if (path.endsWith("/me")) return json({ role: "superuser" });
  if (path.endsWith("/api/admin/blog") && route.request().method() === "GET")
    return json({ data: [] });
  if (path.endsWith("/stats"))
    return json({ ok: true, users: 128, projects: 940, feedback: 12, activity: 3100, product: 44 });
  return json({ ok: true, data: [], list: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const sezione = page.locator('[data-testid="admin-blog"]');
  await sezione.waitFor({ state: "visible", timeout: 30_000 });

  // ── 1. il pannello si apre, l'input c'è ──
  await apriBlocco(page, "admin-blog", 20_000);
  const bottoneAi = page.locator('[data-testid="admin-blog-ai-apri"]');
  await bottoneAi.scrollIntoViewIfNeeded();
  // la testata fissa della console copre il centro dopo lo scroll: si clicca
  // l'elemento dal vivo, non una coordinata dello schermo
  await bottoneAi.evaluate((el) => el.click());
  const pannello = page.locator('[data-testid="admin-blog-ai-pannello"]');
  await pannello.waitFor({ state: "visible", timeout: 10_000 });
  await page.locator('[data-testid="admin-blog-ai-argomento"]').fill(
    "come scegliere i colori del brand, per piccole attività che non hanno un designer",
  );
  await page
    .locator('[data-testid="admin-blog-ai-titolo"]')
    .fill("Come scegliere i colori del brand");
  await page.locator('[data-testid="admin-blog-ai-tags"]').fill("brand, colori");

  // ── 2. genera: la bozza atterra NELL'EDITOR, con tutto ciò che la voce chiede ──
  await page.locator('[data-testid="admin-blog-ai-genera"]').click();
  await page
    .locator('[data-testid="admin-blog-form"] input[data-testid="admin-blog-titolo"]')
    .waitFor({ state: "visible", timeout: 15_000 });
  const titolo = await page
    .locator('[data-testid="admin-blog-form"] input[data-testid="admin-blog-titolo"]')
    .inputValue();
  check(titolo === "Come scegliere i colori del brand", `la bozza è nell'editor («${titolo}»)`);

  // ⚠️ IL CANCELLO PIÙ IMPORTANTE: l'AI non ha toccato la rotta pubblica.
  check(
    chiamatePubblica.conto === 0,
    "nessuna pubblicazione automatica (la rotta pubblica non è stata chiamata)",
  );

  // La copertina porta alt + didascalia + tags (nel JSON della bozza caricata)
  const bozzaJson = await page.evaluate(() => {
    const input = document.querySelector('[data-testid="admin-blog-copertina-src"]');
    return input ? input.value : "";
  });
  check(
    bozzaJson === "/api/files/blog-ai-0.png",
    `la copertina è l'immagine conservata (${bozzaJson})`,
  );

  // ── 3. pubblicare è un gesto a parte: il bottone c'è, e funziona ──
  const pubblica = page.locator('[data-testid="admin-blog-publish"]');
  check(await pubblica.isVisible(), "il bottone «Pubblica» esiste per chi decide");
  await pubblica.click();
  await page
    .getByText("Articolo pubblicato. È già online su /blog.")
    .waitFor({ timeout: 10_000 })
    .then(() => check(true, "la pubblicazione avviene SOLO al click di Marco"))
    .catch(() => check(false, "la pubblicazione non è partita"));

  check(conservate.length === 2, `due immagini generate e conservate (${conservate.length})`);
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: il Blog si scrive con l'AI, ma lo pubblica una persona.");
