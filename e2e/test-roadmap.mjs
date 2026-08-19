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
    (await page.locator("h1").textContent())?.includes("ricco, semplice e affidabile"),
    "la pagina mostra il messaggio di prodotto",
  );
  // Una sola fonte per la versione attesa: l'etichetta stampata era rimasta a
  // «-14» mentre il controllo verificava «-16», e un log che dice il falso è
  // peggio di un log assente — sembra che il test controlli un'altra cosa.
  const ROADMAP_VERSION = "2026.08.03-103";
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
    text.includes("Disponibile") &&
      text.includes("Consolidamento in corso") &&
      text.includes("Prossimi lavori") &&
      text.includes("Versione online e ultimo aggiornamento") &&
      text.includes("Libreria creativa più ricca") &&
      text.includes("Tabelle professionali") &&
      text.includes("Mosaici modificabili") &&
      text.includes("Traduzione completa delle immagini") &&
      text.includes("Template Center") &&
      text.includes("Richiesto dalla comunità"),
    "la roadmap pubblica espone capacità, priorità e prossimi lavori",
  );
  check(
    !text.includes("Marco") &&
      !text.includes("margine") &&
      !text.includes("pareggio") &&
      !text.includes("fatturato") &&
      !text.includes("credenziali di") &&
      !text.includes("ServerPlan") &&
      !text.includes("Stripe") &&
      !text.includes("Vercel"),
    "la roadmap pubblica non espone persone, conti o dettagli operativi",
  );

  const sitemap = await page.goto(`${BASE_URL}/sitemap.xml`, {
    waitUntil: "domcontentloaded",
  });
  check(
    sitemap?.status() === 200 && (await sitemap.text()).includes("/roadmap"),
    "la sitemap include /roadmap",
  );

  // ── Percorsi localizzati: /{locale}/roadmap (19/8, ricostruito) ────────
  // La logica è quella della home: /it_it/roadmap, /pt_pt/roadmap.
  // Il percorso è sempre "roadmap", cambia il prefisso della lingua.
  for (const [percorso, lingua] of [
    ["/it_it/roadmap", "it"],
    ["/pt_pt/roadmap", "pt"],
    ["/ru_ru/roadmap", "ru"],
  ]) {
    const pagina = await browser.newPage();
    try {
      const risposta = await pagina.goto(BASE_URL + percorso, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      const corpo = await pagina.textContent("main").catch(() => "");
      check(
        risposta?.status() === 200 && corpo !== "",
        `il percorso localizzato ${percorso} serve la pagina (${risposta?.status()})`,
      );
      const cookie = await pagina.context().cookies();
      const seminato = cookie.find((c) => c.name === "immaginia.lang");
      check(
        seminato?.value === lingua,
        `il percorso ${percorso} semina la lingua (${seminato?.value ?? "nessuna"}, attesa ${lingua})`,
      );
    } finally {
      await pagina.close();
    }
  }

  // gli hreflang dichiarati ci sono, uno per locale
  const paginaCanonica = await browser.newPage();
  try {
    await paginaCanonica.goto(BASE_URL + "/roadmap", { waitUntil: "domcontentloaded" });
    const alternati = await paginaCanonica.$$eval(
      'link[rel="alternate"][hreflang]',
      (nodi) => nodi.map((n) => n.getAttribute("hreflang")),
    );
    check(alternati.length >= 30, `gli hreflang sono dichiarati (${alternati.length}, attesi >= 30)`);
  } finally {
    await paginaCanonica.close();
  });
    const alternati = await paginaCanonica.$$eval(
      'link[rel="alternate"][hreflang]',
      (nodi) => nodi.map((n) => n.getAttribute("hreflang")),
    );
    check(alternati.length >= 36, `gli hreflang sono dichiarati (${alternati.length}, attese >= 36)`);
  } finally {
    await paginaCanonica.close();
  }
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(
  `\n${failures.length ? "✗" : "✓"} roadmap: ${total - failures.length}/${total}`,
);
process.exit(failures.length ? 1 : 0);
