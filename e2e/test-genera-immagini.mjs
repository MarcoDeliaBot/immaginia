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
await legacy.route("**/api/ai/generate-image", (route) =>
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

// ── 4) IL SALVATAGGIO NON RIUSCITO, E LA RIPROVA (voce 131, 13/8) ───────────
//
// ⚠️ CHE COSA PROVA QUESTO BLOCCO E CHE COSA NO.
// Il salvataggio vero vuole un abbonamento, uno spazio S3 e un database: qui il
// server è finto, e l'idempotenza della scrittura la garantisce la chiave (la
// provano le unitarie). Qui si prova la parte che vive nel browser, ed è quella
// che la voce chiede per nome:
//   · la generazione riuscita si vede **comunque**, anche se conservarla non è
//     riuscito — l'immagine non si perde;
//   · l'avviso c'è, e non è quello rosso degli errori di generazione;
//   · premere «Riprova» manda **una** richiesta al salvataggio e **zero** alla
//     generazione, con la stessa chiave e la stessa immagine;
//   · il doppio clic non ne manda due;
//   · «non previsto» e «non autorizzato» non producono nessun falso allarme.
const rip = await context.newPage();
// ⚠️ Un gettone OPACO: dal 15/8 il browser non vede piu' una chiave, vede una
// ricevuta firmata dal server. Qui e' una costante finta — che cosa contenga e
// come si verifichi lo provano `tests/ricevuta-conservazione.test.ts` e
// `tests/riprova-tenuta-rotta.test.ts`, dove la rotta gira davvero.
const RICEVUTA_TENUTA = "cGF5bG9hZC1maW50bw.ZmlybWEtZmludGE";
let generazioni = 0;
let riprove = 0;
let corpiRiprova = [];
let letturaElenco = 0;
let conservazione = {
  stato: "fallita",
  motivo: "spazio-non-risponde",
  ricevuta: RICEVUTA_TENUTA,
};
let modoRiprova = "ok";

await rip.route("**/api/ai/generate-image", (route) => {
  generazioni += 1;
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: IMG_LARGA,
      width: LARGA_VERA.width,
      height: LARGA_VERA.height,
      rapporto: 1.7907,
      // ⚠️ NIENTE `tenuta`: è proprio il caso della voce — l'immagine è stata
      // consegnata e la copia conservata non c'è.
      // ⚠️ Il server REALE firma una ricevuta DISTINTA per ogni tenuta (una
      // chiave UUID per scatto). Qui la si rende unica per generazione, cosi'
      // la fix C (matching per ricevuta) è esercitata davvero e la riprova su
      // una card non può corrispondere alle altre.
      ...(conservazione
        ? {
            conservazione: conservazione.ricevuta
              ? { ...conservazione, ricevuta: `${conservazione.ricevuta}-${generazioni}` }
              : conservazione,
          }
        : {}),
    }),
  });
});
await rip.route("**/api/ai/immagini", (route) => {
  letturaElenco += 1;
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ immagini: [] }),
  });
});
// Registrata per ultima: se due regole combaciassero, Playwright prova prima
// l'ultima aggiunta.
await rip.route("**/api/ai/immagini/riprova", async (route) => {
  riprove += 1;
  corpiRiprova.push(JSON.parse(route.request().postData() || "{}"));
  // ⚠️ SNAPSHOT del modo ALL'INGRESSO, prima di ogni `await`: una richiesta gia'
  // entrata deve rispondere secondo il modo di QUANDO e' entrata. Senza, la
  // richiesta «lento» della prova (d) leggeva `modoRiprova` DOPO l'attesa, cioe'
  // dopo che (e) l'aveva cambiato a "503": la (e) alterava retroattivamente una
  // richiesta ancora in volo della (d).
  const modo = modoRiprova;
  if (modo === "lento") await new Promise((r) => setTimeout(r, 1500));
  if (modo === "503") {
    return route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "conservazione-fallita", motivo: "spazio-pieno" }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, tenuta: "/api/files/generate/u1/x.png" }),
  });
});

