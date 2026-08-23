import { chromium } from "playwright";
import sharp from "sharp";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// CLIC E ZOOM SULL'IMMAGINE GENERATA (voce 111, 13/8 — chiesta da Marco l'11/8)
//
// Su /genera-immagini i risultati erano immagini passive: il clic non apriva
// niente. Adesso aprono il visore comune dell'editor (`AnteprimaGrande`), che
// per uscire dall'editor ha dovuto pagare tre debiti — lo sfondo restava
// interagibile, il fuoco non tornava indietro, la pagina scorreva sotto il
// gesto — più il pizzico a due dita che non c'era.
//
// ── PERCHÉ QUESTA SUITE È FATTA DI CONTROLLI POSITIVI ──
// Quasi ogni prova qui dentro verifica un'ASSENZA: «lo sfondo non si può
// cliccare», «la pagina non scorre», «il fuoco non esce». Un'asserzione
// sull'assenza è verde anche quando la sonda è rotta e non misura niente — è
// il difetto in cui sono già cascato altrove. Quindi, dove serve, PRIMA si
// verifica che la stessa misura dia il risultato opposto a visore chiuso: se
// il controllo positivo non passa, la prova che segue non vale nulla.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

// ⚠️ NON QUADRATA, ed è metà del valore di questa suite. Con un'immagine
// quadrata «larghezza = altezza» è vero per costruzione: uno scambio fra i due
// lati, o un `aspect-square` di troppo, passerebbe inosservato. 1232 × 688 è la
// stessa misura vera usata dalla suite della voce 106 — un 16:9 arrotondato dal
// fornitore, non il preset.
const LARGA = 1232;
const ALTA = 688;
const immagineVera = async (width, height) => {
  const dati = await sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${dati.toString("base64")}`;
};
const IMG = await immagineVera(LARGA, ALTA);
// La conservata ha un'ALTRA forma ancora (verticale): apre lo stesso visore, e
// due forme diverse impediscono a una misura sbagliata di combaciare per caso.
const TENUTA_LARGA = 640;
const TENUTA_ALTA = 960;
const IMG_TENUTA = await immagineVera(TENUTA_LARGA, TENUTA_ALTA);

check(LARGA !== ALTA, `l'immagine di prova non è quadrata (${LARGA} × ${ALTA})`);

const browser = await chromium.launch(launchOptions);

/** Le rotte finte: la generazione vera è un servizio esterno. */
const montaRotte = async (pagina) => {
  // Le due fasi (23/8): la pagina accoda e poi ritira. Intercettare la rotta
  // unica di prima non fallirebbe — non farebbe niente, che è peggio.
  await pagina.route("**/api/ai/generate-image/avvia", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lavoro: "biglietto-finto-zoom", attesaMassimaMs: 49_000 }),
    }),
  );
  await pagina.route("**/api/ai/generate-image/ritira", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: IMG, width: LARGA, height: ALTA }),
    }),
  );
  await pagina.route("**/api/ai/immagini", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        immagini: [
          {
            chiave: "prova/uno.png",
            url: IMG_TENUTA,
            prompt: "una conservata",
            width: TENUTA_LARGA,
            height: TENUTA_ALTA,
            createdAt: new Date(0).toISOString(),
          },
        ],
      }),
    }),
  );
};

/**
 * Genera un'immagine e aspetta che il riquadro del risultato ci sia.
 *
 * ⚠️ LA PROPORZIONE SI SCEGLIE, e non è un dettaglio del test: la pagina parte
 * sul preset **Quadrato** (1024 × 1024), e la guardia della voce 106 rifiuta —
 * giustamente — un'immagine che non ha la forma chiesta. Con l'immagine di
 * prova 1232 × 688 senza questo clic non arriva nessun risultato, arriva il
 * cartello «non ha le proporzioni che hai chiesto»: la pagina si sta
 * comportando bene, è la prova che chiedeva la cosa sbagliata.
 */
const generaUna = async (pagina) => {
  await pagina.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
  await pagina.fill('[data-testid="genera-prompt"]', "un faro sulla scogliera");
  await pagina.click('[data-testid="genera-ratio-orizzontale"]');
  await pagina.click('[data-testid="genera-send"]');
  await pagina.waitForSelector('[data-testid="genera-result-item"]', {
    timeout: 20_000,
  });
};

