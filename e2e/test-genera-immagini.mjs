import { chromium } from "playwright";
import sharp from "sharp";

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

// ── LE PROPORZIONI ARRIVANO FINO ALLO SCHERMO (voce 106, 12/8) ──────────────
//
// ⚠️ QUI SERVONO IMMAGINI **VERE**. Fino al 12/8 questa suite usava un PNG da
// 1 × 1 scritto in base64 dentro il file, e andava bene finché si verificava
// che l'immagine ci fosse.
// Le prove nuove misurano il riquadro in cui l'immagine viene disegnata e lo
// confrontano con le misure naturali del file: con un pixel quadrato ogni
// rapporto darebbe 1, e la prova sarebbe verde anche col difetto. Si fabbricano
// con `sharp` — già dipendenza del progetto — alle misure esatte che servono.
const immagineVera = async (width, height) => {
  const dati = await sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${dati.toString("base64")}`;
};

// ⚠️ 1232 × 688 E NON 1216 × 688, cioè NON la misura del preset «Orizzontale
// 16:9». È il cuore della prova: il fornitore ha arrotondato di un quanto (16
// pixel, quelli che FLUX dichiara), il server ha misurato il file e ha
// accettato — 1,3 % di scarto, dentro la tolleranza — e da qui in avanti tutto
// deve usare **1232**. Chi tornasse a costruire il progetto con
// `ratioSize(image.ratio)` scriverebbe 1216, e questa suite diventerebbe rossa.
const LARGA_VERA = { width: 1232, height: 688 };
const IMG_LARGA = await immagineVera(LARGA_VERA.width, LARGA_VERA.height);
const RITRATTO_VERO = { width: 896, height: 1184 };
const IMG_RITRATTO = await immagineVera(RITRATTO_VERO.width, RITRATTO_VERO.height);
const IMG_QUADRATA = await immagineVera(1024, 1024);

/** Il rapporto del riquadro in cui l'immagine è disegnata davvero. */
const rapportoDisegnato = (locator) =>
  locator.evaluate((nodo) => {
    const box = nodo.getBoundingClientRect();
    return {
      disegnato: box.height > 0 ? box.width / box.height : 0,
      naturale: nodo.naturalHeight > 0 ? nodo.naturalWidth / nodo.naturalHeight : 0,
      classi: nodo.className,
      // Le misure DICHIARATE nell'etichetta: vedi il commento della prova che
      // le usa — non sono la stessa cosa del riquadro disegnato.
      larghezzaDichiarata: nodo.getAttribute("width"),
      altezzaDichiarata: nodo.getAttribute("height"),
    };
  });

/**
 * Due rapporti sono lo stesso rapporto a meno dell'arrotondamento del layout.
 *
 * ⚠️ MEZZO PER CENTO, e il numero e' stato scelto misurando. Il primo tentativo
 * diceva 2 %, ed era una soglia che NON distingueva il difetto: fra il preset
 * (1216 × 688) e la misura vera dell'immagine di prova (1232 × 688) corre l'1,3
 * %, quindi una pagina tornata a fidarsi del preset sarebbe rimasta verde. Il
 * riquadro disegnato lo decide il rapporto dichiarato, e l'arrotondamento del
 * layout su un riquadro da ~480 px vale meno dello 0,05 %: mezzo per cento e'
 * dieci volte il rumore e due volte e mezzo piu' stretto del difetto.
 */
const stessoRapporto = (a, b) => a > 0 && b > 0 && Math.abs(a - b) / b < 0.005;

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
  // ⚠️ RISCRITTA IL 7/8 (voce 58). Cercava «non vengono salvate», che era la
  // frase esatta: dal momento in cui il Pro conserva le immagini quella frase
  // e' diventata falsa per meta' delle persone, e la prova sarebbe caduta
  // sulla PAROLA invece che sul fatto. Adesso pretende che siano dichiarati
  // **entrambi** i casi — perche' e' quello che la sezione «onestamente»
  // promette, e perche' dichiararne uno solo e' esattamente il difetto.
  check(
    limits.includes("non restano sui nostri server"),
    "dice a chi non paga che le immagini non restano",
  );
  check(
    limits.includes("Con il Pro le teniamo noi"),
    "e dice anche l'altro caso, invece di lasciarlo indovinare",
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
// VOCE 131, residuo: cosa risponde la RIPROVA della conservazione
let esitoRiprova = "ok"; // ok | 401 | 422 | 500
let richiesteRiprova = 0; // quante volte la pagina ha riprovato a conservare
const corpiRiprova = []; // i CORPI spediti: per l'idempotenza (voce 131)
await pg.route("**/api/ai/generate-image/conserva", async (route) => {
  richiesteRiprova++;
  corpiRiprova.push(route.request().postData() ?? "");
  if (esitoRiprova === "401") {
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "unauthorized" }) });
  }
  if (esitoRiprova === "422") {
    return route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ stato: "errore", motivo: "immagine assente o troppo grande" }) });
  }
  if (esitoRiprova === "500") {
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ stato: "errore", motivo: "il registro non risponde" }) });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ stato: "conservata", url: "/api/files/conservata-dalla-riprova" }),
  });
});

// ── LE DUE FASI (23/8/2026) ──────────────────────────────────────────────────
// La pagina non chiama più una rotta sola. Prima ACCODA — e quella risposta è
// un attimo, sempre dentro il muro dei 60 secondi della piattaforma — poi
// RITIRA. Le finte seguono la stessa forma, perché una prova che intercetta una
// rotta che nessuno chiama più non prova niente: passa, e passa per sbaglio.
//
// ⚠️ `lastBody` si legge dall'ACCODAMENTO: è lì che viaggiano il testo e la
// proporzione. Il ritiro porta solo il biglietto.
await pg.route("**/api/ai/generate-image/avvia", async (route) => {
  lastBody = JSON.parse(route.request().postData() || "{}");
  // Il limite a raffica sta sulla prima fase, perché è la fase che COSTA:
  // mettere un disegno in coda sulla GPU condivisa. Il ritiro non accoda.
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
    // `attesaMassimaMs` lo manda il servitore, che lo deriva dalle proprie
    // scadenze: la pagina non deve scrivere nessun numero a mano.
    body: JSON.stringify({ lavoro: "biglietto-finto-di-prova", attesaMassimaMs: 49_000 }),
  });
});

await pg.route("**/api/ai/generate-image/ritira", async (route) => {
  if (mode === "error") {
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: "", error: "quota esaurita sul provider" }),
    });
  }
  // VOCE 131, residuo: la generazione riesce, la CONSERVAZIONE no. Il file
  // si consegna lo stesso, e la pagina deve dirlo con la riprova accanto.
  if (mode === "tenuta-errore") {
    // 1024×1024: le ripartenze di questa sezione tornano al preset di
    // fabbrica (quadrato), e il guardiano del cliente rifiuterebbe una
    // risposta con le misure di un altro preset — giustamente.
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: IMG_LARGA,
        width: 1024,
        height: 1024,
        tenutaErrore: { stato: "errore", motivo: "bucket irraggiungibile" },
      }),
    });
  }
  // Il rifiuto del server quando il fornitore manda un'altra proporzione
  // (voce 106): 422, la parola in codice per i log **e** la frase per chi
  // legge. La pagina deve mostrare la seconda, non la prima.
  if (mode === "proporzione") {
    return route.fulfill({
      status: 422,
      contentType: "application/json",
      body: JSON.stringify({
        data: "",
        error: "proporzione-sbagliata",
        messaggio:
          "Il servizio ha restituito un'immagine 1024×1024, che non ha le proporzioni che hai chiesto (Orizzontale 16:9, 1216×688). Non te la consegniamo ritagliata né stirata: riprova, di solito al secondo tentativo arriva giusta.",
        width: 1024,
        height: 1024,
      }),
    });
  }
  // ⚠️ La risposta porta le misure VERE del file, non quelle del preset: è il
  // contratto nuovo della rotta (voce 106).
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: IMG_LARGA,
      width: LARGA_VERA.width,
      height: LARGA_VERA.height,
      rapporto: 1.7907,
    }),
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

  // ── L'ANTEPRIMA NON RITAGLIA (voce 106, criterio D) ──────────────────────
  // Non si guarda una classe CSS: si misura il riquadro in cui l'immagine è
  // disegnata e lo si confronta con le misure naturali del file. Un
  // contenitore quadrato con riempimento darebbe rapporto 1 su un'immagine che
  // vale 1,79, ed è esattamente il difetto della voce.
  const anteprima = await rapportoDisegnato(
    pg.locator('[data-testid="genera-result-item"] img').first(),
  );
  check(
    stessoRapporto(anteprima.disegnato, LARGA_VERA.width / LARGA_VERA.height),
    `l'anteprima ha il rapporto vero dell'immagine (${anteprima.disegnato.toFixed(3)} contro ${(LARGA_VERA.width / LARGA_VERA.height).toFixed(3)})`,
  );
  check(
    stessoRapporto(anteprima.disegnato, anteprima.naturale),
    `l'immagine intera ci sta dentro, non è tagliata (naturale ${anteprima.naturale.toFixed(3)})`,
  );
  check(
    !anteprima.classi.includes("object-cover") &&
      !anteprima.classi.includes("aspect-square"),
    `l'anteprima non usa né il riempimento né il quadrato (${anteprima.classi})`,
  );
  // ⚠️ E LE MISURE DICHIARATE, che sono una cosa DIVERSA dal riquadro disegnato.
  // Scoperto rimettendo il difetto apposta (12/8): con le misure del preset al
  // posto di quelle vere le tre prove qui sopra restavano VERDI. Non è un
  // difetto loro: un'immagine già caricata prende il rapporto del riquadro da
  // sé stessa — l'etichetta conta solo *prima* che arrivi. Ed è proprio lì che
  // serve: è il posto che la pagina tiene occupato mentre l'immagine viaggia, e
  // dichiararlo sbagliato fa saltare il testo sotto al primo fotogramma. Le tre
  // prove sopra vedono il ritaglio; questa vede la dichiarazione.
  check(
    anteprima.larghezzaDichiarata === String(LARGA_VERA.width) &&
      anteprima.altezzaDichiarata === String(LARGA_VERA.height),
    `il posto tenuto occupato prima dell'arrivo è quello vero (${anteprima.larghezzaDichiarata}×${anteprima.altezzaDichiarata})`,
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
        ?.textContent?.includes("8 immagini ogni 15 minuti"),
    { timeout: 20_000 },
  );
  check(true, "superato il limite si dice qual è il limite e che basta aspettare");

  // ── PROPORZIONE SBAGLIATA: SI RIFIUTA, E LO SI SPIEGA (voce 106, criterio C)
  // Il server ha misurato il file e ha visto che non è quello che era stato
  // chiesto. Alla persona deve arrivare la frase, non la parola in codice:
  // «proporzione-sbagliata» scritto in faccia a qualcuno non è un messaggio.
  mode = "proporzione";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="genera-error"]')
        ?.textContent?.includes("1024×1024"),
    { timeout: 20_000 },
  );
  const rifiuto = await pg.textContent('[data-testid="genera-error"]');
  check(
    rifiuto.includes("1216×688") && rifiuto.includes("Orizzontale 16:9"),
    "il rifiuto dice che cosa era stato chiesto, non solo che cosa è arrivato",
  );
  check(
    !rifiuto.includes("proporzione-sbagliata"),
    `alla persona arriva la frase, non la parola in codice (${rifiuto.slice(0, 60)}…)`,
  );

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
  // ⚠️ RISCRITTA IL 12/8 (voce 106), E LA VECCHIA PASSAVA PER IL MOTIVO
  // SBAGLIATO. Cercava `1216 × 688` mentre il finto server restituiva un PNG da
  // **1 × 1**: l'unico modo di ottenere quei numeri era che il codice li
  // prendesse dal PRESET, cioè proprio il difetto che la voce 106 doveva
  // togliere. La prova proteggeva l'intenzione giusta — «il progetto non deve
  // nascere quadrato» — con un metodo che confermava il difetto, ed è il caso
  // di scuola della verifica che passa per il motivo sbagliato.
  // Adesso il finto server manda un'immagine VERA da 1232 × 688 e dichiara
  // quelle misure: 1232 non è il preset, quindi questo confronto si può
  // superare **solo** leggendo la risposta.
  check(
    creato?.width === LARGA_VERA.width && creato?.height === LARGA_VERA.height,
    `il progetto nasce con le misure vere dell'immagine (${creato?.width}×${creato?.height})`,
  );
  check(
    creato?.width !== 1216,
    "e non con quelle del preset, che sono un'altra cosa",
  );
  const dentroImmagine = JSON.parse(creato?.json ?? "{}").objects?.find(
    (o) => o.type === "image",
  );
  check(
    dentroImmagine?.width === LARGA_VERA.width &&
      dentroImmagine?.height === LARGA_VERA.height &&
      dentroImmagine?.scaleX === 1 &&
      dentroImmagine?.scaleY === 1,
    "l'immagine dentro il progetto non è né stirata né rimpicciolita (scala 1:1)",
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

// ── 3bis) LA DIFESA DEL BROWSER QUANDO IL SERVER NON MANDA LE MISURE ────────
//
// (voce 106, seconda revisione Codex del 12/8.) La pagina sa misurare da sola
// l'immagine quando la risposta non porta le misure — una versione vecchia del
// server, durante il tempo in cui le due convivono. La prima stesura si fermava
// lì: misurava e poi accettava qualunque cosa, cioè rimetteva il difetto proprio
// nella finestra in cui è più probabile incontrarlo. Adesso applica lo stesso
// confronto del server, e queste due prove lo verificano nelle due direzioni —
// perché una difesa che dice sempre «no» non è una difesa, è un guasto.
const legacy = await context.newPage();
let corpoLegacy = { data: IMG_QUADRATA };
await legacy.route("**/api/ai/generate-image/avvia", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ lavoro: "biglietto-finto-legacy", attesaMassimaMs: 49_000 }),
  }),
);
await legacy.route("**/api/ai/generate-image/ritira", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(corpoLegacy),
  }),
);
let progettoLegacy = null;
await legacy.route("**/api/projects", (route) => {
  if (route.request().method() !== "POST") return route.fallback();
  progettoLegacy = JSON.parse(route.request().postData() || "{}");
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { id: "progetto-legacy" } }),
  });
});

