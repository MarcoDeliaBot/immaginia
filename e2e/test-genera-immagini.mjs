import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// GENERATORE DI IMMAGINI, PAGINA DEDICATA (26/7, punto 8 della coda).
//
// La generazione vera è un servizio esterno: qui non si verifica se l'immagine
// è bella, si verifica ciò che è nostro e deterministico — che lo stile finisca
// nel testo mandato al modello, che le proporzioni arrivino davvero al server
// invece di essere un'etichetta senza effetto, che chi non ha un account veda
// un invito e non un pulsante che darà 401, e che un errore del servizio venga
// riferito con parole invece che ingoiato.

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
// Su una macchina con browser inglese l'interfaccia parla inglese e i controlli
// sul testo italiano fallirebbero senza che ci sia alcun difetto.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

// ── 1) Visitatore senza account ──
const anon = await context.newPage();
await anon.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);

try {
  await anon.goto(`${BASE_URL}/genera-immagini`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await anon.waitForSelector('[data-testid="genera-immagini"]', { timeout: 30_000 });
  check(true, "la pagina pubblica del generatore esiste");

  check(
    (await anon.locator('[data-testid="genera-limits"] li').count()) >= 3,
    "i limiti del servizio gratuito sono scritti in pagina",
  );
  const limits = await anon.textContent('[data-testid="genera-limits"]');
  check(
    limits.includes("non vengono salvate"),
    "dice che le immagini non vengono salvate, prima e non dopo",
  );

  await anon
    .locator('[data-testid="genera-signup"]')
    .waitFor({ state: "visible", timeout: 15_000 });
  check(
    (await anon.locator('[data-testid="genera-send"]').count()) === 0,
    "senza account si invita a registrarsi invece di offrire un pulsante che darebbe 401",
  );
} catch (error) {
  check(false, `eccezione (visitatore): ${error?.message || error}`);
}

// ── 2) Utente autenticato ──
// Il login lo decide il SERVER e arriva come prop: un finto `/api/auth/session`
// non basterebbe, perché la pagina non lo guarda. Il ramo «entrato» si prova
// quindi sull'anteprima isolata, che monta lo stesso componente con il valore
// giusto — e il collegamento fra pagina e componente lo garantisce il tipo.
const pg = await context.newPage();

// L'ultima richiesta di generazione, per verificare che cosa è stato spedito.
let lastBody = null;
let mode = "ok";
await pg.route("**/api/ai/generate-image", async (route) => {
  lastBody = JSON.parse(route.request().postData() || "{}");
  if (mode === "error") {
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: "", error: "quota esaurita sul provider" }),
    });
  }
  if (mode === "429") {
    return route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "rate limit" }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: PNG }),
  });
});

