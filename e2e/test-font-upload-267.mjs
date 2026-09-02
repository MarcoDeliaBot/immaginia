// ─────────────────────────────────────────────────────────────────────────────
// UPLOAD FONT SICURO (resto voce 138/140, PROMPT 5) — la prova nell'editor.
//
//   1. un font .ttf VERO di sistema si carica e entra nei «Miei font»;
//   2. un file .txt rinominato .ttf viene RIFIUTATO col messaggio onesto
//      (magic number: l'estensione mentendo non basta);
//   3. il font caricato persiste: è in localStorage e si registra nel
//      documento, quindi sopravvive al ricaricamento della pagina.
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// Un TTF VERO: magic number corretto (0x00010000) e FontFace che il browser
// riconosce. La rotta di upload è IMITATA (risponde ok con l'url) — ciò che
// si verifica è il flusso del pannello e la registrazione nel documento.
// ⚠️ IL FONT VIENE DAL REPO, NON DALLA MACCHINA (2/9). Qui c'era
// `C:\\Windows\\Fonts\\arial.ttf`, letto al CARICAMENTO del modulo: sulla
// macchina di pubblicazione, che è Linux, questa prova moriva alla prima riga
// con `ENOENT: no such file or directory` — prima di aprire il browser e
// prima di qualunque asserzione. Nel riepilogo della pubblicazione del 2/9
// compariva come quattro timeout in quattro suite diverse, che non erano
// suoi: era il file più vicino al marcatore, e il vero motivo — un percorso
// di Windows — non si leggeva da nessuna parte.
// `public/planner-fonts/NotoSans-Variable.ttf` è versionato in questo
// repository: c'è su ogni macchina che ha fatto `git clone`, Windows
// compresa, e la prova smette di dipendere da quale sistema la esegue.
const TTF_SISTEMA = new URL("../public/planner-fonts/NotoSans-Variable.ttf", import.meta.url);
const TTF_SISTEMA_BYTES = readFileSync(TTF_SISTEMA);
// Controllo POSITIVO del file scelto: se un giorno diventasse un altro
// formato, meglio dirlo qui che dentro un'asserzione sul pannello.
if (TTF_SISTEMA_BYTES.readUInt32BE(0) !== 0x00010000) {
  throw new Error("il font di prova non ha il magic number di un TTF");
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
const page = await ctx.newPage();

let uploadOk = 0;
try {
  const registro = await apriEditorReale(page);
  await paginaUpload(page); // il mio mock, registrato per ultimo: vince
  await pretendiNessunaInattesa(registro);
  // Le opzioni vanno al TERZO argomento: al secondo c'è l'arg del predicato e
  // il timeout scritto lì viene ignorato (scadeva col default di 30 s).
  await page.waitForFunction(() => !!window.__ed, undefined, { timeout: 45_000 });

  // il pannello font è `requiresSelection`: un testo selezionato lo apre
  await page.evaluate(() => window.__ed.addText?.("Prova font caricato"));
  await page.waitForTimeout(600);
  // il pannello font si apre dal tool della barra (visibile col testo selezionato)
  await page.locator('[data-testid="toolbar-font"]').click();
  await page.waitForTimeout(400);
  await page.locator('[data-testid="font-upload-apri"]').waitFor({ state: "visible", timeout: 20_000 });
  await page.locator('[data-testid="font-upload-apri"]').click();
  await page.locator('[data-testid="font-upload-panello"]').waitFor({ state: "visible", timeout: 10_000 });

  // ── 1. carico il font VERO: la licenza è obbligatoria ──
  const bytesTtf = readFileSync(TTF_SISTEMA);
  await page.locator('[data-testid="font-upload-file"]').setInputFiles({
    name: "noto-sans.ttf",
    mimeType: "font/ttf",
    buffer: bytesTtf,
  });
  const invia = page.locator('[data-testid="font-upload-invia"]');
  check(await invia.isDisabled(), "senza la dichiarazione di licenza il bottone è disabilitato");
  await page.locator('[data-testid="font-upload-licenza"]').check();
  check(!(await invia.isDisabled()), "con la licenza il bottone si abilita");
  // l'upload parte col CLIC (come per l'utente): senza clic niente «Miei font»
  await invia.click();
  await paginaUpload(page);
  await page.waitForTimeout(1_200);
  const miei = await page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem("immaginia.font-mie") || "[]"); } catch { return []; }
  });
  check(miei.length > 0 && miei[0].nome, `il font è nei «Miei font» (${miei[0]?.nome ?? "niente"})`);

  // ── 2. il rifiuto onesto: un .txt travestito da .ttf ──
  // l'upload riuscito chiude il pannello: lo si riapre per il tentativo finto
  await page.locator('[data-testid="font-upload-apri"]').click();
  await page.locator('[data-testid="font-upload-panello"]').waitFor({ state: "visible", timeout: 10_000 });
  await page.locator('[data-testid="font-upload-file"]').setInputFiles({
    name: "finto.ttf",
    mimeType: "font/ttf",
    buffer: Buffer.from("questo è un testo, non un font", "utf-8"),
  });
  await page.locator('[data-testid="font-upload-licenza"]').check();
  await page.locator('[data-testid="font-upload-invia"]').click();
  await page.waitForTimeout(800);
  const errore = await page.evaluate(() => document.querySelector('[data-testid="font-upload-panello"]')?.innerText ?? "");
  check(/non riconosciuto|non si carica|\.ttf, .otf/i.test(errore), "il finto font viene rifiutato con un messaggio onesto");

  // ── 3. persistenza: ricarico la pagina, i «Miei font» restano ──
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ed, undefined, { timeout: 45_000 });
  await page.waitForTimeout(1_200);
  const mieiDopo = await page.evaluate(() => {
    try { return (JSON.parse(localStorage.getItem("immaginia.font-mie") || "[]")).length; } catch { return 0; }
  });
  check(mieiDopo > 0, `i «Miei font» sopravvivono al ricaricamento (${mieiDopo})`);
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

async function paginaUpload(page) {
  await page.route("**/api/fonts-upload**", (route) => {
    uploadOk++;
    const nome = uploadOk === 1 ? "noto-caricato" : "noto-2";
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        url: `/api/files/font/utente/${nome}.ttf`,
        nome,
        formato: "ttf",
        byte: 1000,
      }),
    });
  });
  // l'URL che la rotta restituisce va finto ANCHE lui: il pannello registra il
  // FontFace e scrive i «Miei font» SOLO dopo il suo caricamento — se la
  // richiesta va al server vero la prima risposta può tardare (compilazione
  // della rotta in dev) e la prova legge lo storage prima del tempo.
  await page.route("**/api/files/font/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "font/ttf",
      body: TTF_SISTEMA_BYTES,
    }),
  );
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: l'upload dei font tiene — licenza, magic number, persistenza.");