try {
  await legacy.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await legacy.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await legacy.fill(
    '[data-testid="genera-prompt"]',
    "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  );
  await legacy.click('[data-testid="genera-ratio-orizzontale"]');

  // (a) DIREZIONE NEGATIVA: risposta senza misure, immagine quadrata, richiesta
  // 16:9. Il browser misura e rifiuta, con la stessa frase del server.
  await legacy.click('[data-testid="genera-send"]');
  await legacy.waitForSelector('[data-testid="genera-error"]', { timeout: 20_000 });
  const testoLegacy = await legacy.textContent('[data-testid="genera-error"]');
  check(
    testoLegacy.includes("1024×1024") && testoLegacy.includes("Orizzontale 16:9"),
    `senza le misure dal server il browser misura e rifiuta lo stesso (${testoLegacy.slice(0, 50)}…)`,
  );
  check(
    (await legacy.locator('[data-testid="genera-result-item"]').count()) === 0,
    "e l'immagine sbagliata non entra fra i risultati",
  );

  // (b) DIREZIONE POSITIVA, e viene subito dopo apposta: la stessa risposta
  // senza misure, ma con un'immagine giusta, deve essere ACCETTATA. Una difesa
  // che dice sempre «no» non è una difesa, è un guasto.
  corpoLegacy = { data: IMG_LARGA };
  await legacy.click('[data-testid="genera-send"]');
  await legacy.waitForSelector('[data-testid="genera-result-item"]', { timeout: 20_000 });
  check(true, "e un'immagine giusta senza misure viene accettata, non rifiutata per prudenza");

  // (c) MISURE FRAZIONARIE IN UNA RISPOSTA RIUSCITA (revisione Codex, 12/8).
  // Larghezza e altezza sono PIXEL: `1232.5` non è una misura, è un numero che
  // somiglia a una misura. Non si arrotonda per conto nostro — un
  // arrotondamento è un'invenzione, e su un lato solo cambia il rapporto — si
  // scarta e si rimisura il file, che è l'unica fonte che non stiamo indovinando.
  corpoLegacy = { data: IMG_LARGA, width: 1232.5, height: 688.25 };
  await legacy.click('[data-testid="genera-send"]');
  await legacy.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-result-item"]').length === 2,
    { timeout: 20_000 },
  );
  check(true, "una risposta con misure frazionarie non viene rifiutata: si rimisura il file");

  await legacy.locator('[data-testid="genera-apri-editor"]').first().click();
  await legacy.waitForFunction(() => location.pathname.includes("/editor/"), {
    timeout: 20_000,
  });
  check(
    progettoLegacy?.width === LARGA_VERA.width &&
      progettoLegacy?.height === LARGA_VERA.height,
    `il progetto nasce sulle misure lette dal browser (${progettoLegacy?.width}×${progettoLegacy?.height})`,
  );
  check(
    Number.isInteger(progettoLegacy?.width) && Number.isInteger(progettoLegacy?.height),
    `e sono pixel interi, non i decimali arrivati nella risposta (${progettoLegacy?.width}×${progettoLegacy?.height})`,
  );
} catch (error) {
  check(false, `eccezione (risposta senza misure): ${error?.message || error}`);
}