try {
  await pg.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  check(true, "con l'account si vede il pulsante di generazione");

  // Testo povero: il consiglio arriva PRIMA di spendere una generazione
  await pg.fill('[data-testid="genera-prompt"]', "un gatto");
  await pg.waitForSelector('[data-testid="genera-advice"]', { timeout: 10_000 });
  check(true, "una descrizione di due parole riceve un consiglio prima dell'invio");

  // Testo ricco: il consiglio sparisce
  await pg.fill(
    '[data-testid="genera-prompt"]',
    "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  );
  await pg
    .locator('[data-testid="genera-advice"]')
    .waitFor({ state: "detached", timeout: 10_000 })
    .then(() => check(true, "una descrizione ricca non riceve avvisi inutili"))
    .catch(() => check(false, "una descrizione ricca non riceve avvisi inutili"));

  // Stile e proporzioni scelti a mano
  await pg.click('[data-testid="genera-style-acquerello"]');
  await pg.click('[data-testid="genera-ratio-orizzontale"]');
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-result-item"]', { timeout: 20_000 });

  check(
    lastBody?.prompt?.startsWith("un faro sulla scogliera"),
    "il soggetto scritto dalla persona resta in testa al testo",
  );
  check(
    (lastBody?.prompt || "").includes("watercolour"),
    "lo stile viene aggiunto al testo mandato al modello",
  );
  check(
    lastBody?.ratio === "orizzontale",
    "le proporzioni arrivano al server, non sono solo un'etichetta",
  );
  check(
    (await pg.locator('[data-testid="genera-result-item"] a[download]').count()) === 1,
    "il risultato si può scaricare",
  );

  // Errore del servizio: si riferisce, non si ingoia
  mode = "error";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-error"]', { timeout: 20_000 });
  check(
    (await pg.textContent('[data-testid="genera-error"]')).includes("quota esaurita"),
    "il messaggio del servizio viene riportato, non sostituito da un generico",
  );

  // Limite nostro: si spiega quanto aspettare
  mode = "429";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="genera-error"]')
        ?.textContent?.includes("8 immagini al minuto"),
    { timeout: 20_000 },
  );
  check(true, "superato il limite si dice qual è il limite e che basta aspettare");

  // Le immagini già generate restano: un errore non porta via il lavoro fatto
  check(
    (await pg.locator('[data-testid="genera-result-item"]').count()) === 1,
    "un errore non cancella le immagini già generate",
  );

  // ── 3) Cronologia, «rigenera» e «apri nell'editor» (punto 1 della coda) ──
  await pg.waitForSelector('[data-testid="genera-storico"]', { timeout: 10_000 });
  const voci = await pg.locator('[data-testid="genera-storico-voce"]').count();
  check(voci === 1, `la ricetta riuscita entra in cronologia (${voci})`);

  // Le immagini NON finiscono in `localStorage`: un data URL da un megabyte
  // riempirebbe lo spazio del browser in due generazioni.
  const salvato = await pg.evaluate(() =>
    window.localStorage.getItem("immaginia.genera.storico"),
  );
  check(
    Boolean(salvato) && !salvato.includes("data:image"),
    "in cronologia si salva la ricetta, non l'immagine",
  );
  check(
    salvato.includes("faro") && salvato.includes("orizzontale"),
    "la ricetta conserva testo, stile e proporzioni",
  );

  // I tentativi falliti non sporcano la cronologia: prima ce n'erano due.
  check(voci === 1, "un tentativo fallito non entra in cronologia");

  // «Rigenera» ricompila il modulo e rilancia con la stessa ricetta.
  mode = "ok";
  await pg.click('[data-testid="genera-rigenera"]');
  await pg.waitForFunction(
    () =>
      document.querySelectorAll('[data-testid="genera-result-item"]').length === 2,
    { timeout: 20_000 },
  );
  check(
    lastBody?.ratio === "orizzontale" &&
      (lastBody?.prompt || "").includes("watercolour"),
    "«rigenera» rimanda la stessa ricetta, stile compreso",
  );
  check(
    (await pg.locator('[data-testid="genera-storico-voce"]').count()) === 1,
    "rigenerare la stessa idea non crea una seconda riga identica",
  );

  // «Apri nell'editor»: crea un progetto e ci porta dentro.
  let creato = null;
  await pg.route("**/api/projects", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    creato = JSON.parse(route.request().postData() || "{}");
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "nuovo-progetto" } }),
    });
  });
  await pg.locator('[data-testid="genera-apri-editor"]').first().click();
  await pg.waitForFunction(() => location.pathname.includes("/editor/"), {
    timeout: 20_000,
  });
  check(
    pg.url().includes("/editor/nuovo-progetto"),
    `porta all'editor sul progetto nuovo (${pg.url().split("/").slice(-2).join("/")})`,
  );
  check(
    creato?.width === 1216 && creato?.height === 688,
    "il progetto nasce con le proporzioni dell'immagine, non quadrato",
  );
  const dentro = JSON.parse(creato?.json ?? "{}");
  check(
    (dentro.objects ?? []).some((o) => o.type === "image" && o.src?.startsWith("data:")),
    "l'immagine generata è dentro il progetto",
  );
  check(
    (dentro.objects ?? []).some((o) => o.name === "clip"),
    "il progetto ha l'area pagina, altrimenti si apre senza confini",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
