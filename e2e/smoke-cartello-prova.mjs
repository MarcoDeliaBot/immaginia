// ─────────────────────────────────────────────────────────────────────────────
// IL CARTELLO DEL SITO DI PROVA NON COMPARE SUL SITO VERO (2/8).
//
// ── QUALE DELLE DUE DIREZIONI SI PROVA QUI, E PERCHE' ──
// Un cartello «sei in prova» ha due modi di sbagliare, e non sono simmetrici:
//   · non comparire su un gemello  → qualcuno modifica dati veri credendo di
//     provare. Pericoloso, e silenzioso;
//   · comparire sul sito vero      → ogni visitatore legge che Immaginia non e'
//     vera. Un danno di credibilita' immediato, su tutte le pagine.
//
// Questa suite gira contro un build di PRODUZIONE (`npm run staging` avvia
// `next start` senza `VERCEL_ENV`), quindi puo' provare la seconda in modo
// vero: apre pagine reali e pretende che il cartello NON ci sia. La prima
// direzione — che compaia in anteprima — vive nelle prove unitarie, dove
// l'ambiente si passa come oggetto invece di aspettare un deploy su Vercel.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });

// Tre superfici diverse: pubblica, elenco, strumento. Il cartello sta nel
// layout RADICE, quindi se comparisse per errore comparirebbe su tutte —
// e provarne una sola non lo direbbe.
for (const percorso of ["/", "/gallery", "/prezzi"]) {
  await page.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  check(
    (await page.locator('[data-testid="cartello-prova"]').count()) === 0,
    `${percorso}: nessun cartello «sito di prova» su un build di produzione`,
  );
}

// E il testo non deve esserci nemmeno come parola sciolta: il cartello potrebbe
// essere riscritto un giorno senza `data-testid`, e questa riga se ne accorge.
const testo = await page.textContent("body");
check(
  !/Sito di prova/i.test(testo ?? ""),
  "e nemmeno la frase «Sito di prova» da qualche altra parte nella pagina",
);

// L'altra meta' della stessa verita': la rotta di salute dichiara l'ambiente,
// ed e' cosi' che si confronta un gemello con la produzione senza aprire
// pannelli. Su questo build deve dire «produzione».
const salute = await page.evaluate(async (base) => {
  const r = await fetch(`${base}/api/health`);
  return r.json();
}, BASE_URL);
check(salute?.ambiente === "produzione", `/api/health dichiara l'ambiente (${salute?.ambiente})`);
check(
  "impronta" in (salute?.checks?.database ?? {}),
  "e l'impronta del database, che e' cio' che si confronta fra gemello e produzione",
);
// ⚠️ L'impronta e' un'impronta, non un indirizzo: se un giorno qualcuno ci
// mettesse l'host vero, questa riga lo fermerebbe prima del deploy.
const impronta = salute?.checks?.database?.impronta;
check(
  impronta === null || (typeof impronta === "string" && /^[0-9a-f]{8}$/.test(impronta)),
  `l'impronta e' otto cifre esadecimali o niente, mai un indirizzo (${impronta})`,
);

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exitCode = 1;
}
await browser.close();
