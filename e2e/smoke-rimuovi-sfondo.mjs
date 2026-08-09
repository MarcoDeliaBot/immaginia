// ─────────────────────────────────────────────────────────────────────────────
// /rimuovi-sfondo: LA PAGINA ERA UNA FINTA, E NON SE N'E' ACCORTO NESSUNO (9/8)
//
// ── PERCHE' QUESTA SUITE NASCE ──
// Fino a oggi il pulsante «Carica un'immagine» chiamava `toResult()`: 1,7
// secondi di barra animata e un risultato **disegnato in CSS**. Il pulsante di
// download cambiava etichetta senza scaricare niente. La pagina era pubblica,
// nella sitemap, e nessun controllo la guardava: l'audit SEO legge la sitemap e
// verifica i METADATI, quindi vedeva una pagina perfetta.
//
// ── COSA VERIFICA, E COSA NO ──
// NON scarica il modello: sono ~98 MB e una prova che dipende da 98 MB di rete
// e' una prova che un giorno diventa rossa per il motivo sbagliato. Verifica
// invece la cosa che distingue lo strumento vero dalla finta:
//   1. il file scelto ARRIVA (l'anteprima e' quella dell'immagine data);
//   2. la pagina PARTE DAVVERO verso il modello — si intercetta la richiesta a
//      huggingface.co e la si blocca: se non partisse, non ci sarebbe niente da
//      bloccare, ed e' esattamente cio' che faceva la finta;
//   3. quando il modello non arriva, lo DICE invece di mostrare un risultato.
// E c'e' il controllo negativo che descrive il difetto vecchio: aprendo la
// pagina e non scegliendo nessun file, dopo tre secondi non deve esserci
// nessun risultato. Con la finta dentro, questa asserzione e' rossa.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// Il limite dichiarato sulla pagina si confronta con la COSTANTE, non con un 16
// scritto qui: se un giorno il limite cambia, questa prova segue.
const MAX_MB = Number(
  /MAX_UPLOAD_MB = (\d+)/.exec(readFileSync("src/lib/upload-limits.ts", "utf8"))?.[1],
);

// 1×1 png trasparente: serve solo ad arrivare fino alla chiamata del modello.
const PNG_MINIMO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

/** Le richieste verso il modello: sono la prova che il motore vero e' agganciato. */
const versoModello = [];
await pg.route(/huggingface\.co/, (route) => {
  versoModello.push(route.request().url());
  return route.abort();
});

try {
  check(Number.isInteger(MAX_MB) && MAX_MB > 0, `il limite di caricamento e' leggibile (${MAX_MB} MB)`);

  await pg.goto(`${BASE_URL}/rimuovi-sfondo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="rs-dropzone"]', { timeout: 30_000 });
  check(true, "la pagina si apre e mostra la zona di rilascio");

  // ── LA FINTA NON DEVE POTER TORNARE ────────────────────────────────────────
  const html = await pg.content();
  check(!/toResult/.test(html), "nessuna traccia della funzione che simulava il risultato");
  const inputFile = await pg.locator('[data-testid="rs-input"]').count();
  check(inputFile === 1, "c'e' un campo file vero");

  // Il clic sulla zona apre il selettore di file VERO. Playwright intercetta la
  // finestra (e senza questo ascoltatore la annullerebbe), quindi qui si misura
  // esattamente la cosa che la finta non faceva: chiedere un file.
  let selettoreAperto = false;
  pg.on("filechooser", () => {
    selettoreAperto = true;
  });
  await pg.locator('[data-testid="rs-dropzone"]').click();
  await pg.waitForTimeout(3_000);
  check(selettoreAperto, "il clic sulla zona apre il selettore di file");
  check(
    (await pg.locator('[data-testid="rs-risultato"]').count()) === 0,
    "senza un file scelto NON compare nessun risultato (la finta lo mostrava dopo 1,7 s)",
  );

  // ── IL LIMITE E' QUELLO VERO, E VALE ───────────────────────────────────────
  const testoZona = (await pg.locator('[data-testid="rs-dropzone"]').innerText()) ?? "";
  check(
    testoZona.includes(`${MAX_MB} MB`),
    `la pagina dichiara il limite vero (${MAX_MB} MB) e non un numero inventato`,
  );

  await pg.setInputFiles('[data-testid="rs-input"]', {
    name: "troppo-grande.png",
    mimeType: "image/png",
    buffer: Buffer.alloc((MAX_MB + 1) * 1024 * 1024),
  });
  await pg.waitForSelector('[data-testid="rs-errore"]', { timeout: 20_000 });
  const messaggio = await pg.locator('[data-testid="rs-errore"]').innerText();
  check(
    /\d+[.,]\d+ MB/.test(messaggio) && messaggio.includes(`${MAX_MB} MB`),
    `il rifiuto dice il peso vero e il limite (${messaggio.replace(/\s+/g, " ").slice(0, 90)})`,
  );
  check(
    versoModello.length === 0,
    "un file troppo grande non fa nemmeno partire il modello",
  );

  await pg.locator('[data-testid="rs-riprova"]').click();
  await pg.waitForSelector('[data-testid="rs-dropzone"]', { timeout: 10_000 });
  check(true, "dopo l'errore si torna alla zona di rilascio");

  // ── E LA PROVA CHE VALE: SI VA DAVVERO A PRENDERE IL MODELLO ───────────────
  await pg.setInputFiles('[data-testid="rs-input"]', {
    name: "foto.png",
    mimeType: "image/png",
    buffer: PNG_MINIMO,
  });
  await pg.waitForSelector('[data-testid="rs-lavoro"]', { timeout: 20_000 });
  check(true, "con un file valido parte la lavorazione");

  await pg.waitForSelector('[data-testid="rs-errore"]', { timeout: 120_000 });
  check(
    versoModello.length > 0,
    `la pagina chiede DAVVERO il modello a huggingface.co (${versoModello.length} richieste): con la finta non partiva niente`,
  );
  const guasto = await pg.locator('[data-testid="rs-errore"]').innerText();
  check(
    /sfondo|motore/i.test(guasto),
    `quando il modello non arriva la pagina lo dice (${guasto.replace(/\s+/g, " ").slice(0, 80)})`,
  );
  check(
    (await pg.locator('[data-testid="rs-risultato"]').count()) === 0,
    "e non mostra nessun risultato inventato al posto di quello che non c'e'",
  );

  check(errori.length === 0, `nessun errore di pagina (${errori.join(" · ") || "nessuno"})`);
} finally {
  await browser.close();
}

console.log(`\n${fallite.length ? "✗" : "✓"} rimuovi-sfondo: ${fallite.length ? `${fallite.length} FALLITI` : "tutto ok"}`);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