try {
  await rip.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await rip.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await rip.fill(
    '[data-testid="genera-prompt"]',
    "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  );
  // ⚠️ SERVE, e la prima stesura non ce l'aveva: il finto server manda un'immagine
  // 16:9, la proporzione predefinita è il quadrato, e la pagina rifiuta —
  // giustamente — un'immagine che non ha le proporzioni chieste. Senza questo
  // clic il blocco cadeva sul primo `waitForSelector` per un difetto della
  // prova, non del codice.
  await rip.click('[data-testid="genera-ratio-orizzontale"]');
  await rip.click('[data-testid="genera-send"]');

  // (a) L'IMMAGINE C'È LO STESSO. È il requisito principale della voce: «la
  // generazione riuscita va sempre consegnata anche se la conservazione
  // fallisce».
  await rip.waitForSelector('[data-testid="genera-result-item"]', { timeout: 20_000 });
  check(
    (await rip.locator('[data-testid="genera-result-item"] img').count()) === 1,
    "conservazione fallita: l'immagine generata resta in pagina, non si perde",
  );
  check(
    (await rip.locator('[data-testid="genera-result-item"] a[download]').count()) === 1,
    "e si può ancora scaricare",
  );

  // (b) L'AVVISO C'È, e non è il riquadro rosso degli errori di generazione:
  // la generazione **è riuscita**, e un rosso manderebbe a rigenerare — cioè a
  // pagare una seconda operazione per un problema nostro.
  await rip.waitForSelector('[data-testid="genera-tenuta-avviso"]', { timeout: 10_000 });
  check(
    (await rip.locator('[data-testid="genera-error"]').count()) === 0,
    "l'avviso del salvataggio non è l'errore rosso della generazione",
  );
  const avviso = await rip.textContent('[data-testid="genera-tenuta-avviso"]');
  check(
    avviso.includes("non consuma una seconda operazione"),
    "l'avviso dice che riprovare non costa una seconda operazione",
  );
  check(
    !avviso.includes("spazio-non-risponde"),
    `alla persona arriva la frase, non la parola in codice (${avviso.slice(0, 50)}…)`,
  );

  // (c) LA RIPROVA: una richiesta al salvataggio, ZERO alla generazione.
  const generazioniPrima = generazioni;
  await rip.click('[data-testid="genera-tenuta-riprova"]');
  await rip.waitForSelector('[data-testid="genera-tenuta-ok"]', { timeout: 20_000 });
  check(riprove === 1, `la riprova manda UNA richiesta al salvataggio (${riprove})`);
  check(
    generazioni === generazioniPrima,
    `e ZERO alla generazione: nessuna seconda immagine, nessun secondo addebito (${generazioni} contro ${generazioniPrima})`,
  );
  // ⚠️ La ricevuta è quella firmata per QUESTA tenuta (unica per generazione),
  // non una costante condivisa fra le card.
  check(
    typeof corpiRiprova[0]?.ricevuta === "string" &&
      corpiRiprova[0].ricevuta.startsWith(RICEVUTA_TENUTA) &&
      corpiRiprova[0].ricevuta !== RICEVUTA_TENUTA,
    `riprova la STESSA conservazione, con la ricevuta firmata di quella tenuta (${corpiRiprova[0]?.ricevuta})`,
  );
  // ⚠️ E NON manda piu' una chiave: se continuasse a mandarla, il server
  // potrebbe tornare ad accettarla senza che nessuno se ne accorga.
  check(
    corpiRiprova[0]?.chiave === undefined,
    `nel corpo non c'e' nessuna chiave in chiaro (${JSON.stringify(Object.keys(corpiRiprova[0] || {}))})`,
  );
  check(
    corpiRiprova[0]?.data === IMG_LARGA,
    "e rimanda la STESSA immagine, non una nuova",
  );
  check(
    (await rip.locator('[data-testid="genera-tenuta-avviso"]').count()) === 0,
    "riuscita la riprova, l'avviso sparisce",
  );
  check(
    (await rip.locator('[data-testid="genera-result-item"] img').count()) === 1,
    "e l'immagine è sempre lì",
  );
  // L'elenco delle conservate si rilegge dal server: è lui a sapere che cosa ha.
  check(letturaElenco >= 2, `dopo il successo si rilegge l'elenco dal server (${letturaElenco})`);

  // (d) DOPPIO CLIC: una sola richiesta. La seconda pressione arriva mentre la
  // prima è in volo, ed è il caso che produce due scritture se nessuno lo ferma.
  //
  // ⚠️ Il finto server risponde LENTO apposta: con una risposta immediata i due
  // clic non si sovrapporrebbero mai e la prova sarebbe verde anche senza
  // nessuna guardia — cioè passerebbe per il motivo sbagliato.
  modoRiprova = "lento";
  riprove = 0;
  corpiRiprova = [];
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForSelector('[data-testid="genera-tenuta-avviso"]', { timeout: 20_000 });
  const bottone = rip.locator('[data-testid="genera-tenuta-riprova"]').first();
  // ⚠️ `dblclick` E NON DUE `click`, NÉ UN CLIC FORZATO (15/8).
  // Qui c'era `click({ force: true }).catch(() => {})`: due difetti in una
  // riga. Il primo — un clic forzato su un pulsante `disabled` non fa partire
  // nessun gestore in React, quindi la prova era verde per il motivo
  // sbagliato: non perché una guardia avesse fermato la seconda pressione, ma
  // perché la seconda pressione non c'era mai stata. Il secondo — quel
  // `.catch(() => {})` avrebbe ingoiato qualunque altro guasto della prova.
  //
  // `dblclick` manda due pressioni VERE, di seguito, dopo un solo controllo di
  // agibilità: è il gesto che una persona fa davvero quando non è sicura che
  // il primo clic sia arrivato.
  //
  // ⚠️ E QUELLO CHE QUESTA PROVA **NON** DICE, detto invece che lasciato
  // intendere: non distingue quale delle due cinture ha retto. Se React ha già
  // ridisegnato, ferma `disabled`; se non ha fatto in tempo, ferma il cancello
  // di `creaScattoRiprove`. Quello che si misura è la proprietà che conta per chi usa il
  // prodotto — due pressioni, una sola scrittura — non quale riga l'ha
  // ottenuta.
  await bottone.dblclick();
  await rip.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-tenuta-ok"]').length === 2,
    { timeout: 25_000 },
  );
  check(riprove === 1, `due clic ravvicinati mandano UNA sola richiesta (${riprove})`);

  // (e) LA RIPROVA CHE NON RIESCE: il pulsante torna, e la seconda riprova usa
  // la STESSA chiave — cioè ripete lo stesso salvataggio, non ne apre un altro.
  //
  // ⚠️ Le attese guardano il CONTATORE DELLE RICHIESTE, non lo stato del
  // pulsante: `disabled === false` è vero anche nell'istante prima che React
  // disegni il «sto salvando», quindi un'attesa su quello tornerebbe subito e
  // le asserzioni guarderebbero la pagina di prima.
  const attendi = async (condizione, quanto = 20_000) => {
    const inizio = Date.now();
    while (Date.now() - inizio < quanto) {
      if (condizione()) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  };

  modoRiprova = "503";
  riprove = 0;
  corpiRiprova = [];
  const generazioniPrimaDelleRiprove = generazioni;
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForSelector('[data-testid="genera-tenuta-avviso"]', { timeout: 20_000 });
  await rip.locator('[data-testid="genera-tenuta-riprova"]').first().click();
  check(await attendi(() => riprove === 1), "la riprova parte");
  await rip
    .locator('[data-testid="genera-tenuta-riprova"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 });
  await rip.waitForFunction(
    () =>
      document.querySelector('[data-testid="genera-tenuta-riprova"]')?.disabled === false,
    { timeout: 20_000 },
  );
  check(
    (await rip.locator('[data-testid="genera-tenuta-avviso"]').count()) >= 1,
    "una riprova fallita non toglie l'offerta di riprovare",
  );
  check(
    (await rip.locator('[data-testid="genera-result-item"] img').count()) === 3,
    "e nemmeno l'immagine: due riprove andate male non la portano via",
  );

  await rip.locator('[data-testid="genera-tenuta-riprova"]').first().click();
  check(await attendi(() => riprove === 2), `si può riprovare ancora (${riprove} tentativi)`);
  check(
    corpiRiprova.length === 2 && corpiRiprova[0].ricevuta === corpiRiprova[1].ricevuta,
    "e la seconda riprova ripete la STESSA conservazione, non ne apre un'altra",
  );
  check(
    corpiRiprova[0]?.data === corpiRiprova[1]?.data,
    "con la stessa identica immagine",
  );
  check(
    generazioni === generazioniPrimaDelleRiprove + 1,
    `due riprove, nessuna generazione in più oltre al clic su «Genera» (${generazioni} contro ${generazioniPrimaDelleRiprove + 1})`,
  );
  // ⚠️ ISOLAMENTO FRA CARD (Correzione C): le riprove qui sopra agiscono sulla
  // card più recente, con la SUA ricevuta. Con ricevute distinte per tenuta, le
  // due immagini già salvate nelle prove (c) e (d) NON devono essere toccate:
  // restano «salvate», non tornano indietro né si riaprono.
  check(
    (await rip.locator('[data-testid="genera-tenuta-ok"]').count()) === 2,
    `le riprove su una card non toccano le altre: le due già salvate restano tali (${await rip
      .locator('[data-testid="genera-tenuta-ok"]')
      .count()})`,
  );

  // (f) «NON PREVISTO»: nessun falso errore. Chi usa il piano gratuito non ha
  // mai comprato la conservazione — un cartello lì racconterebbe un guasto che
  // non c'è, e manderebbe a rigenerare.
  conservazione = { stato: "non-prevista" };
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-result-item"]').length === 4,
    { timeout: 20_000 },
  );
  // ⚠️ Si guarda la figura NUOVA, non tutta la pagina: le immagini di prima
  // tengono giustamente il loro avviso — quella della prova (e) è rimasta senza
  // salvataggio apposta. Un conteggio su tutta la pagina era rosso per un
  // difetto della prova, non del codice.
  const avvisoSullUltima = () =>
    rip
      .locator('[data-testid="genera-result-item"]')
      .first()
      .locator('[data-testid="genera-tenuta-avviso"]')
      .count();
  check(
    (await avvisoSullUltima()) === 0,
    "«non previsto»: nessun avviso di salvataggio non riuscito",
  );
  check(
    (await rip.locator('[data-testid="genera-error"]').count()) === 0,
    "e nessun errore rosso: non è un guasto, è un piano diverso",
  );

  // (g) «NON AUTORIZZATO»: stessa regola.
  conservazione = { stato: "non-autorizzata" };
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-result-item"]').length === 5,
    { timeout: 20_000 },
  );
  check(
    (await avvisoSullUltima()) === 0,
    "«non autorizzato»: nessun avviso e nessuna riprova offerta",
  );

  // (g-bis) ⚠️ FALLITA **SENZA RICEVUTA**: il controllo negativo della
  // contraffazione, visto dal lato che il browser puo' vedere.
  // Succede quando il server non ha potuto firmare (nessun `AUTH_SECRET`).
  // Deve restare vero, insieme, che:
  //   · l'immagine c'e' e si scarica — una generazione pagata non si ritira;
  //   · si dice che non e' stata messa via;
  //   · NON si offre nessuna riprova, perche' una riprova senza ricevuta
  //     sarebbe una richiesta che il server rifiuterebbe comunque, e un
  //     pulsante che non puo' funzionare e' peggio di nessun pulsante.
  const riprovePrimaDelSenzaRicevuta = riprove;
  conservazione = { stato: "fallita", motivo: "imprevisto" };
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-result-item"]').length === 6,
    { timeout: 20_000 },
  );
  const ultima = () => rip.locator('[data-testid="genera-result-item"]').first();
  check(
    (await ultima().locator("img").count()) === 1,
    "fallita senza ricevuta: l'immagine resta in pagina",
  );
  check(
    (await ultima().locator("a[download]").count()) === 1,
    "e si puo' ancora scaricare",
  );
  // ⚠️ Correzione B: un fallimento SENZA ricevuta non e piu' muto — l'avviso
  // «generata ma non salvata» compare comunque, ed e' annunciato.
  check(
    (await ultima().locator('[data-testid="genera-tenuta-avviso"]').count()) === 1,
    "fallita senza ricevuta: lo dice comunque, «generata ma non salvata»",
  );
  check(
    (await ultima().locator('[data-testid="genera-tenuta-avviso"][role="alert"]').count()) === 1,
    "e l'avviso e' annunciato (role=alert)",
  );
  check(
    (await ultima().locator('[data-testid="genera-tenuta-riprova"]').count()) === 0,
    "ma NESSUN pulsante di riprova: senza ricevuta non c'e' niente da mandare",
  );
  check(
    riprove === riprovePrimaDelSenzaRicevuta,
    `e nessuna richiesta parte da sola (${riprove} contro ${riprovePrimaDelSenzaRicevuta})`,
  );

  // (h) NESSUN CAMPO: un server più vecchio, che non manda `conservazione`.
  // Deve comportarsi come «non c'è niente da dire», non come un guasto.
  conservazione = null;
  await rip.click('[data-testid="genera-send"]');
  await rip.waitForFunction(
    () => document.querySelectorAll('[data-testid="genera-result-item"]').length === 7,
    { timeout: 20_000 },
  );
  check(
    (await avvisoSullUltima()) === 0,
    "una risposta senza il campo nuovo non inventa nessun avviso",
  );
} catch (error) {
  check(false, `eccezione (riprova del salvataggio): ${error?.message || error}`);
}

