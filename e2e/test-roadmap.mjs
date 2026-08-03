import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

try {
  const response = await page.goto(`${BASE_URL}/roadmap`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="public-roadmap"]', {
    timeout: 15_000,
  });

  check(response?.status() === 200, "/roadmap risponde 200");
  check(
    (await page.locator("h1").textContent())?.includes("studio creativo"),
    "la pagina mostra il messaggio di prodotto",
  );
  // Una sola fonte per la versione attesa: l'etichetta stampata era rimasta a
  // «-14» mentre il controllo verificava «-16», e un log che dice il falso è
  // peggio di un log assente — sembra che il test controlli un'altra cosa.
  const ROADMAP_VERSION = "2026.08.03-100";
  check(
    (await page
      .locator('[data-testid="public-roadmap"]')
      .getAttribute("data-roadmap-version")) === ROADMAP_VERSION,
    `espone la versione roadmap corrente ${ROADMAP_VERSION}`,
  );
  check(
    Boolean(
      await page
        .locator('[data-testid="public-roadmap"]')
        .getAttribute("data-revision"),
    ),
    "espone la revisione distribuita",
  );
  check(
    (await page.locator('[data-testid="roadmap-revision"]').count()) === 1,
    "la revisione è visibile una sola volta",
  );
  check(
    (await page.locator("body").evaluate((body) => body.scrollWidth)) === 390,
    "nessun overflow orizzontale a 390 px",
  );
  const text = await page.locator("main").innerText();
  check(
    text.includes("Ripristino mobile completo") &&
      text.includes("homepage locali") &&
      text.includes("MUSA V1") &&
      text.includes("Immaginia Quest V1") &&
      text.includes("Audit degli stati") &&
      text.includes("copia/incolla tra progetti") &&
      text.includes("Cosa posso fare autonomamente") &&
      text.includes("Terzo refactoring completato") &&
      // «Quinto split» stava fra le cose in coda. Dal 26/7 è FATTO, quindi la
      // pagina pubblica non lo promette più: il controllo segue il fatto, e al
      // suo posto verifica una delle novità consegnate quel giorno.
      text.includes("Sottotitoli dall'audio") &&
      text.includes("Novità e versioni") &&
      text.includes("Sfide della settimana") &&
      text.includes("Attestati verificabili") &&
      text.includes("MUSA V2") &&
      text.includes("Console antifrode") &&
      text.includes("quanti aspettano una risposta") &&
      text.includes("si modificano dal pannello di controllo") &&
      // ⚠️ «Roadmap alimentata dalle vostre richieste» stava fra i requisiti
      // registrati e prometteva come passo successivo il voto sulle richieste
      // — consegnato dalla release 95 lo STESSO giorno, e descritto due
      // sezioni più in alto fra le cose disponibili. La scheda è stata tolta
      // il 2/8; qui il controllo segue il fatto, come già fatto per il
      // «Quinto split» qui sopra: al suo posto verifica che la pagina racconti
      // la funzione dalla parte giusta. Questa prova è ciò che ha reso ROSSA
      // la rimozione — cioè ha funzionato.
      text.includes("adesso si votano") &&
      text.includes("Sottotitoli video") &&
      // Consegnati il 26/7 nella release -17: erano promesse in coda, ora
      // sono fatti, e la pagina deve raccontarlo dalla parte giusta.
      text.includes("generatore di immagini ha una pagina tutta sua") &&
      text.includes("Chiedo una critica") &&
      text.includes("Impostazioni email nel pannello di controllo"),
    "i nuovi requisiti sono presenti",
  );

  const sitemap = await page.goto(`${BASE_URL}/sitemap.xml`, {
    waitUntil: "domcontentloaded",
  });
  check(
    sitemap?.status() === 200 && (await sitemap.text()).includes("/roadmap"),
    "la sitemap include /roadmap",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(
  `\n${failures.length ? "✗" : "✓"} roadmap: ${total - failures.length}/${total}`,
);
process.exit(failures.length ? 1 : 0);