/** La larghezza in pixel dell'immagine dentro il visore. */
const larghezzaNelVisore = (pagina) =>
  pagina.evaluate(
    () =>
      document
        .querySelector('[data-testid="anteprima-grande-foto"]')
        ?.getBoundingClientRect().width ?? 0,
  );

const altezzaNelVisore = (pagina) =>
  pagina.evaluate(
    () =>
      document
        .querySelector('[data-testid="anteprima-grande-foto"]')
        ?.getBoundingClientRect().height ?? 0,
  );

const percentuale = (pagina) =>
  pagina.evaluate(
    () =>
      document.querySelector('[data-testid="anteprima-percentuale"]')
        ?.textContent ?? "",
  );

/** `true` se il pulsante «Scarica» riesce davvero a prendere il fuoco. */
const scaricaPrendeIlFuoco = (pagina) =>
  pagina.evaluate(() => {
    const a = document.querySelector('[data-testid="genera-result-item"] a[download]');
    if (!a) return null;
    a.focus();
    return document.activeElement === a;
  });

// ═════════════════════════════════════════════════════════════════════════════
// 1) COMPUTER — apertura, tastiera, sfondo spento, scorrimento, chiusure
// ═════════════════════════════════════════════════════════════════════════════
const contesto = await browser.newContext({
  viewport: { width: 1400, height: 1000 },
});
await contesto.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await contesto.newPage();

// Se qualcosa avviasse un download o creasse un progetto, questi lo dicono: è
// il confine scritto nella voce — guardare un'immagine non deve fare altro.
let scaricati = 0;
pg.on("download", () => {
  scaricati += 1;
});
let progettiCreati = 0;
await pg.route("**/api/projects", (route) => {
  if (route.request().method() === "POST") progettiCreati += 1;
  return route.fallback();
});

