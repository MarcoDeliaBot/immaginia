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


  // ═══════════════════════════════════════════════════════════════════════════
  // 5. IL CONFINE CANONICO DELLA VOCE 95: I FILTRI COMPLESSI (ROADMAP.md:768)
  //
  // «*Marco aveva chiesto tre stati visibili — in corso, completata, errore —
  // anche per i filtri complessi.*» La voce 95 li porta FUORI dal thread: un
  // filtro COMPLESSO (emboss, convoluzione pura in JS) su una foto grande dura
  // SOPRA la soglia dei 400 ms, quindi la banda «in corso» si disegna davvero e
  // poi arriva la conferma esplicita «completata».
  //
  // ⚠️ QUI SI CLICCA UN PULSANTE VERO, NELL'EDITOR VERO. I punti 1-4 qui sopra
  // usano la pagina di anteprima perché accendono gli stati a comando; questo
  // no: apre `/demo`, mette una foto grande, apre il pannello Effetti e preme
  // «emboss» come lo premerebbe una persona. Se il collegamento saltasse, questo
  // sarebbe l'unico controllo a vederlo.
  //
  // ⚠️ E L'ATTESA SI ARMA PRIMA DEL CLIC. Armarla dopo vorrebbe dire cercare
  // uno stato che potrebbe essere già passato: un controllo che a volte è
  // verde per il tempismo non è un controllo.
  // ═══════════════════════════════════════════════════════════════════════════
  const j = (x) => (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
  await pg.route("**/api/auth/session**", j({}));
  await pg.route("**/api/subscriptions/**", j({ data: { active: true } }));
  await pg.route("**/api/admin/me**", j({ role: "user" }));

  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // Una foto GRANDE: un filtro su 3200x2400 è lavoro vero, ed è il caso di cui
  // parla la roadmap — «filtri complessi», non un francobollo.
  await pg.evaluate(
    () =>
      new Promise((ok) => {
        const c = window.__ed.canvas;
        const f = window.__fabric;
        const cv = document.createElement("canvas");
        cv.width = 3200;
        cv.height = 2400;
        const x = cv.getContext("2d");
        const g = x.createLinearGradient(0, 0, 3200, 2400);
        g.addColorStop(0, "#ff3b30");
        g.addColorStop(0.5, "#34c759");
        g.addColorStop(1, "#007aff");
        x.fillStyle = g;
        x.fillRect(0, 0, 3200, 2400);
        f.Image.fromURL(cv.toDataURL("image/png"), (img) => {
          img.set({ left: 60, top: 60, scaleX: 0.25, scaleY: 0.25 });
          c.add(img);
          c.setActiveObject(img);
          c.fire("selection:created", { selected: [img] });
          c.requestRenderAll();
          ok(1);
        });
      }),
  );
  await pg.waitForTimeout(600);

  await pg.locator('[data-testid="ft-filters"]').click();
  await pg.waitForSelector('[data-testid="filter-preview"]', { timeout: 15_000 });

  // `filters` in types.ts: none, polaroid, sepia, kodachrome, contrast,
  // brightness, greyscale, brownie, vintage, technicolor, pixelate, invert,
  // blur → 12, sharpen → 13, EMBOSS → 14. Si sceglie EMBOSS: è una convoluzione
  // pura in JS (non un filtro GPU-veloce come blur), quindi su una foto grande
  // dura SOPRA i 400 ms e lo stato «in corso» si vede davvero. Si sceglie per
  // indice e non per testo: il nome è la stessa parola in tutte le lingue.
  const bottoneEmboss = pg.locator('[data-testid="filter-preview"]').nth(14);

  // ── STRUMENTAZIONE (richiesta in revisione dopo il rosso del 15/8) ────────
  // Il rosso diceva «gli stati non compaiono» e basta, e quattro spiegazioni
  // diverse producono quel rosso identico. Queste quattro sonde le separano —
  // sono tutte LETTURE, non cambiano niente in produzione, e vengono prima del
  // clic perché dopo alcune non si possono più fare.
  //
  //  1. selezione mancante  → l'oggetto attivo non è un'immagine
  //  2. locator sbagliato   → il pulsante premuto non è «emboss»
  //  3. gestore non entrato → dopo il clic `filterName` non è cambiato
  //  4. stato non dipinto   → `filterName` è cambiato ma nessuna fase è apparsa
  //
  // ⚠️ Solo il quarto sarebbe un difetto del prodotto: vorrebbe dire che il
  // livello non si disegna perché il suo riquadro è calcolato in un effetto
  // passivo, che React esegue DOPO la pittura.
  const primaDelClic = await pg.evaluate(() => {
    const attivo = window.__ed?.canvas?.getActiveObject();
    return {
      tipo: attivo?.type ?? null,
      filtroPrima: attivo?.filterName ?? null,
      anteprime: document.querySelectorAll('[data-testid="filter-preview"]').length,
    };
  });
  check(
    primaDelClic.tipo === "image",
    `SONDA 1 — c'e' un'immagine selezionata prima del clic (${primaDelClic.tipo})`,
  );
  check(
    primaDelClic.anteprime >= 15,
    `SONDA 2a — ci sono abbastanza anteprime per arrivare a «emboss» (${primaDelClic.anteprime})`,
  );
  const etichetta = await bottoneEmboss
    .evaluate((el) => (el.closest("button")?.textContent || "").trim())
    .catch(() => "(nessun pulsante)");
  check(etichetta === "emboss", `SONDA 2b — il pulsante premuto e' «emboss» (${etichetta})`);

  // Registra OGNI fase che appare, anche se dura un fotogramma: un
  // `waitForSelector` da solo può guardare troppo tardi.
  await pg.evaluate(() => {
    window.__fasi = [];
    const guarda = () => {
      document.querySelectorAll("[data-fase]").forEach((el) => {
        const f = el.getAttribute("data-fase");
        if (f && window.__fasi[window.__fasi.length - 1] !== f) window.__fasi.push(f);
      });
    };
    window.__osservatore = new MutationObserver(guarda);
    window.__osservatore.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-fase"],
    });
    guarda();
  });

  // ── ARMATE PRIMA DEL CLIC ──
  // L'osservatore in pagina (`window.__fasi`) è la fonte durevole: registra ogni
  // fase anche se dura un fotogramma, e la CONSERVA pure dopo l'auto-spegnimento.
  // Un `waitForSelector` sul DOM vivo non riesce invece a vedere l'«in corso»
  // transitorio mentre il clic possiede la pagina; poi il suo timeout lascia
  // scadere la «completata» prima ancora di guardarla. Si arma quindi la prova su
  // quella storia persistente, per ENTRAMBE le fasi, PRIMA di premere — così
  // nessuna delle due dipende dall'istante in cui Playwright riesce a guardare.
  const attesaInCorso = pg.waitForFunction(
    () => (window.__fasi ?? []).includes("in-corso"),
    null,
    { timeout: 20_000 },
  );
  const attesaCompletata = pg.waitForFunction(
    () => (window.__fasi ?? []).includes("completata"),
    null,
    { timeout: 20_000 },
  );
  await bottoneEmboss.click();

  let inCorsoVisto = true;
  try {
    await attesaInCorso;
  } catch {
    inCorsoVisto = false;
  }
  check(inCorsoVisto, "«in corso» compare su un filtro COMPLESSO (emboss) sopra la soglia dei 400 ms — era il residuo della roadmap, ora coperto");

  let completata = true;
  try {
    await attesaCompletata;
  } catch {
    completata = false;
  }
  check(completata, "e poi arriva un «completata» esplicito, che prima non esisteva");

  const dopoIlClic = await pg.evaluate(() => ({
    filtroDopo: window.__ed?.canvas?.getActiveObject()?.filterName ?? null,
    fasi: window.__fasi ?? [],
  }));
  // SONDA 3: separa «il gestore non e' mai partito» da «ha lavorato ma non si
  // e' visto». Senza questa riga il rosso resta ambiguo, ed e' esattamente il
  // motivo per cui il giro precedente non ha saputo classificarsi.
  check(
    dopoIlClic.filtroDopo === "emboss",
    `SONDA 3 — il gestore ha lavorato davvero (filterName: ${dopoIlClic.filtroPrima ?? primaDelClic.filtroPrima} → ${dopoIlClic.filtroDopo})`,
  );
  // SONDA 4: se il lavoro e' avvenuto ma qui non c'e' nessuna fase, il difetto
  // e' nel disegno del livello, non nel collegamento.
  check(
    Array.isArray(dopoIlClic.fasi) && dopoIlClic.fasi.length > 0,
    `SONDA 4 — almeno una fase e' comparsa nel DOM (${JSON.stringify(dopoIlClic.fasi)})`,
  );
  // L'ORDINE è la prova vera della voce 95: prima «in corso», POI «completata».
  // Non basta che le due fasi esistano: devono succedersi in quest'ordine.
  const iInCorso = dopoIlClic.fasi.indexOf("in-corso");
  const iCompletata = dopoIlClic.fasi.indexOf("completata");
  check(
    iInCorso >= 0 && iCompletata >= 0 && iInCorso < iCompletata,
    `l'ordine e' «in corso» PRIMA di «completata» (${JSON.stringify(dopoIlClic.fasi)})`,
  );

  if (completata) {
    const fine = await pg.evaluate(() => {
      const el = document.querySelector('[data-testid="elaborazione-completata"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        testo: (el.textContent || "").trim(),
        fase: el.getAttribute("data-fase"),
        ruolo: el.getAttribute("role"),
        largo: Math.round(r.width),
        alto: Math.round(r.height),
        banda: !!el.querySelector(".elab-scansione"),
      };
    });
    check(fine?.fase === "completata", `la fase dichiarata e' «completata» (${fine?.fase})`);
    // ⚠️ Si guarda che sia TRADOTTO, non che ci sia del testo: una chiave grezza
    // («draw.done») sarebbe presente e sbagliata insieme.
    check(
      Boolean(fine?.testo) && !/^[a-z]+\.[a-zA-Z.]+$/.test(fine.testo || ""),
      `il completamento e' scritto in una lingua, non in chiavi («${fine?.testo}»)`,
    );
    // I pixel, non l'esistenza: e' la lezione del riquadro «Da completare».
    check(
      (fine?.largo ?? 0) > 50 && (fine?.alto ?? 0) > 50,
      `il completamento ha una dimensione vera (${fine?.largo}x${fine?.alto})`,
    );
    check(fine?.ruolo === "status", "e lo annuncia anche a un lettore di schermo");
    check(!fine?.banda, "senza la banda che scorre: li' non sta piu' scorrendo niente");
  }

  // Si spegne da solo: un «Fatto» che resta per sempre sarebbe l'altro difetto.
  await pg.waitForTimeout(2_000);
  check(
    (await pg.locator('[data-testid="elaborazione-completata"]').count()) === 0,
    "e dopo la sua finestra il completamento si ritira da solo",
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. INSERIMENTI IRRAGGIUNGIBILI: nessun falso successo (voce 95)
  //    `addImage` e `fillFrameWithImage` tornano `null` se la foto non entra (voce 179).
  //    Qui si esercita FABRIC DAVVERO — e' la parte che le prove unitarie non
  //    possono toccare, perche' senza DOM `fabric` non si carica nemmeno.
  // ═══════════════════════════════════════════════════════════════════════════
  await pg.route("https://irraggiungibile.example/**", (r) => r.abort());

  const inserimento = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const prima = c.getObjects().length;
    const esito = await window.__ed.addImage("https://irraggiungibile.example/manca.png");
    return { esito, prima, dopo: c.getObjects().length };
  });
  // 18/8: addImage ora torna l'OGGETTO creato o null (voce 114), non boolean.
  // La protezione c'e' ancora: su irraggiungibile torna null, non undefined.
  check(
    inserimento.esito === null || inserimento.esito === false,
    "addImage su un indirizzo irraggiungibile torna null (non un falso riuscito)",
  );
  check(
    inserimento.dopo === inserimento.prima,
    `e non lascia niente sul foglio (${inserimento.prima} → ${inserimento.dopo})`,
  );

  const cornice = await pg.evaluate(async () => {
    const ed = window.__ed;
    await ed.addPictureFrame("circle");
    const telaio = ed.canvas.getObjects().find((o) => o.isFrame === true);
    if (!telaio) return { creata: false };
    const esito = await ed.fillFrameWithImage(
      "https://irraggiungibile.example/cornice.png",
      telaio,
    );
    return { creata: true, esito, src: telaio.frameImageSrc ?? null };
  });
  check(cornice.creata, "la cornice di prova esiste");
  check(cornice.esito === null, "fillFrameWithImage su un irraggiungibile torna `null` (voce 179: stesso contratto di addImage)");
  check(cornice.src === null, "e la cornice resta VUOTA, senza una sorgente salvata a vuoto");

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. COLLAGE: il numero detto e' quello vero (voce 95)
  //    Prima `fillEmptyFrames` tornava `Math.min(celle, foto)` — deciso prima
  //    che partisse un caricamento — e il pannello lo stampava come «{n} foto
  //    inserite» anche con zero foto entrate.
  // ═══════════════════════════════════════════════════════════════════════════
  const PNG_VERA =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAFklEQVQIW2P8z8DwnwEJMDIwMDAgCwEAJAoDAcqQqPYAAAAASUVORK5CYII=";

  const collage = await pg.evaluate(
    async ([buona]) => {
      const ed = window.__ed;
      // Due celle vuote nuove.
      await ed.addPictureFrame("circle");
      await ed.addPictureFrame("circle");
      const vuote = ed.canvas
        .getObjects()
        .filter((o) => o.isFrame === true && !o.frameImageSrc);
      const esito = await ed.fillEmptyFrames([
        buona,
        "https://irraggiungibile.example/due.png",
      ]);
      const piene = ed.canvas
        .getObjects()
        .filter((o) => o.isFrame === true && o.frameImageSrc).length;
      return { vuotePrima: vuote.length, esito, piene };
    },
    [PNG_VERA],
  );
  check(
    collage.esito?.tentate >= 2,
    `il collage ci prova su tutte le celle vuote (${collage.esito?.tentate})`,
  );
  check(
    collage.esito?.entrate === 1,
    `e dichiara UNA foto entrata, non due (${collage.esito?.entrate})`,
  );
  check(collage.piene === 1, `e sul foglio ne e' entrata davvero una (${collage.piene})`);

  // ── E il pannello lo dice, con lo stato giusto ──
  // Stessa strada di una persona: si apre il pannello Cornici da `?strumento=`,
  // si sceglie un collage e si caricano due file — uno vero e uno rotto. Il
  // file rotto e' un PNG che non e' un PNG: un guasto deterministico e locale,
  // senza rete e senza finte in produzione.
  await pg.goto(`${BASE_URL}/demo?strumento=frames`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });
  const pannelloCornici = await pg
    .waitForSelector('[data-testid="collage-layouts"]', { timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  check(pannelloCornici, "il pannello Cornici si apre da `?strumento=frames`");

  if (pannelloCornici) {
    await pg.locator('[data-testid="collage-layouts"] button').first().click();
    await pg.waitForTimeout(800);
    await pg.setInputFiles('aside input[type="file"][multiple]', [
      {
        name: "buona.png",
        mimeType: "image/png",
        buffer: Buffer.from(PNG_VERA.split(",")[1], "base64"),
      },
      { name: "rotta.png", mimeType: "image/png", buffer: Buffer.from("non sono una png") },
    ]);
    const messaggio = await pg
      .waitForSelector('[data-testid="collage-message"][data-stato="errore"]', {
        timeout: 20_000,
      })
      .then(() => true)
      .catch(() => false);
    check(messaggio, "una foto che non entra diventa uno stato di ERRORE nel pannello");
    if (messaggio) {
      const testo = await pg.locator('[data-testid="collage-message"]').innerText();
      check(
        /\b1\b/.test(testo) && !/\b2\b/.test(testo),
        `e il numero detto e' quello vero, non quello sperato («${testo.replace(/\n/g, " ")}»)`,
      );
      const ruolo = await pg
        .locator('[data-testid="collage-message"]')
        .getAttribute("role");
      check(ruolo === "status", "e lo sa anche chi non guarda il pannello");
    }
  }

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