// ── 3) «LE IMMAGINI GENERATE RESTANO TUE» (voce 58, 7/8) ────────────────────
//
// ⚠️ CHE COSA PROVA E CHE COSA NO, detto invece di lasciato intendere.
// Il salvataggio vero vuole un abbonamento attivo, uno spazio S3 e un
// database: qui il server e' finto. Questo blocco prova il pezzo che il
// browser puo' provare, ed e' il pezzo che vale — che **riaprendo la pagina**
// le immagini conservate ci siano, con la loro descrizione, senza generare
// niente. La regola di quali si tengono e' provata a parte, in unitarie
// (`tests/immagini-tenute.test.ts`), perche' e' pura.
const tenute = await context.newPage();
let elenco = [];
await tenute.route("**/api/ai/immagini", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ immagini: elenco }),
  }),
);

try {
  // (a) DIREZIONE NEGATIVA, e viene per prima apposta: senza immagini
  // conservate la sezione NON deve esistere. Chi non ha il Pro non deve
  // trovarsi un cartello sulla merce che non ha comprato mentre lavora.
  elenco = [];
  await tenute.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await tenute.waitForSelector('[data-testid="genera-limits"]', { timeout: 30_000 });
  check(
    (await tenute.locator('[data-testid="genera-tenute"]').count()) === 0,
    "senza immagini conservate non compare nessuna sezione",
  );

  // (b) DIREZIONE POSITIVA: si RICARICA la pagina — cioe' il gesto vero della
  // promessa, «le ritrovi domani» — e le immagini ci sono.
  // ⚠️ DUE RAPPORTI DIVERSI E IMMAGINI VERE (voce 106, 12/8). Prima erano due
  // quadrati da 512 con dentro un PNG di 1 × 1: con quelle misure il riquadro
  // quadrato e il riempimento — che erano il difetto — non si vedevano, perché
  // un quadrato dentro un quadrato non taglia niente. Un 16:9 e un 3:4 lo
  // rendono visibile, e misurabile.
  elenco = [
    { chiave: "generate/u1/2-b.png", url: IMG_LARGA, prompt: "faro sulla scogliera al tramonto", width: LARGA_VERA.width, height: LARGA_VERA.height, createdAt: "2026-08-07T10:00:00Z" },
    { chiave: "generate/u1/1-a.png", url: IMG_RITRATTO, prompt: "volpe rossa nella neve", width: RITRATTO_VERO.width, height: RITRATTO_VERO.height, createdAt: "2026-08-06T10:00:00Z" },
  ];
  await tenute.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await tenute.waitForSelector('[data-testid="genera-tenute"]', { timeout: 30_000 });
  check(
    (await tenute.locator('[data-testid="genera-tenute"] li').count()) === 2,
    "riaprendo la pagina le immagini conservate ci sono",
  );

  const testo = await tenute.textContent('[data-testid="genera-tenute"]');
  // ⚠️ La descrizione non e' un vezzo: senza, cento miniature quadrate sono
  // indistinguibili e «ritrovi le tue immagini» non serve a niente.
  check(
    testo.includes("faro sulla scogliera"),
    "ogni immagine porta la descrizione con cui e' nata, altrimenti non si riconosce",
  );
  check(testo.includes("100"), "la pagina dice quante se ne tengono");

  // E l'immagine si vede DAVVERO: un `src` presente non basta, un file rotto
  // ha lo stesso `src` di uno buono.
  const caricate = await tenute.$$eval('[data-testid="genera-tenute"] img', (n) =>
    n.filter((i) => i.complete && i.naturalWidth > 0).length,
  );
  check(caricate === 2, `le miniature si caricano davvero (${caricate}/2)`);

  // ── E NON SONO RITAGLIATE (voce 106, criterio D) ─────────────────────────
  // Qui viveva il difetto **visibile** della voce: `aspect-square object-cover`
  // sulla miniatura. Un 16:9 conservato arrivava intero fin qui e veniva
  // mostrato dentro un quadrato, riempito — cioè tagliato ai lati — proprio
  // nel punto in cui la pagina promette che le proporzioni sono vere.
  // La prova misura il riquadro disegnato, non legge una classe: una classe si
  // può togliere lasciando il ritaglio a un contenitore che sta più in su.
  for (const [indice, atteso] of [
    [0, LARGA_VERA],
    [1, RITRATTO_VERO],
  ]) {
    const miniatura = await rapportoDisegnato(
      tenute.locator('[data-testid="genera-tenute"] img').nth(indice),
    );
    check(
      stessoRapporto(miniatura.disegnato, atteso.width / atteso.height),
      `la miniatura ${indice + 1} tiene il rapporto vero ${atteso.width}×${atteso.height} (disegnata ${miniatura.disegnato.toFixed(3)}, attesa ${(atteso.width / atteso.height).toFixed(3)})`,
    );
    check(
      stessoRapporto(miniatura.disegnato, miniatura.naturale),
      `la miniatura ${indice + 1} mostra l'immagine intera, non un ritaglio`,
    );
    check(
      !miniatura.classi.includes("object-cover") &&
        !miniatura.classi.includes("aspect-square"),
      `la miniatura ${indice + 1} non usa né riempimento né quadrato (${miniatura.classi})`,
    );
  }
} catch (error) {
  check(false, `eccezione (immagini conservate): ${error?.message || error}`);
}