try {
  await montaRotte(pg);
  await pg.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="genera-immagini"]', { timeout: 30_000 });
  await generaUna(pg);

  // ── Il grilletto esiste, ed è un COMANDO per chi non vede ────────────────
  const grilletto = pg.locator('[data-testid="genera-ingrandisci"]').first();
  check(
    (await grilletto.count()) === 1,
    "il risultato ha un riquadro che si apre",
  );
  const ruolo = await grilletto.evaluate((n) => ({
    tag: n.tagName,
    etichetta: n.getAttribute("aria-label") || "",
    // ⚠️ Un comando dentro un comando è HTML non valido, e farebbe partire
    // «Scarica» a ogni tentativo di ingrandire.
    comandiDentro: n.querySelectorAll("button, a[href], a[download]").length,
    // La lente si vede — su un telefono non c'è il passaggio del cursore a
    // suggerire che qui si può fare qualcosa — ma non è un secondo comando.
    lente: n.querySelectorAll("svg").length > 0,
  }));
  check(ruolo.tag === "BUTTON", `il riquadro è un pulsante vero (${ruolo.tag})`);
  check(
    /ingrandisci/i.test(ruolo.etichetta),
    `e si annuncia per quello che fa («${ruolo.etichetta}»)`,
  );
  check(ruolo.lente, "la lente è visibile dentro il riquadro");
  check(
    ruolo.comandiDentro === 0,
    `il riquadro NON contiene «Scarica» né «Apri nell'editor» (${ruolo.comandiDentro} comandi dentro)`,
  );

  // ── CONTROLLO POSITIVO: a visore chiuso lo sfondo è vivo ─────────────────
  // Senza questa riga, la prova «lo sfondo è spento» sarebbe verde anche se
  // `focus()` non funzionasse per un motivo qualunque.
  check(
    (await scaricaPrendeIlFuoco(pg)) === true,
    "CONTROLLO: a visore chiuso «Scarica» prende il fuoco",
  );

  // La pagina è lunga: la si porta a metà, così «non scorre» ha un senso.
  await pg.evaluate(() => window.scrollTo(0, 300));
  const scrollPrima = await pg.evaluate(() => window.scrollY);
  const overflowPrima = await pg.evaluate(() => document.body.style.overflow);

  // ── SI APRE COL CLIC ─────────────────────────────────────────────────────
  await grilletto.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  check(true, "il clic sull'immagine apre il visore");

  // ── LE MISURE VERE, E LE PROPORZIONI NATIVE ──────────────────────────────
  check(
    (await pg.locator('[data-testid="anteprima-misure-vere"]').innerText()) ===
      `${LARGA} × ${ALTA} px`,
    `il visore dichiara le misure vere (${LARGA} × ${ALTA} px)`,
  );

  // ── 1:1 — IL PIXEL VERO, SU UN'IMMAGINE NON QUADRATA ─────────────────────
  await pg.locator('[data-testid="anteprima-reale"]').click();
  const l100 = await larghezzaNelVisore(pg);
  const a100 = await altezzaNelVisore(pg);
  check(
    Math.abs(l100 - LARGA) <= 1,
    `al 100% la larghezza è quella vera (${Math.round(l100)} su ${LARGA})`,
  );
  check(
    Math.abs(a100 - ALTA) <= 1,
    `al 100% l'altezza è quella vera (${Math.round(a100)} su ${ALTA}) — e i due lati sono diversi`,
  );
  check(
    (await percentuale(pg)) === "100%",
    "e lo dichiara: 100%",
  );

  // ── LO SFONDO È SPENTO ───────────────────────────────────────────────────
  const sfondo = await pg.evaluate(() => {
    const fig = document.querySelector('[data-testid="genera-result-item"]');
    return {
      dentroInert: !!fig?.closest("[inert]"),
      visoreNonInert: !document
        .querySelector('[data-testid="anteprima-grande"]')
        ?.closest("[inert]"),
    };
  });
  check(sfondo.dentroInert, "col visore aperto la pagina sotto è `inert`");
  check(sfondo.visoreNonInert, "ma il visore stesso NON lo è");
  check(
    (await scaricaPrendeIlFuoco(pg)) === false,
    "«Scarica» non riesce più a prendere il fuoco (stessa misura del controllo)",
  );

  // ── LA PAGINA NON SCORRE ─────────────────────────────────────────────────
  check(
    (await pg.evaluate(() => document.body.style.overflow)) === "hidden",
    "lo scorrimento della pagina è bloccato",
  );

  // ── LA TRAPPOLA DEL FUOCO ────────────────────────────────────────────────
  // Dieci Tab: il fuoco deve restare dentro il visore a ogni passo. Dieci
  // perché i pulsanti sono cinque — così si fa più di un giro completo, che è
  // dove una trappola scritta male lascia scappare.
  let fuoriDopoTab = 0;
  const visti = new Set();
  for (let i = 0; i < 10; i += 1) {
    await pg.keyboard.press("Tab");
    const dove = await pg.evaluate(() => {
      const a = document.activeElement;
      const visore = document.querySelector('[data-testid="anteprima-grande"]');
      return {
        dentro: !!(a && visore && visore.contains(a)),
        id: a?.getAttribute("data-testid") || a?.tagName || "?",
      };
    });
    if (!dove.dentro) fuoriDopoTab += 1;
    visti.add(dove.id);
  }
  check(fuoriDopoTab === 0, `dieci Tab non escono mai dal visore (usciti: ${fuoriDopoTab})`);
  check(
    visti.size >= 3,
    `e il giro tocca davvero più pulsanti (${visti.size} diversi: ${[...visti].join(", ")})`,
  );

  let fuoriDopoShift = 0;
  for (let i = 0; i < 10; i += 1) {
    await pg.keyboard.press("Shift+Tab");
    const dentro = await pg.evaluate(() => {
      const a = document.activeElement;
      const visore = document.querySelector('[data-testid="anteprima-grande"]');
      return !!(a && visore && visore.contains(a));
    });
    if (!dentro) fuoriDopoShift += 1;
  }
  check(
    fuoriDopoShift === 0,
    `e nemmeno dieci Shift+Tab all'indietro (usciti: ${fuoriDopoShift})`,
  );

  // ── ROTELLA: INGRANDISCE, E NON PORTA VIA LA PAGINA ──────────────────────
  const primaDellaRotella = await larghezzaNelVisore(pg);
  await pg.mouse.move(700, 500);
  await pg.mouse.wheel(0, -240);
  await pg.waitForTimeout(120);
  const dopoLaRotella = await larghezzaNelVisore(pg);
  check(
    dopoLaRotella > primaDellaRotella + 5,
    `la rotella ingrandisce (${Math.round(primaDellaRotella)} → ${Math.round(dopoLaRotella)} px)`,
  );
  check(
    (await pg.evaluate(() => window.scrollY)) === scrollPrima,
    "e la pagina sotto NON si è mossa",
  );

  // ── TRASCINAMENTO DELL'IMMAGINE INGRANDITA ───────────────────────────────
  const spostamento = () =>
    pg.evaluate(
      () =>
        document.querySelector('[data-testid="anteprima-grande-foto"]')?.style
          .transform ?? "",
    );
  const primaDelTrascinamento = await spostamento();
  await pg.mouse.move(700, 500);
  await pg.mouse.down();
  await pg.mouse.move(560, 400, { steps: 12 });
  await pg.mouse.up();
  await pg.waitForTimeout(120);
  const dopoIlTrascinamento = await spostamento();
  check(
    dopoIlTrascinamento !== primaDelTrascinamento,
    `il trascinamento sposta l'immagine (${dopoIlTrascinamento})`,
  );
  check(
    (await pg.locator('[data-testid="anteprima-grande"]').count()) === 1,
    "e un trascinamento NON chiude il visore",
  );

  // ── I PULSANTI +/− E IL RIPRISTINO ───────────────────────────────────────
  await pg.locator('[data-testid="anteprima-zoom-piu"]').click();
  const conPiu = await larghezzaNelVisore(pg);
  await pg.locator('[data-testid="anteprima-zoom-meno"]').click();
  const conMeno = await larghezzaNelVisore(pg);
  check(conPiu > conMeno, `«+» e «−» cambiano la scala (${Math.round(conPiu)} → ${Math.round(conMeno)} px)`);
  await pg.locator('[data-testid="anteprima-reale"]').click();
  check(
    Math.abs((await larghezzaNelVisore(pg)) - LARGA) <= 1,
    "«100%» riporta al pixel vero anche dopo zoom e trascinamento",
  );

  // ── ESC CHIUDE, E IL FUOCO TORNA ESATTAMENTE AL RIQUADRO ─────────────────
  await pg.keyboard.press("Escape");
  await pg.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });
  check(true, "Esc chiude il visore");
  check(
    (await pg.evaluate(
      () => document.activeElement?.getAttribute("data-testid") ?? "",
    )) === "genera-ingrandisci",
    "e il fuoco torna esattamente sul riquadro che l'aveva aperto",
  );
  check(
    (await pg.evaluate(() => document.body.style.overflow)) === overflowPrima,
    `lo scorrimento è ripristinato com'era («${overflowPrima}»)`,
  );
  check(
    (await pg.evaluate(
      () => !document.querySelector('[data-testid="genera-result-item"]')?.closest("[inert]"),
    )),
    "e lo sfondo è tornato interagibile",
  );
  check(
    (await scaricaPrendeIlFuoco(pg)) === true,
    "«Scarica» riprende il fuoco (la misura torna a dire il contrario)",
  );
  // Il fuoco era stato spostato dal controllo qui sopra: si rimette dov'era.
  await grilletto.focus();

  // ── LA X CHIUDE, E IL FUOCO TORNA ───────────────────────────────────────
  await grilletto.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  await pg.locator('[data-testid="anteprima-chiudi"]').click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });
  check(
    (await pg.evaluate(
      () => document.activeElement?.getAttribute("data-testid") ?? "",
    )) === "genera-ingrandisci",
    "la X chiude e restituisce il fuoco al riquadro",
  );

  // ── CONTROPROVA (15/8): UN CLIC SULL'IMMAGINE NON DEVE CHIUDERE ──────────
  // La prova qui sotto tocca lo spazio VUOTO accanto all'immagine: dimostra che
  // il fondo chiude, non che l'immagine NON chiuda. Sono due fatti diversi, e
  // il secondo non era mai stato misurato — lo `stopPropagation` sull'`<img>`
  // è scritto nel codice, ma nessuno gli aveva mai chiesto di funzionare.
  //
  // ⚠️ PERCHÉ POTREBBE NON FUNZIONARE, cioè cosa si sta davvero misurando.
  // `onPointerDown` della zona chiama `setPointerCapture` **sulla zona**. Da
  // quel momento la cattura RIBERSAGLIA gli eventi del puntatore, e con loro
  // gli eventi mouse di compatibilità. L'ordine atteso di un clic al centro
  // dell'immagine è:
  //   pointerdown  bersaglio `<img>`, risale alla zona → cattura sulla zona
  //   mousedown    già sotto cattura
  //   pointerup    bersaglio: la ZONA, non più l'immagine
  //   mouseup      idem
  //   click        il bersaglio lo decide il browser dai due eventi mouse
  // Se il `click` finisce sulla zona, l'`onClick` dell'`<img>` — cioè lo
  // `stopPropagation` — non gira mai; `mosso.current` è falso perché il dito
  // non si è spostato, e l'`onClick` della zona chiude il visore sotto un clic
  // del tutto normale. Quale dei due succeda non si deduce dal codice: si
  // guarda in un browser vero, ed è quello che fanno le righe qui sotto.

  /** I due punti si MISURANO dai riquadri veri, e si torna a misurarli a ogni
   * apertura: una coordinata scritta a mano proverebbe un'altra cosa al primo
   * cambio di misura del visore. `elementFromPoint` è il test di impatto del
   * browser stesso — dice se lì sotto c'è davvero quello che crediamo. */
  const misuraBersagli = () =>
    pg.evaluate(() => {
      const foto = document.querySelector('[data-testid="anteprima-grande-foto"]');
      const fondo = document.querySelector('[data-testid="anteprima-zona"]');
      const i = foto.getBoundingClientRect();
      const z = fondo.getBoundingClientRect();
      const centro = {
        x: Math.round(i.left + i.width / 2),
        y: Math.round(i.top + i.height / 2),
      };
      const accanto = {
        x: Math.round((z.left + i.left) / 2),
        y: Math.round(i.top + i.height / 2),
      };
      const nome = (n) => n?.getAttribute?.("data-testid") || n?.tagName || "?";
      return {
        centro,
        accanto,
        margine: Math.round(i.left - z.left),
        sottoIlCentro: nome(document.elementFromPoint(centro.x, centro.y)),
        sottoIlControllo: nome(document.elementFromPoint(accanto.x, accanto.y)),
      };
    });

  /** `true` se il visore sparisce entro un secondo e mezzo. La stessa misura
   * per il controllo e per il gesto vero: cambia solo dove si clicca. */
  const visoreSparisce = async () => {
    try {
      await pg.waitForSelector('[data-testid="anteprima-grande"]', {
        state: "detached",
        timeout: 1_500,
      });
      return true;
    } catch {
      return false;
    }
  };

  /** Aspetta che l'immagine sia DAVVERO posata prima di misurarla (15/8).
   * Alla riapertura la scala di adattamento la mette un effetto dopo il
   * primo paint: fino a lì l'`<img>` è `invisible` e misura 1 px, e il
   * «centro» del suo riquadro cade sulla zona sotto. Misurare in
   * quell'istante darebbe un rosso falso — e il controllo positivo
   * passerebbe per il motivo sbagliato, proprio quello contro cui è
   * scritto. Lo stato «visibile» di Playwright (riquadro non vuoto E non
   * `visibility:hidden`) è il momento esatto in cui la scala è stata
   * posata. Aspetta e basta: non simula e non ritenta nessun clic. */
  const aspettaFotoPosata = () =>
    pg
      .locator('[data-testid="anteprima-grande-foto"]')
      .waitFor({ state: "visible" });

  // ── CONTROLLO POSITIVO, CON LA STESSA IDENTICA MECCANICA ─────────────────
  // «Il visore è rimasto aperto» è un'asserzione sull'assenza: sarebbe verde
  // anche se il clic non fosse mai arrivato alla pagina. Prima si prova che
  // QUESTO clic, spostato di qualche decina di pixel sul fondo, chiude davvero.
  await grilletto.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  await aspettaFotoPosata();
  const controllo = await misuraBersagli();
  check(
    controllo.margine > 8 && controllo.sottoIlControllo === "anteprima-zona",
    `CONTROLLO: accanto all'immagine c'è ${controllo.margine} px di fondo vero (${controllo.sottoIlControllo})`,
  );
  await pg.mouse.click(controllo.accanto.x, controllo.accanto.y);
  check(
    (await visoreSparisce()) === true,
    "CONTROLLO: lo stesso clic, sul fondo accanto all'immagine, chiude il visore",
  );

  // ── IL GESTO VERO: UN CLIC AL CENTRO DELL'IMMAGINE ───────────────────────
  await grilletto.focus();
  await grilletto.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  await aspettaFotoPosata();
  const bersagli = await misuraBersagli();
  check(
    bersagli.sottoIlCentro === "anteprima-grande-foto",
    `il punto del clic è davvero sull'immagine visibile (${bersagli.sottoIlCentro})`,
  );
  // ARMATO PRIMA DEL GESTO, perché dopo sarebbe troppo tardi: registra il
  // bersaglio vero del `click`, che è la diagnosi del ribersagliamento. Ascolta
  // e basta — non ferma, non annulla e non simula nessun evento.
  await pg.evaluate(() => {
    window.__clicVisti = [];
    document.addEventListener(
      "click",
      (e) => {
        const n = e.target;
        window.__clicVisti.push(n?.getAttribute?.("data-testid") || n?.tagName || "?");
      },
      true,
    );
  });
  await pg.mouse.click(bersagli.centro.x, bersagli.centro.y);
  const chiusoDalClic = await visoreSparisce();
  const bersaglioDelClic =
    (await pg.evaluate(() => window.__clicVisti ?? [])).join(" → ") || "nessuno";
  check(
    chiusoDalClic === false,
    `un clic normale al centro dell'immagine NON chiude il visore (bersaglio del click: ${bersaglioDelClic})`,
  );

  if (!chiusoDalClic) {
    // ── E IL VISORE È ANCORA VIVO, non soltanto attaccato ──────────────────
    const vivo = await pg.evaluate(() => {
      const visore = document.querySelector('[data-testid="anteprima-grande"]');
      const nome = (n) => n?.getAttribute?.("data-testid") || n?.tagName || "?";
      // Dove è finito il fuoco lo si REGISTRA e basta: un `<img>` non è
      // focalizzabile, quindi il browser lo posa sul corpo, ed è normale.
      // La domanda che conta è un'altra: il visore lo prende ancora?
      const doveIlFuoco = nome(document.activeElement);
      document.querySelector('[data-testid="anteprima-chiudi"]')?.focus();
      return {
        attaccato: !!visore?.isConnected,
        doveIlFuoco,
        prendeIlFuoco: !!visore && visore.contains(document.activeElement),
        fondoSpento: !!document
          .querySelector('[data-testid="genera-result-item"]')
          ?.closest("[inert]"),
        scorrimentoFermo: document.body.style.overflow === "hidden",
      };
    });
    check(vivo.attaccato, "il visore è ancora nel documento dopo il clic");
    check(
      vivo.prendeIlFuoco,
      `e prende ancora il fuoco sui suoi comandi (dopo il clic era su ${vivo.doveIlFuoco})`,
    );
    check(vivo.fondoSpento, "la pagina sotto è ancora spenta (`inert`)");
    check(vivo.scorrimentoFermo, "e lo scorrimento della pagina è ancora bloccato");

    // Usabile per davvero: i comandi rispondono ancora dopo il clic.
    await pg.locator('[data-testid="anteprima-reale"]').click();
    check(
      Math.abs((await larghezzaNelVisore(pg)) - LARGA) <= 1,
      "e i comandi rispondono ancora: «100%» riporta al pixel vero",
    );

    await pg.keyboard.press("Escape");
    await pg.waitForSelector('[data-testid="anteprima-grande"]', {
      state: "detached",
      timeout: 10_000,
    });
  }
  // Comunque sia andata, si riconsegna alle prove che seguono lo stato che si
  // aspettano: visore chiuso e fuoco sul riquadro che lo apre.
  await grilletto.focus();

  // ── IL TOCCO FUORI CHIUDE, E IL FUOCO TORNA ─────────────────────────────
  await grilletto.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  // ⚠️ Il punto si CALCOLA dal riquadro vero dell'immagine, non si scrive a
  // mano: con l'immagine adattata alla finestra il margine libero a sinistra è
  // di poche decine di pixel, e una coordinata fissa diventerebbe un clic
  // sull'immagine — cioè una prova che fallisce quando il codice è giusto,
  // appena qualcuno cambia una misura del visore.
  const fuoriDallImmagine = await pg.evaluate(() => {
    const img = document
      .querySelector('[data-testid="anteprima-grande-foto"]')
      .getBoundingClientRect();
    const zona = document
      .querySelector('[data-testid="anteprima-zona"]')
      .getBoundingClientRect();
    return {
      x: Math.round((zona.left + img.left) / 2),
      y: Math.round(img.top + img.height / 2),
      margine: Math.round(img.left - zona.left),
    };
  });
  check(
    fuoriDallImmagine.margine > 8,
    `c'è spazio vuoto accanto all'immagine su cui toccare (${fuoriDallImmagine.margine} px)`,
  );
  await pg.mouse.click(fuoriDallImmagine.x, fuoriDallImmagine.y);
  await pg.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });
  check(
    (await pg.evaluate(
      () => document.activeElement?.getAttribute("data-testid") ?? "",
    )) === "genera-ingrandisci",
    "il tocco fuori chiude e restituisce il fuoco al riquadro",
  );

  // ── INVIO APRE ──────────────────────────────────────────────────────────
  await grilletto.focus();
  await pg.keyboard.press("Enter");
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  check(true, "da tastiera, Invio sul riquadro apre il visore");
  await pg.keyboard.press("Escape");
  await pg.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });

  // ── LE CONSERVATE SI APRONO ANCHE LORO ──────────────────────────────────
  const tenuta = pg.locator('[data-testid="genera-tenuta-ingrandisci"]').first();
  check((await tenuta.count()) === 1, "anche «Le tue immagini» ha il riquadro");
  await tenuta.click();
  await pg.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  check(
    (await pg.locator('[data-testid="anteprima-misure-vere"]').innerText()) ===
      `${TENUTA_LARGA} × ${TENUTA_ALTA} px`,
    `e apre le SUE misure, non quelle dell'altra (${TENUTA_LARGA} × ${TENUTA_ALTA} px)`,
  );
  await pg.keyboard.press("Escape");
  await pg.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });

  // ── IL CONFINE: NIENTE SCARICA, NIENTE EDITOR ───────────────────────────
  check(scaricati === 0, `nessun download avviato (${scaricati})`);
  check(progettiCreati === 0, `nessun progetto creato nell'editor (${progettiCreati})`);
} catch (error) {
  check(false, `eccezione (computer): ${error?.message ?? error}`);
}

