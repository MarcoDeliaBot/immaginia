// ─────────────────────────────────────────────────────────────────────────────
// L'ATTESA SI VEDE SULL'IMMAGINE (voce 55 — chiesta da Marco il 5/8)
//
// ── PERCHE' QUESTA PROVA E' DIVERSA DALLE ALTRE DELLA VOCE ──
// Il controllo `elaborazione-manifesto` verifica che ogni strumento lento SIA
// CABLATO: legge il codice. Questa verifica che il cablaggio PRODUCA QUALCOSA
// che si vede. Sono due domande diverse, e la seconda e' quella che il progetto
// ha gia' sbagliato tre volte col timbro clone — «tsc pulito, unitari verdi» e
// premendo il pulsante non succedeva niente.
//
// Si guardano quattro cose, in quest'ordine:
//  1. sotto la soglia NON compare niente (un lampo dice «guasto», non «lavoro»)
//  2. passata la soglia compare lo strato, SOPRA L'OGGETTO e non nel pannello
//  3. l'errore SOSTITUISCE l'animazione, e porta un «Riprova»
//  4. a lavoro finito lo strato sparisce — un'immagine attenuata per sempre
//     sarebbe peggio di nessun effetto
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
const pg = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const strato = () => pg.locator('[data-testid="elaborazione-strato"]');
const errore = () => pg.locator('[data-testid="elaborazione-errore"]');

try {
  await pg.goto(`${BASE_URL}/dev/elaborazione-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="prova-avvia"]', { timeout: 30_000 });
  await pg.waitForTimeout(500);

  check((await strato().count()) === 0, "a riposo non c'e' nessuno strato");

  // ── 1. sotto la soglia (400 ms) non deve comparire niente ──
  await pg.click('[data-testid="prova-avvia"]');
  await pg.waitForTimeout(150);
  check(
    (await strato().count()) === 0,
    "sotto la soglia non compare niente: un lampo direbbe «guasto», non «sto lavorando»",
  );

  // ── 2. passata la soglia lo strato c'e', ed e' SOPRA L'OGGETTO ──
  await pg.waitForSelector('[data-testid="elaborazione-strato"]', { timeout: 5_000 });
  const fase = await strato().getAttribute("data-fase");
  check(fase === "in-corso", `la fase dichiarata e' «in corso» (${fase})`);

  const geometria = await pg.evaluate(() => {
    const s = document.querySelector('[data-testid="elaborazione-strato"]');
    const tela = document.querySelector('[data-testid="prova-tela"] canvas');
    if (!s || !tela) return null;
    const a = s.getBoundingClientRect();
    const b = tela.getBoundingClientRect();
    return {
      largo: Math.round(a.width),
      alto: Math.round(a.height),
      dentro: a.left >= b.left - 2 && a.top >= b.top - 2 && a.right <= b.right + 2,
      banda: !!s.querySelector(".elab-scansione"),
      messaggio: (s.textContent || "").trim().length > 0,
      ruolo: s.getAttribute("role"),
    };
  });
  // ⚠️ Si misurano i PIXEL, non l'esistenza: uno strato da 0x0 esisterebbe nel
  // DOM e non si vedrebbe. E' l'errore del riquadro «Da completare» del 27/7.
  check(Boolean(geometria) && geometria.largo > 50 && geometria.alto > 50,
    `lo strato ha una dimensione vera (${geometria?.largo}x${geometria?.alto})`);
  check(Boolean(geometria?.dentro), "sta SULL'IMMAGINE, dentro la tela — non nel pannello");
  check(Boolean(geometria?.banda), "c'e' la banda che scorre");
  check(Boolean(geometria?.messaggio), "e un messaggio che dice cosa sta succedendo");
  // Chi non vede l'animazione deve comunque sapere che si sta lavorando.
  check(geometria?.ruolo === "status", `lo annuncia anche a un lettore di schermo (${geometria?.ruolo})`);

  // ── 3. l'errore sostituisce l'animazione e porta un «Riprova» ──
  await pg.click('[data-testid="prova-errore"]');
  await pg.waitForSelector('[data-testid="elaborazione-errore"]', { timeout: 5_000 });
  check((await strato().count()) === 0, "in errore l'animazione lascia il posto al messaggio");
  check(
    (await pg.locator('[data-testid="elaborazione-riprova"]').count()) > 0,
    "e c'e' il «Riprova» sull'immagine, invece di un avviso che scivola via",
  );

  // ── 4. a lavoro finito non resta niente ──
  await pg.click('[data-testid="prova-fine"]');
  await pg.waitForTimeout(400);
  check((await errore().count()) === 0 && (await strato().count()) === 0,
    "a lavoro finito l'immagine torna limpida");

  check(errori.length === 0, `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log("");
if (fallite.length) {
  console.log(`❌ ${fallite.length} controlli falliti`);
  fallite.forEach((f) => console.log("   ·", f));
  process.exit(1);
}
console.log("✅ ATTESA SULL'IMMAGINE OK");