// ── 5) LO STESSO AVVISO, SU UN TELEFONO (voce 131, 17/8) ────────────────────
//
// ⚠️ PERCHE' UNA SEZIONE A PARTE E NON UN CONTROLLO IN PIU' SOPRA.
// Tutto quello che sta qui sopra gira su 1400×1000, cioe' su uno schermo dove
// non manca mai il posto. Ma «UX prima di tutto» e «testi GRANDI e leggibili»
// non si verificano su un monitor: si verificano dove lo spazio finisce. Un
// avviso che su desktop sta comodo dentro la figura, su 390 px puo' uscire dal
// riquadro, finire sotto la piega o avere un pulsante che il pollice non
// prende — e nessuna delle prove qui sopra se ne accorgerebbe.
//
// Le due cose che si misurano davvero, invece di guardarle:
//   · il TESTO: la dimensione vera, letta con `getComputedStyle`, non la
//     classe Tailwind che si spera valga quello. Una classe si puo' cambiare;
//     il numero che esce dal browser e' quello che legge la persona.
//   · il POSTO: il riquadro dell'avviso e il pulsante devono stare DENTRO la
//     larghezza del telefono. Un elemento largo 420 px su uno schermo da 390
//     non e' «un po' stretto»: e' testo tagliato via.
//
// ⚠️ E la riprova si prova COL TOCCO (`tap`), non con un clic sintetico: e' il
// gesto vero di chi tiene il telefono in mano, ed e' l'unico che dimostra che
// il pulsante e' raggiungibile e non coperto da qualcos'altro.
const TELEFONO = { width: 390, height: 844 };
const cel = await browser.newContext({
  viewport: TELEFONO,
  // Un telefono vero: densita', tocco, e la stringa che fa scattare i layout
  // condizionali. Senza, si starebbe provando «una finestra stretta», che e'
  // una cosa diversa.
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});
await cel.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const tel = await cel.newPage();