// ═════════════════════════════════════════════════════════════════════════════
// 2) TELEFONO — viewport 375, tocco vero, PIZZICO A DUE DITA
// ═════════════════════════════════════════════════════════════════════════════
const mobile = await browser.newContext({
  viewport: { width: 375, height: 780 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
await mobile.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const tel = await mobile.newPage();

try {
  await montaRotte(tel);
  await tel.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await tel.waitForSelector('[data-testid="genera-immagini"]', { timeout: 30_000 });
  await generaUna(tel);

  await tel.locator('[data-testid="genera-ingrandisci"]').first().click();
  await tel.waitForSelector('[data-testid="anteprima-grande"]', { timeout: 10_000 });
  check(true, "su telefono il tocco apre il visore");

  // Il visore riempie lo schermo stretto senza sbordare: una barra dei
  // pulsanti che esce di lato su 375 px è inservibile.
  const sbordo = await tel.evaluate(() => {
    const v = document.querySelector('[data-testid="anteprima-grande"]');
    const r = v.getBoundingClientRect();
    return {
      largo: Math.round(r.width),
      oltre: r.right > window.innerWidth + 1 || r.left < -1,
      pagina: document.documentElement.scrollWidth <= window.innerWidth + 1,
    };
  });
  check(!sbordo.oltre, `il visore sta nei 375 px (largo ${sbordo.largo})`);
  check(sbordo.pagina, "e non fa comparire uno scorrimento orizzontale");

  // ── IL PIZZICO, CON DITA VERE ───────────────────────────────────────────
  // Playwright non ha un'API multi-tocco: si passa dal protocollo del browser,
  // che è ciò che il browser stesso userebbe. Con `hasTouch` questi eventi
  // diventano i `pointerdown/move/up` che il visore ascolta — cioè si prova la
  // strada vera, non una simulazione a mano dei gestori.
  const cdp = await mobile.newCDPSession(tel);
  await tel.locator('[data-testid="anteprima-adatta"]').click();
  const primaDelPizzico = await larghezzaNelVisore(tel);
  const scrollPrimaTel = await tel.evaluate(() => window.scrollY);

  const dito = (id, x, y) => ({ x, y, id, radiusX: 12, radiusY: 12, force: 1 });
  const centroX = 187;
  const centroY = 380;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      dito(1, centroX - 40, centroY),
      dito(2, centroX + 40, centroY),
    ],
  });
  // Le dita si allontanano poco a poco, come in un gesto vero.
  for (const passo of [60, 90, 120, 150]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        dito(1, centroX - passo, centroY),
        dito(2, centroX + passo, centroY),
      ],
    });
    await tel.waitForTimeout(30);
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await tel.waitForTimeout(150);

  const dopoIlPizzico = await larghezzaNelVisore(tel);
  check(
    dopoIlPizzico > primaDelPizzico * 1.5,
    `il pizzico a due dita ingrandisce davvero (${Math.round(primaDelPizzico)} → ${Math.round(dopoIlPizzico)} px)`,
  );
  // Il rapporto chiesto dal gesto è 150/40 = 3,75×. Non si pretende il numero
  // esatto — il visore parte «adattato» e il tetto può mordere — ma la
  // direzione e l'ordine di grandezza sì.
  check(
    dopoIlPizzico / primaDelPizzico > 2.5,
    `e nella misura del gesto (${(dopoIlPizzico / primaDelPizzico).toFixed(2)}× su 3,75× chiesti)`,
  );
  check(
    (await tel.evaluate(() => window.scrollY)) === scrollPrimaTel,
    "il gesto NON ha portato via la pagina sotto",
  );
  check(
    (await tel.locator('[data-testid="anteprima-grande"]').count()) === 1,
    "e il pizzico non ha chiuso il visore (non è un clic)",
  );

  // Le proporzioni restano native anche dopo il gesto: nessuno stiramento.
  const forma = await tel.evaluate(() => {
    const n = document.querySelector('[data-testid="anteprima-grande-foto"]');
    const r = n.getBoundingClientRect();
    return { disegnato: r.width / r.height, naturale: n.naturalWidth / n.naturalHeight };
  });
  check(
    Math.abs(forma.disegnato - forma.naturale) / forma.naturale < 0.005,
    `dopo il pizzico la forma è ancora quella nativa (${forma.disegnato.toFixed(4)} contro ${forma.naturale.toFixed(4)})`,
  );

  // ── SU TELEFONO SI ESCE COL PULSANTE ────────────────────────────────────
  await tel.locator('[data-testid="anteprima-chiudi"]').click();
  await tel.waitForSelector('[data-testid="anteprima-grande"]', {
    state: "detached",
    timeout: 10_000,
  });
  check(true, "il pulsante di chiusura funziona anche su telefono");
  check(
    (await tel.evaluate(() => document.body.style.overflow)) !== "hidden",
    "e lo scorrimento della pagina torna libero",
  );
} catch (error) {
  check(false, `eccezione (telefono): ${error?.message ?? error}`);
}

await browser.close();

console.log(`\n${total - failures.length}/${total} controlli passati`);
if (failures.length) {
  console.log("\nFALLITI:");
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