// ── VOCE 131, RESIDUO: la conservazione fallita si vede, non perde niente,
// e la riprova ripete SOLO il salvataggio, con i suoi esiti detti a parole ──
try {
  // si riparte dalla pagina pulita: le sezioni prima di questa hanno
  // navigato e lasciato stati che qui non c'entrano
  await pg.goto(`${BASE_URL}/dev/genera-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await pg.fill('[data-testid="genera-prompt"]', "un gatto");
  mode = "tenuta-errore";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { timeout: 20_000 });
  check(true, "la conservazione fallita si VEDE: l'avviso compare");
  const testoAvviso = await pg.textContent('[data-testid="genera-tenuta-errore"]');
  check(testoAvviso.includes("non sono riuscito a conservarla"), "l'avviso dice le parole oneste, non un codice");
  check(
    (await pg.locator('[data-testid="genera-result-item"]').count()) >= 1,
    "il capolinea: il fallimento NON perde l'immagine, che resta nei risultati",
  );

  // riuscita: una sola richiesta, l'avviso sparisce, l'immagine resta
  await pg.click('[data-testid="genera-tenuta-riprova"]');
  await pg.waitForTimeout(700);
  check(richiesteRiprova === 1, `la riprova manda UNA sola richiesta di conservazione (mandate: ${richiesteRiprova})`);
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { state: "detached", timeout: 10_000 });
  check(true, "riuscita: l'avviso SPARISCE");
  check(
    (await pg.locator('[data-testid="genera-result-item"]').count()) >= 1,
    "dopo la riuscita l'immagine è ancora lì: la riprova non tocca niente",
  );

  // controprova 401: la sessione muore durante la riprova
  richiesteRiprova = 0;
  esitoRiprova = "401";
  await pg.goto(`${BASE_URL}/dev/genera-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await pg.fill('[data-testid="genera-prompt"]', "un gatto");
  mode = "tenuta-errore";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { timeout: 20_000 });
  await pg.click('[data-testid="genera-tenuta-riprova"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-riprova-esito"]', { timeout: 10_000 });
  check(true, "401: la riprova fallita ha un ESITO detto, non un silenzio");
  const testo401 = await pg.textContent('[data-testid="genera-tenuta-riprova-esito"]');
  check(testo401.length > 10, "401: l'esito dice qualcosa di leggibile");
  check(
    (await pg.locator('[data-testid="genera-tenuta-errore"]').count()) === 1,
    "401: l'avviso RESTA — il fallimento non finge successo",
  );

  // controprova 422: il carico rifiutato (assente o troppo grande)
  richiesteRiprova = 0;
  esitoRiprova = "422";
  await pg.goto(`${BASE_URL}/dev/genera-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await pg.fill('[data-testid="genera-prompt"]', "un gatto");
  mode = "tenuta-errore";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { timeout: 20_000 });
  await pg.click('[data-testid="genera-tenuta-riprova"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-riprova-esito"]', { timeout: 10_000 });
  check((await pg.locator('[data-testid="genera-tenuta-errore"]').count()) === 1, "422: l'avviso resta, l'esito si dice");

  // controprova 500: il registro giù
  esitoRiprova = "500";
  await pg.goto(`${BASE_URL}/dev/genera-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await pg.fill('[data-testid="genera-prompt"]', "un gatto");
  mode = "tenuta-errore";
  await pg.click('[data-testid="genera-send"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { timeout: 20_000 });
  await pg.click('[data-testid="genera-tenuta-riprova"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-riprova-esito"]', { timeout: 10_000 });
  check((await pg.locator('[data-testid="genera-tenuta-errore"]').count()) === 1, "500: l'avviso resta, l'esito si dice");
  check(
    (await pg.locator('[data-testid="genera-result-item"]').count()) >= 1,
    "500: e l'immagine consegnata resta comunque nei risultati",
  );

  // ── CAPOLINEA (voce 131, 18/8): l'immagine non e' ostaggio della
  // conservazione fallita. Con l'avviso ancora acceso, Scarica e Apri
  // nell'editor restano vivi: il capolinea del risultato non passa dal
  // registro. Il «409» della lista originale qui non esiste — la chiave
  // deriva dai byte e il duplicato torna «conservata» — quindi si PROVA
  // l'idempotenza dove vive davvero: la riprova rispedisce ESATTAMENTE
  // gli stessi byte, e una riprova riuscita dopo una fallita non duplica.
  const scaricaVivo = await pg.locator('[data-testid="genera-result-item"] a[download]').first().isEnabled();
  check(scaricaVivo, "capolinea: Scarica resta vivo con la conservazione in errore");
  const apriVivo = await pg.locator('[data-testid="genera-apri-editor"]').first().isEnabled();
  check(apriVivo, "capolinea: Apri nell'editor resta vivo con la conservazione in errore");

  const corpiPrima = [...corpiRiprova];
  esitoRiprova = "ok";
  await pg.click('[data-testid="genera-tenuta-riprova"]');
  await pg.waitForSelector('[data-testid="genera-tenuta-errore"]', { state: "detached", timeout: 10_000 });
  check(true, "idempotenza: la riprova dopo il fallimento riesce e l'avviso sparisce");
  const corpiDopo = corpiRiprova.slice(corpiPrima.length);
  check(
    corpiDopo.length === 1 && corpiDopo[0] === corpiPrima[corpiPrima.length - 1],
    "idempotenza: la riprova rispedisce ESATTAMENTE lo stesso corpo — stessa immagine, stessa chiave, niente di rigenerato",
  );
} catch (error) {
  check(false, `eccezione (voce 131, residuo): ${error?.message || error}`);
}

// ── CHE COSA SI LEGGE MENTRE SI ASPETTA (23/8/2026, le due fasi) ────────────
//
// ⚠️ È LA PARTE VISIBILE DELLA CURA, e fin qui non la provava niente. Sotto il
// pulsante c'era scritto «Di solito servono 10–30 secondi»: un numero a mano,
// che il 22 agosto era falso dieci volte su dieci mentre le generazioni
// morivano a 62,8 · 63,1 · 63,3 · 64,2 · 69,5 secondi. Adesso la frase la
// scrive `lib/frasi-generazione.ts` e il numero che contiene — per quanto
// restiamo in ascolto — arriva dal servitore.
//
// Il ritiro qui è LENTO apposta: senza un ritardo la fase d'attesa esiste per
// pochi millisecondi e nessuno può guardarla.
try {
  const attesa = await context.newPage();
  await attesa.route("**/api/ai/generate-image/avvia", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lavoro: "biglietto-attesa", attesaMassimaMs: 49_000 }),
    }),
  );
  await attesa.route("**/api/ai/generate-image/ritira", async (route) => {
    await new Promise((r) => setTimeout(r, 2_500));
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      // Quadrata: questa pagina parte dal preset di fabbrica, e il guardiano
      // del cliente rifiuterebbe — giustamente — un'immagine di un'altra forma.
      body: JSON.stringify({ data: IMG_QUADRATA, width: 1024, height: 1024 }),
    });
  });
  await attesa.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await attesa.waitForSelector('[data-testid="genera-form"]', { timeout: 20_000 });
  await attesa.fill('[data-testid="genera-prompt"]', "un molo di legno al tramonto");
  await attesa.click('[data-testid="genera-send"]');

  // ⚠️ SI ASPETTA LA FASE, NON L'ELEMENTO (riparato il 23/8, alla fusione).
  // `genera-attesa` esiste GIA' nella fase 1 — quella che dice «sto mettendo la
  // richiesta in coda» — quindi aspettare il selettore e leggere subito il testo
  // e' una corsa: si vince a macchina scarica e si perde a macchina carica. E'
  // esattamente quello che e' successo dentro `npm run staging`, con tredici
  // suite in parallelo: 70/72, e le due rosse erano queste, che leggevano la
  // frase dell'accodamento e la trovavano — giustamente — senza «non lo
  // sappiamo» e senza il numero. Da sola la prova dava 72/72 tre volte su tre.
  // Il filtro `[data-fase="in-attesa"]` toglie la corsa senza toccare le
  // asserzioni: se il prodotto non arrivasse mai alla fase 2, questo va in
  // timeout ed e' rosso, che e' il comportamento che si vuole.
  await attesa.waitForSelector('[data-testid="genera-attesa"][data-fase="in-attesa"]', {
    timeout: 10_000,
  });
  const testoAttesa = (await attesa.textContent('[data-testid="genera-attesa"]')) || "";
  check(
    testoAttesa.includes("non lo sappiamo"),
    `l'attesa AMMETTE di non sapere quanto durerà (letto: ${testoAttesa.slice(0, 60)}…)`,
  );
  check(
    testoAttesa.includes("49 secondi"),
    "e dice per quanto restiamo in ascolto, col numero che manda il servitore",
  );
  check(
    !/10\s*[–-]\s*30/.test(testoAttesa),
    "⛔ la promessa vecchia «10–30 secondi» non c'è più",
  );
  check(
    !/ci siamo quasi|quasi pront/i.test(testoAttesa),
    "⛔ e non promette un avanzamento che nessuno ci dice",
  );

  // E finisce davvero: la fase d'attesa non è un vicolo cieco.
  await attesa.waitForSelector('[data-testid="genera-result-item"]', { timeout: 20_000 });
  check(true, "dopo l'attesa l'immagine arriva, e la scritta sparisce");
  check(
    (await attesa.locator('[data-testid="genera-attesa"]').count()) === 0,
    "la frase d'attesa se ne va quando non si aspetta più",
  );
} catch (error) {
  check(false, `eccezione (attesa in due fasi): ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