let generazioniTel = 0;
let riproveTel = 0;
const RICEVUTA_TEL = "cmljZXZ1dGEtdGVsZWZvbm8.ZmlybWEtdGVsZWZvbm8";

await tel.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);
await tel.route("**/api/ai/generate-image", (route) => {
  generazioniTel += 1;
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: IMG_LARGA,
      width: LARGA_VERA.width,
      height: LARGA_VERA.height,
      rapporto: 1.7907,
      // Niente `tenuta`: la conservazione non e' riuscita, ed e' il caso della voce.
      conservazione: {
        stato: "fallita",
        motivo: "spazio-non-risponde",
        ricevuta: RICEVUTA_TEL,
      },
    }),
  });
});
await tel.route("**/api/ai/immagini", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ immagini: [] }),
  }),
);
await tel.route("**/api/ai/immagini/riprova", (route) => {
  riproveTel += 1;
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, tenuta: "/api/files/generate/u1/tel.png" }),
  });
});

try {
  await tel.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await tel.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await tel.fill(
    '[data-testid="genera-prompt"]',
    "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  );
  // Come nella sezione (4): il finto server manda un 16:9, e senza scegliere
  // l'orizzontale la pagina rifiuterebbe l'immagine per proporzioni sbagliate.
  await tel.click('[data-testid="genera-ratio-orizzontale"]');
  await tel.click('[data-testid="genera-send"]');

  await tel.waitForSelector('[data-testid="genera-result-item"]', { timeout: 20_000 });
  check(
    (await tel.locator('[data-testid="genera-result-item"] img').count()) === 1,
    "telefono · l'immagine generata c'e' anche qui, la conservazione fallita non la porta via",
  );

  // (a) L'AVVISO SI VEDE. `toBeVisible` non basta: un elemento puo' essere
  // «visibile» per il DOM e stare fuori dallo schermo.
  await tel.waitForSelector('[data-testid="genera-tenuta-avviso"]', { timeout: 20_000 });
  const avvisoTel = tel.locator('[data-testid="genera-tenuta-avviso"]').first();
  check(await avvisoTel.isVisible(), "telefono · l'avviso del salvataggio si vede");

  const boxAvviso = await avvisoTel.boundingBox();
  check(
    boxAvviso !== null &&
      boxAvviso.x >= 0 &&
      boxAvviso.x + boxAvviso.width <= TELEFONO.width + 1,
    `telefono · l'avviso sta DENTRO lo schermo, non tagliato (x=${Math.round(
      boxAvviso?.x ?? -1,
    )}, largo=${Math.round(boxAvviso?.width ?? -1)} su ${TELEFONO.width})`,
  );

  // (b) IL TESTO E' GRANDE DAVVERO. Si legge il numero dal browser, non la
  // classe: la regola di progetto dice titoli >= 14px e righe >= 13px, e
  // «micro-testo mai». Con un controllo positivo qui sotto.
  const misuraTesto = await avvisoTel.evaluate((nodo) => {
    const dim = (sel) => {
      const el = nodo.querySelector(sel);
      return el ? parseFloat(getComputedStyle(el).fontSize) : null;
    };
    return { titolo: dim("p"), tutti: [...nodo.querySelectorAll("p")].map((p) => parseFloat(getComputedStyle(p).fontSize)) };
  });
  check(
    misuraTesto.titolo !== null && misuraTesto.titolo >= 14,
    `telefono · il titolo dell'avviso e' >= 14px (${misuraTesto.titolo}px)`,
  );
  check(
    misuraTesto.tutti.length > 0 && misuraTesto.tutti.every((v) => v >= 13),
    `telefono · nessuna riga dell'avviso e' micro-testo (${misuraTesto.tutti.join(", ")}px)`,
  );
  // ⚠️ CONTROLLO POSITIVO della sonda: se `getComputedStyle` qui restituisse
  // numeri inventati, i due controlli sopra passerebbero per il motivo
  // sbagliato. Un elemento con una misura NOTA deve leggersi esattamente cosi'.
  const sondaOk = await tel.evaluate(() => {
    const p = document.createElement("p");
    p.style.fontSize = "9px";
    document.body.appendChild(p);
    const letto = parseFloat(getComputedStyle(p).fontSize);
    p.remove();
    return letto;
  });
  check(
    sondaOk === 9,
    `telefono · controllo positivo della sonda sul testo (9px letti come ${sondaOk})`,
  );

  // (c) IL PULSANTE SI PRENDE COL POLLICE: dentro lo schermo, e con un'area di
  // tocco che non sia una capocchia di spillo.
  const bottoneTel = tel.locator('[data-testid="genera-tenuta-riprova"]').first();
  check(await bottoneTel.isVisible(), "telefono · il pulsante «Riprova il salvataggio» si vede");
  const boxBottone = await bottoneTel.boundingBox();
  check(
    boxBottone !== null &&
      boxBottone.x >= 0 &&
      boxBottone.x + boxBottone.width <= TELEFONO.width + 1,
    `telefono · il pulsante sta dentro lo schermo (x=${Math.round(
      boxBottone?.x ?? -1,
    )}, largo=${Math.round(boxBottone?.width ?? -1)})`,
  );
  check(
    boxBottone !== null && boxBottone.height >= 32,
    `telefono · il pulsante e' abbastanza alto da prendersi col dito (${Math.round(
      boxBottone?.height ?? -1,
    )}px)`,
  );

  // (d) E FUNZIONA COL TOCCO, senza far partire una seconda generazione: e' il
  // cuore della voce, verificato sulla superficie dove la gente lo fara' davvero.
  const generazioniPrimaTel = generazioniTel;
  await bottoneTel.tap();
  await tel.waitForSelector('[data-testid="genera-tenuta-ok"]', { timeout: 20_000 });
  check(riproveTel === 1, `telefono · il tocco manda UNA riprova (${riproveTel})`);
  check(
    generazioniTel === generazioniPrimaTel,
    `telefono · e ZERO generazioni in piu': nessun secondo addebito (${generazioniTel} contro ${generazioniPrimaTel})`,
  );
  check(
    (await tel.locator('[data-testid="genera-tenuta-avviso"]').count()) === 0,
    "telefono · riuscita la riprova, l'avviso sparisce",
  );
  const boxOk = await tel.locator('[data-testid="genera-tenuta-ok"]').first().boundingBox();
  check(
    boxOk !== null && boxOk.x >= 0 && boxOk.x + boxOk.width <= TELEFONO.width + 1,
    `telefono · anche la conferma sta dentro lo schermo (largo=${Math.round(
      boxOk?.width ?? -1,
    )})`,
  );
} catch (error) {
  check(false, `eccezione (telefono): ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
