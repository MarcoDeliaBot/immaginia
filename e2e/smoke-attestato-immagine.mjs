// ─────────────────────────────────────────────────────────────────────────────
// L'ATTESTATO SI PUO' MANDARE: L'IMMAGINE ESISTE DAVVERO (30/7).
//
// ── PERCHE' NON BASTA GUARDARE IL TAG ──
// La tentazione e' controllare che nella pagina ci sia `og:image` e fermarsi.
// Ma un `og:image` che punta a un indirizzo rotto e' PEGGIO di un `og:image`
// assente: LinkedIn e WhatsApp mostrano un rettangolo vuoto invece del titolo,
// e chi condivide non lo scopre mai — l'anteprima la vede chi riceve.
//
// Quindi qui si fanno tre cose: si legge il tag, si SCARICA quello che indica,
// e si guarda che i byte siano davvero un'immagine. La firma PNG in testa al
// file e' il modo piu' corto per dirlo senza fidarsi dell'intestazione, che un
// server puo' scrivere sbagliata.
//
// ── PERCHE' SI PROVA IL TOKEN NON VALIDO ──
// Un attestato vero va firmato con la chiave del server, che una prova non ha.
// Ma il percorso e' lo STESSO — stesso componente, stesso disegnatore — quindi
// se l'immagine esce per un token manomesso, la macchina funziona. In piu' si
// verifica la cosa che conta di suo: un link storto non deve dare un 404, deve
// dare un'immagine che dice «non valido». Un 404 farebbe sembrare rotto il
// nostro sito invece del link di chi lo ha ricopiato male.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const TOKEN = "token-inventato-per-la-prova";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage();

try {
  await pg.goto(`${BASE_URL}/attestato/${TOKEN}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });

  const og = await pg.getAttribute('meta[property="og:image"]', "content").catch(() => null);
  check(Boolean(og), `la pagina dichiara un'immagine di anteprima (${og})`);
  check(
    (og ?? "").includes(`/attestato/${TOKEN}/og-image`),
    "e l'indirizzo e' quello di QUESTO attestato, non uno generico",
  );
  const card = await pg.getAttribute('meta[name="twitter:card"]', "content").catch(() => null);
  check(card === "summary_large_image", `l'anteprima e' grande, non una miniatura (${card})`);

  // ── SI SCARICA QUELLO CHE IL TAG PROMETTE ──
  const risposta = await pg.request.get(`${BASE_URL}/attestato/${TOKEN}/og-image`);
  check(risposta.status() === 200, `l'immagine risponde (${risposta.status()})`);
  const tipo = risposta.headers()["content-type"] ?? "";
  check(tipo.startsWith("image/"), `e si dichiara immagine (${tipo})`);

  const byte = await risposta.body();
  // I primi otto byte di un PNG sono fissi. Guardarli vuol dire non fidarsi
  // dell'intestazione: un server che sbaglia `Content-Type` esiste, un PNG che
  // non comincia per PNG no.
  const firma = [...byte.subarray(0, 8)];
  check(
    JSON.stringify(firma) === JSON.stringify([137, 80, 78, 71, 13, 10, 26, 10]),
    `i byte sono un PNG vero (${firma.slice(0, 4).join(",")})`,
  );
  // Un PNG di 1200x630 con del testo non pesa duecento byte: una soglia bassa
  // basta a distinguere «immagine» da «immagine vuota».
  check(byte.length > 5_000, `e non e' un rettangolo vuoto (${byte.length} byte)`);

  // ── IL RIPIEGO SUL CARATTERE E' SILENZIOSO, QUINDI SI CHIEDE ──
  // La rotta legge due file di font dal disco e, se non li trova, disegna col
  // carattere predefinito: nessun errore, immagine quasi identica. E' successo
  // davvero — il primo tentativo leggeva da un percorso che dopo la
  // compilazione non esiste piu', e me ne sono accorto solo perche' il PNG
  // pesava ESATTAMENTE come prima. Da fuori la differenza non si vede: il
  // titolo di un attestato dev'essere nero, non normale.
  check(
    risposta.headers()["x-immaginia-font"] === "inter",
    `e usa il carattere vero, non il ripiego (${risposta.headers()["x-immaginia-font"]})`,
  );

  // ── UN TOKEN STORTO NON E' UN GUASTO ──
  const testo = await pg.textContent("body");
  check(
    (testo ?? "").includes("Attestato non valido"),
    "e la pagina dice chiaramente che quella firma non corrisponde",
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nAttestato condivisibile: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nAttestato condivisibile: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
