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
    (await page.locator("h1").textContent())?.includes("richer, simpler and more reliable"),
    "la pagina canonica mostra il messaggio di prodotto in inglese",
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
  // ⚠️ Dal 25/8 «in corso», «prossimi» e le consegne datate sono GENERATI da
  // ROADMAP.md (npm run lavori:pubblici): i singoli testi cambiano quando la
  // coda cambia, quindi qui si verificano le SEZIONI e i conteggi, non frasi
  // che il generatore ha il diritto di riscrivere domani.
  check(
    text.includes("Available now") &&
      text.includes("Being consolidated") &&
      text.includes("What comes next") &&
      text.includes("Delivered, with dates") &&
      text.includes("Requested by the community"),
    "la roadmap canonica espone capacità, consegne, priorità e prossimi lavori (in inglese)",
  );
  const consegneContate = await page
    .locator('[data-testid="roadmap-consegne"] li')
    .count();
  check(
    consegneContate >= 10,
    `le consegne datate generate sono sulla pagina (${consegneContate} righe)`,
  );
  check(
    (await page.locator('[data-testid="roadmap-consegne"] time').first().textContent())
      ?.trim().length > 0,
    "ogni consegna porta la sua data",
  );
  check(
    (await page.locator('[data-testid="roadmap-next"] li').count()) > 0,
    "i prossimi lavori generati sono sulla pagina",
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
  // La voce 215 (24/8): una rotta che si lascia usare senza il ruolo giusto.
  // Un difetto di sicurezza APERTO non deve comparire qui in NESSUNA forma —
  // il filtro lo garantisce a monte, questa riga lo verifica sulla pagina servita.
  check(
    !text.includes("MCP") &&
      !/senza (essere )?amministratore/i.test(text) &&
      !/without (an )?administrator/i.test(text),
    "nessuna traccia dei difetti di sicurezza aperti sulla pagina servita",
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
  for (const [percorso, lingua, atteso, vietato] of [
    // it_it ha un testo suo; pt_pt e ru_ru non ce l'hanno ancora e devono
    // APPOGGIARE L'INGLESE — mai l'italiano, che sarebbe la lingua di un
    // altro paese qualunque per chi legge in russo.
    ["/it_it/roadmap", "it", "Disponibile adesso", "Available now"],
    ["/pt_pt/roadmap", "pt", "Available now", "Disponibile adesso"],
    ["/ru_ru/roadmap", "ru", "Available now", "Disponibile adesso"],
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
      check(
        corpo.includes(atteso) && !corpo.includes(vietato),
        `${percorso} serve la lingua giusta (deve contenere "${atteso}", non "${vietato}")`,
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

  // ── I 26 percorsi vecchi non devono morire (voce 183) ─────────────────────
  // ⚠️ Questa prova mancava, ed e' il motivo per cui il difetto e' arrivato in
  // produzione: la tabella dei redirect c'era, l'avevo CONTATA (26 voci) e
  // avevo provato cinque percorsi — tutti ASCII, tutti verdi. I tredici non
  // ASCII rispondevano 404 perche' il pathname arriva percent-encoded. Contare
  // le righe di una tabella non e' provare che funzioni, e provare a campione
  // significa provare i casi facili.
  for (const [vecchio, atteso] of [
    ["/percorso", "/it_it/roadmap"],
    ["/feuille-de-route", "/fr_fr/roadmap"],
    // I due qui sotto sono la ragione della prova: non ASCII.
    [encodeURI("/дорожная-карта"), "/ru_ru/roadmap"],
    [encodeURI("/路线图"), "/zh_cn/roadmap"],
  ]) {
    const r = await page.request.get(BASE_URL + vecchio, { maxRedirects: 0 });
    check(
      r.status() === 308,
      `${decodeURI(vecchio)} risponde 308 permanente (ha risposto ${r.status()})`,
    );
    const dove = r.headers()["location"] || "";
    check(
      decodeURI(dove).endsWith(atteso),
      `${decodeURI(vecchio)} porta a ${atteso} (porta a ${decodeURI(dove) || "nessun posto"})`,
    );
  }

  // ── Il ripiego visto dal cookie (voce 186) ────────────────────────────────
  // Qui il percorso TACE, quindi decide il cookie: con una lingua non tradotta
  // il visitatore deve ricevere l'inglese, non un errore e non l'italiano.
  const paginaRipiego = await browser.newPage();
  try {
    await paginaRipiego.context().addCookies([
      { name: "immaginia.lang", value: "pl", url: BASE_URL },
    ]);
    await paginaRipiego.goto(BASE_URL + "/roadmap", { waitUntil: "domcontentloaded" });
    const corpoRipiego = await paginaRipiego.textContent("main").catch(() => "");
    check(
      corpoRipiego.includes("Available now") && !corpoRipiego.includes("Disponibile adesso"),
      "una lingua non tradotta (pl) appoggia l'inglese, non l'italiano",
    );
    const linguaDoc = await paginaRipiego.getAttribute("main", "lang");
    check(
      linguaDoc === "pl",
      `il documento dichiara la lingua chiesta (${linguaDoc})`,
    );
  } finally {
    await paginaRipiego.close();
  }

  // gli hreflang dichiarati ci sono, uno per locale
  const paginaCanonica = await browser.newPage();
  try {
    await paginaCanonica.goto(BASE_URL + "/roadmap", { waitUntil: "domcontentloaded" });
    const alternati = await paginaCanonica.$$eval(
      'link[rel="alternate"][hreflang]',
      (nodi) => nodi.map((n) => n.getAttribute("hreflang")),
    );
    // ⚠️ NIENTE NUMERI SCRITTI A MANO. Il 19/8 questa riga diceva ">= 74"
    // perche' qualcuno aveva contato le chiavi con un grep che ne prendeva due
    // per locale: sono 37. Un numero copiato a mano in una prova non protegge
    // niente — dice solo quello che credeva chi l'ha scritto. Adesso la pagina
    // DICHIARA quante alternative emette e la prova verifica che siano tutte lì.
    const attesi = Number(
      await paginaCanonica.getAttribute("main", "data-alternate-attesi"),
    );
    check(
      attesi > 0 && alternati.length === attesi,
      `gli hreflang emessi sono quanti la pagina ne dichiara (${alternati.length} su ${attesi})`,
    );
    // ⚠️ E come sono scritti conta quanto quanti sono: un hreflang si scrive
    // "en-US" col TRATTINO. "en_us" non e' valido e i motori lo ignorano —
    // trentasette alternative non valide valgono zero, e una prova che conta
    // soltanto non se ne accorge.
    const malformati = alternati.filter((x) => !/^([a-z]{2}(-[A-Za-z0-9]{2,8})?|x-default)$/.test(String(x)));
    check(
      malformati.length === 0,
      `ogni hreflang ha un codice lingua valido (malformati: ${malformati.join(", ") || "nessuno"})`,
    );
    check(
      alternati.includes("x-default"),
      "c'e' l'alternativa x-default per chi non combacia con nessuna lingua",
    );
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
