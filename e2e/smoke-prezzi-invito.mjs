// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA PREZZI E IL CODICE INVITO CHE SI RICORDA (30/7).
//
// ── PERCHÉ ESISTE ──
// Fino a oggi il prezzo di Immaginia non era scritto da nessuna parte: viveva
// dentro il checkout di Stripe. E il codice invito si perdeva fra il clic sul
// link e il momento in cui l'account esiste — facendo funzionare «porta un
// amico» solo per chi si iscrive nello stesso istante, cioè quasi nessuno.
//
// ── COSA GUARDA ──
// Che i numeri sulla pagina siano quelli DECISI (7,90 · 79 · 5,90), non «un
// prezzo qualsiasi»; e che il codice sopravviva davvero al giro sign-up →
// dashboard, che è l'unica cosa che conta di quel meccanismo.
// ─────────────────────────────────────────────────────────────────────────────
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

// ⚠️ LA VERSIONE DEI TERMINI SI LEGGE DALLA FONTE, NON SI RISCRIVE QUI (10/8).
// Era incollata a mano — `2026-08-09` — e il 10/8, cambiando la sezione 11 per
// nominare il modulo di recesso, ha fatto cadere cinque verifiche che non
// avevano niente di rotto. Una data dei Termini e' **fatta** per cambiare: una
// prova agganciata al suo valore misura il calendario, non il prodotto, e la
// tentazione davanti al rosso e' rimettere indietro la versione. Quello che
// conta e' che l'allegato porti la versione **corrente**, e quella sta in
// `src/features/legal/versione.ts`. La prova che il numero non diverga fra i
// due file la fa gia' `tests/conferma-ordine.test.ts`.
const VERSIONE_TERMINI = (
  await readFile(new URL("../src/features/legal/versione.ts", import.meta.url), "utf8")
).match(/VERSIONE_TERMINI = "([0-9-]+)"/)?.[1];
if (!VERSIONE_TERMINI) throw new Error("versione dei Termini non leggibile dalla fonte");

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

try {
  // ═══ LA PAGINA PREZZI ═══════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/prezzi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-prezzi"]', { timeout: 30_000 });

  // ── ⚠️ IL PREZZO SI VERIFICA CONTRO LO STATO, NON CONTRO UNA CIFRA (8/8) ──
  // Fino all'8/8 queste due righe pretendevano «7,90» e «79», punto. È
  // esattamente il difetto che il commento venti righe più sotto descrive per
  // il contrassegno — e che qui era rimasto: il giorno in cui si girano i
  // pagamenti la vetrina passa alla fascia promozionale, e queste due righe
  // sarebbero diventate rosse **nel momento peggiore**, cioè mentre si accende
  // la cassa, facendo sembrare un guasto una cosa voluta.
  //
  // Si verifica quindi l'invariante: la coppia mostrata è UNA delle fasce
  // decise in `features/prezzi/listino.ts`, ed è quella che corrisponde allo
  // stato della pagina. Le cifre sono ricopiate qui perché un file `.mjs` non
  // può importare il listino in TypeScript; se il listino cambia, questa lista
  // va cambiata — ed è il solo posto in tutto il progetto dove un prezzo è
  // ancora scritto a mano.
  const acquistabile =
    (await pg.locator('[data-testid="prezzi-non-acquistabile"]').count()) === 0;
  const FASCE = acquistabile
    ? [
        ["5,90", "59"], // primi 500
        ["7,90", "79"], // primo anno
        ["8,90", "89"], // rinnovo
      ]
    : [["7,90", "79"]]; // in beta la promozione non si annuncia: listino pieno
  const mese = (await pg.locator('[data-testid="prezzi-mese"]').textContent()) ?? "";
  const anno = (await pg.locator('[data-testid="prezzi-anno"]').textContent()) ?? "";
  check(
    FASCE.some(([m, a]) => mese.includes(m) && anno.includes(a)),
    `mensile e annuale sono una coppia del listino, coerente con lo stato (${mese.trim()} · ${anno.trim()})`,
  );

  // ── I TRE PIANI CI SONO TUTTI ─────────────────────────────────────────────
  // L'Ultra mancava del tutto fino all'8/8, e non se n'era accorto nessun
  // cancello: le prove nominavano il gratuito e il Pro, quindi una pagina
  // «prezzi» senza uno dei tre piani in vendita restava verde. È la regola
  // «un gate vede solo dove lo si punta», applicata a un piano intero.
  check(
    (await pg.locator('[data-testid="piano-ultra"]').count()) === 1,
    "c'è anche l'Ultra: fino all'8/8 la pagina ne mostrava due su tre",
  );

  // ── IL SELETTORE MENSILE / ANNUALE ────────────────────────────────────────
  // Non basta che i due link esistano. La cosa che conta è che la scelta
  // finisca NELL'INDIRIZZO: è quello che la fa sopravvivere al giro di
  // registrazione e che permette di mandare a qualcuno la pagina già sul
  // periodo di cui si sta parlando.
  check(
    (await pg.getAttribute('[data-testid="periodo-annuale"]', "aria-current")) === "true",
    "si apre sull'annuale, che è il prezzo più basso al mese",
  );
  // ── ⚠️ IL CONTRASSEGNO «MESI GRATIS» VIVE SOLO SULL'ANNUALE (#147) ─────
  // Si rendeva SEMPRE, anche col selettore sul mensile, dove promette uno
  // sconto che non c'è. Deve stare nel DOM una volta sull'annuale e sparire
  // del tutto sul mensile — non nascosto dalla CSS, proprio assente: niente
  // testo, niente spazio, niente coda per il lettore di schermo.
  check(
    (await pg.locator('[data-testid="prezzi-sconto-annuale"]').count()) === 1,
    "sull'annuale il contrassegno «mesi gratis» è in pagina, una volta sola",
  );
  await pg.click('[data-testid="periodo-mensile"]');
  await pg.waitForURL(/periodo=mensile/, { timeout: 15_000 });
  // ⚠️ Si aspetta l'attributo, non il link: `[data-testid="periodo-mensile"]`
  // esiste già sulla pagina di partenza, quindi attenderlo tornerebbe subito e
  // le asserzioni guarderebbero la pagina vecchia. `aria-current="true"` su
  // quel link invece **non** c'è prima del clic.
  await pg.waitForSelector('[data-testid="periodo-mensile"][aria-current="true"]', {
    timeout: 15_000,
  });
  check(
    (await pg.locator('[data-testid="prezzi-sconto-annuale"]').count()) === 0,
    "e sul mensile il contrassegno sparisce del tutto dal DOM",
  );
  check(true, "e scegliendo il mensile la scelta finisce nell'indirizzo");
  await pg.goto(`${BASE_URL}/prezzi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-prezzi"]', { timeout: 30_000 });

  // ── ⚠️ NIENTE SCORRIMENTO ORIZZONTALE SU UN TELEFONO ──────────────────────
  // Questa suite gira a 1400×1000, dove il difetto non esiste. L'8/8 la pagina
  // sporgeva di 9px a 320: il colpevole era il `white-space: nowrap` di `.btn`
  // sull'etichetta più lunga, e dentro una griglia **il minimo di un elemento
  // detta la colonna di tutti** — quindi sporgevano tutte e tre le schede.
  // Non l'avrebbe trovato nessun ragionamento: l'ha trovato una misura.
  // Restringere la finestra costa un decimo di secondo e impedisce che tutta
  // la classe di difetti torni in silenzio; una suite nuova costerebbe minuti
  // di CI, che sono contati.
  for (const larghezza of [320, 375]) {
    await pg.setViewportSize({ width: larghezza, height: 800 });
    const sporge = await pg.evaluate(() => {
      const d = document.documentElement;
      const chi = [...document.querySelectorAll("main *")]
        .filter((e) => e.getBoundingClientRect().right > d.clientWidth + 1)
        .slice(0, 3)
        .map((e) => `${e.tagName}.${String(e.className).slice(0, 30)}`);
      return { doc: d.scrollWidth, vis: d.clientWidth, chi };
    });
    check(
      sporge.doc <= sporge.vis + 1,
      `a ${larghezza}px la pagina sta nello schermo (${sporge.doc} ≤ ${sporge.vis})${
        sporge.chi.length ? ` — sporgono ${sporge.chi.join(", ")}` : ""
      }`,
    );
  }
  // ── ⚠️ E LA REGOLA TIENE ANCHE SUL TELEFONO ─────────────────────────────
  // È dove la riga del selettore è più stretta e più fragile: il contrassegno
  // deve comparire sull'annuale e sparire sul mensile anche qui, senza lasciare
  // spazio vuoto. Il viewport è ancora quello stretto del controllo qui sopra.
  check(
    (await pg.locator('[data-testid="prezzi-sconto-annuale"]').count()) === 1,
    "su telefono, sull'annuale il contrassegno c'è",
  );
  await pg.click('[data-testid="periodo-mensile"]');
  await pg.waitForSelector('[data-testid="periodo-mensile"][aria-current="true"]', {
    timeout: 15_000,
  });
  check(
    (await pg.locator('[data-testid="prezzi-sconto-annuale"]').count()) === 0,
    "e su telefono, sul mensile, non resta né badge né spazio",
  );
  // Si torna allo stato predefinito (annuale) prima delle misure a valle.
  await pg.goto(`${BASE_URL}/prezzi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-prezzi"]', { timeout: 30_000 });
  await pg.setViewportSize({ width: 1400, height: 1000 });

  // Titolo e schede dei codici devono condividere davvero la stessa griglia.
  // Il 10/8 il titolo partiva a 40px e le schede a 199,5px: entrambe le parti
  // erano sane prese da sole, ma il max-width viveva soltanto sulla griglia.
  // Inoltre `.card` non porta padding per costruzione, e qui nessuno glielo
  // aveva dato. Si misura il risultato renderizzato, non il nome delle classi.
  const codiciGrafica = await pg.locator('[data-testid="prezzi-codici"]').evaluate((sezione) => {
    const titolo = sezione.querySelector(".sec-head")?.getBoundingClientRect();
    const griglia = sezione.querySelector(".pz-codici")?.getBoundingClientRect();
    const scheda = sezione.querySelector(".pz-codici .card");
    const stile = scheda ? getComputedStyle(scheda) : null;
    return {
      scarto: Math.abs((titolo?.left ?? -999) - (griglia?.left ?? 999)),
      paddingX: Number.parseFloat(stile?.paddingLeft ?? "0"),
      paddingY: Number.parseFloat(stile?.paddingTop ?? "0"),
    };
  });
  check(
    codiciGrafica.scarto <= 1 && codiciGrafica.paddingX >= 20 && codiciGrafica.paddingY >= 20,
    `codici sconto: titolo e schede allineati (${codiciGrafica.scarto}px), padding ${codiciGrafica.paddingX}x${codiciGrafica.paddingY}px`,
  );

  // I blocchi principali della seconda meta' della pagina usano una sola
  // colonna visiva. Il 10/8 confronto e invito erano larghi 1240px, i codici
  // 1040px, mentre nelle FAQ il titolo partiva a 40px e le domande a 152,5px:
  // ogni pezzo era plausibile da solo, ma la pagina aveva tre assi diversi.
  const allineamentoBlocchi = await pg.evaluate(() => {
    const rettangolo = (selettore) => {
      const r = document.querySelector(selettore)?.getBoundingClientRect();
      return r ? { sinistra: r.left, destra: r.right } : null;
    };
    const blocchi = {
      confronto: rettangolo('[data-testid="prezzi-confronto"] .pz-tabella-wrap'),
      codiciTitolo: rettangolo('[data-testid="prezzi-codici"] .sec-head'),
      codiciSchede: rettangolo('[data-testid="prezzi-codici"] .pz-codici'),
      faqTitolo: rettangolo('[data-testid="prezzi-faq"] .sec-head'),
      faqDomande: rettangolo('[data-testid="prezzi-faq"] .pz-faq'),
      invito: rettangolo('.pz-finale'),
    };
    const presenti = Object.values(blocchi).filter(Boolean);
    const sinistre = presenti.map((r) => r.sinistra);
    // I titoli hanno intenzionalmente una larghezza di lettura ridotta: devono
    // condividere il bordo sinistro, non occupare tutta la riga. Il bordo
    // destro si confronta soltanto fra le quattro superfici larghe.
    const destre = [
      blocchi.confronto,
      blocchi.codiciSchede,
      blocchi.faqDomande,
      blocchi.invito,
    ].filter(Boolean).map((r) => r.destra);
    return {
      mancanti: Object.keys(blocchi).filter((nome) => !blocchi[nome]),
      scartoSinistra: Math.max(...sinistre) - Math.min(...sinistre),
      scartoDestra: Math.max(...destre) - Math.min(...destre),
    };
  });
  check(
    allineamentoBlocchi.mancanti.length === 0 &&
      allineamentoBlocchi.scartoSinistra <= 1 &&
      allineamentoBlocchi.scartoDestra <= 1,
    `confronto, codici, FAQ e invito sulla stessa colonna (scarti ${allineamentoBlocchi.scartoSinistra}px / ${allineamentoBlocchi.scartoDestra}px)`,
  );


  // ── ⚠️ RISCRITTO IL 3/8, E VALE IN TUTTI E DUE GLI STATI ──────────────────
  // Prima pretendeva il contrassegno della promozione, punto. Ma finché i piani
  // non si possono comprare quel contrassegno non c'è — «restano 500 posti» su
  // una porta chiusa è un conto alla rovescia su niente — e al suo posto sta
  // «In arrivo, non ancora acquistabile». Un test che ne nomina uno solo
  // diventa rosso il giorno in cui si gira `PIANI_A_PAGAMENTO_ATTIVI`, cioè nel
  // momento peggiore: quello in cui si accendono i pagamenti.
  //
  // Quindi si verifica l'INVARIANTE, non lo stato di oggi: **esattamente uno
  // dei due contrassegni**, e quello presente deve dire una cosa vera.
  const promo = await pg.locator('[data-testid="prezzi-promo"]').count();
  check(
    acquistabile ? promo === 1 : promo === 0,
    `un contrassegno solo: ${acquistabile ? "piani attivi → promozione" : "piani non attivi → «in arrivo»"}`,
  );
  if (acquistabile) {
    const testoPromo = await pg.locator('[data-testid="prezzi-promo"]').textContent();
    check(
      /5,90|esauriti/.test(testoPromo ?? "") && /\d/.test(testoPromo ?? ""),
      `LA PROMOZIONE DICE UN NUMERO VERO: «${testoPromo}»`,
    );
  } else {
    // La riga che mancava del tutto fino al 3/8: la pagina mostrava 7,90 € con
    // un pulsante «Passa a Pro» senza dire da nessuna parte che il pagamento
    // non esiste. Il pulsante non deve nemmeno promettere un acquisto.
    const avviso = await pg.locator('[data-testid="prezzi-avviso-beta"]').textContent();
    check(
      /non si\s+può comprare nulla/.test(avviso ?? ""),
      `la pagina DICHIARA che oggi non si può comprare: «${(avviso ?? "").slice(0, 60)}…»`,
    );
    const cta = await pg.locator('[data-testid="prezzi-cta-pro"]').textContent();
    check(
      !/Passa a Pro/.test(cta ?? ""),
      `e il pulsante non promette un acquisto che non esiste: «${cta}»`,
    );
  }
  const confronto = await pg.locator('[data-testid="prezzi-confronto"]').textContent();
  check(
    (confronto ?? "").includes("110"),
    "il confronto usa il listino ITALIANO di Canva (110 €), non quello in dollari",
  );
  check(
    (await pg.locator('[data-testid="piano-gratis"]').count()) === 1,
    "e si dice anche cosa resta gratis: è la differenza vera da Canva",
  );

  // ── ⚠️ IL PASSAPAROLA NON PROMETTE UNO SCONTO CHE NON ESISTE (9/8) ──
  // «Chi lo usa parte con uno sconto» era **mezza falsa**, su una pagina che
  // vende: nel codice funziona solo la metà che premia chi invita: chi usa il
  // codice non riceve niente. Quanto dargli è una decisione, non un lavoro —
  // finché non c'è quel numero, la pagina dice quello che succede davvero.
  // Si misura sul testo RESO, perché è quello che legge chi compra.
  const pagina = (await pg.locator("main").innerText()).replace(/\s+/g, " ");
  check(
    !/parte con uno sconto/i.test(pagina),
    "il passaparola non promette uno sconto a chi usa il codice",
  );
  check(
    /un mese di Pro gratis/i.test(pagina) && /prima mensilit./i.test(pagina),
    "e dice quello che succede davvero: un mese a chi invita, alla prima mensilità incassata",
  );

  // ── la pagina è indicizzabile e sta nella sitemap ──
  const canonical = await pg.getAttribute('link[rel="canonical"]', "href");
  check(
    (canonical ?? "").endsWith("/prezzi"),
    `ha il suo canonical, non quello della home (${canonical})`,
  );
  const sitemap = await (await pg.request.get(`${BASE_URL}/sitemap.xml`)).text();
  check(sitemap.includes("/prezzi"), "ed è nella sitemap, nello stesso rilascio della pagina");

  // ═══ «IMMAGINIA O CANVA?» ═══════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/immaginia-vs-canva`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="pagina-vs-canva"]', { timeout: 30_000 });
  const righe = await pg.locator('[data-testid="vs-riga"]').count();
  check(righe >= 8, `il confronto ha abbastanza righe per essere utile (${righe})`);
  const onesta = await pg.locator('[data-testid="vs-onesta"]').textContent();
  check(
    (onesta ?? "").includes("modelli") && (onesta ?? "").includes("stampa"),
    "DICE ANCHE COSA FA MEGLIO CANVA: una pagina in cui vinciamo su ogni riga non la crede nessuno",
  );
  const canonicalVs = await pg.getAttribute('link[rel="canonical"]', "href");
  check(
    (canonicalVs ?? "").endsWith("/immaginia-vs-canva"),
    `ha il suo canonical (${canonicalVs})`,
  );
  const sitemap2 = await (await pg.request.get(`${BASE_URL}/sitemap.xml`)).text();
  check(sitemap2.includes("/immaginia-vs-canva"), "ed e' nella sitemap");

  // ═══ IL CODICE INVITO SOPRAVVIVE ALL'ISCRIZIONE ═════════════════════════
  await pg.goto(`${BASE_URL}/sign-up?invito=ABCDEFG`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForTimeout(800);
  const ricordato = await pg.evaluate(() => localStorage.getItem("immaginia.invito"));
  check(
    (ricordato ?? "").includes("ABCDEFG"),
    `il codice si ricorda prima che l'account esista (${ricordato})`,
  );

  // Un codice storto NON si ricorda: scriverlo vorrebbe dire riprovarlo a ogni
  // caricamento della pagina, per sempre.
  await pg.evaluate(() => localStorage.removeItem("immaginia.invito"));
  await pg.goto(`${BASE_URL}/sign-up?invito=xx`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForTimeout(600);
  check(
    (await pg.evaluate(() => localStorage.getItem("immaginia.invito"))) === null,
    "un codice che non ha la forma giusta non si ricorda",
  );


  // ═══ ⚠️ SI FALLISCE IN CHIUSURA, E QUI SI MISURA (10/8) ══════════════════
  // Dal 10/8 la modalita' di vendita e' la variabile d'ambiente
  // `MODALITA_VENDITE`, letta SOLO dal server. Nei controlli automatici quella
  // variabile **non e' impostata**: questo blocco e' quindi la prova reale del
  // caso «variabile mancante», che deve comportarsi come `spente` su tutte e
  // tre le superfici — pagina prezzi, pagina d'acquisto, cassa.
  //
  // ⚠️ Le tre si controllano INSIEME di proposito. Ognuna ha la sua strada per
  // sapere se si vende (la pagina legge il server, la cassa la guardia, il
  // paywall un attributo sul `<body>`), e il difetto che conta non e' «una
  // sbaglia»: e' «una dice si' mentre le altre dicono no».
  const chiusa = await pg.request.get(`${BASE_URL}/prezzi`, { failOnStatusCode: false });
  const htmlPrezzi = await chiusa.text();
  check(
    /non ancora acquistabile/i.test(htmlPrezzi),
    "senza la variabile, /prezzi dice che non si compra",
  );
  check(
    /data-vendite="chiuse"/.test(htmlPrezzi),
    "e il `<body>` porta «chiuse», che e' cio' che legge il paywall",
  );
  const ordineChiuso = await pg.request.get(
    `${BASE_URL}/acquista?piano=pro&periodicita=mensile`,
    { failOnStatusCode: false },
  );
  const htmlOrdine = await ordineChiuso.text();
  check(
    /acquista-non-disponibile/.test(htmlOrdine) && !/acquista-riepilogo/.test(htmlOrdine),
    "e la pagina d'acquisto mostra «non disponibile», non il modulo d'ordine",
  );

  // ═══ ⚠️ LA CASSA NON SI APRE DALLA GRAFICA (10/8) ════════════════════════
  // Il buco chiuso oggi: fino a stamattina `POST /api/subscriptions/checkout`
  // **non guardava l'interruttore del lancio** — lo guardava solo la pagina
  // `/acquista`. Cioe' la protezione stava nel disegno, e una richiesta scritta
  // a mano apriva una sessione di pagamento **viva** mentre il sito dichiarava
  // «non si puo' comprare nulla».
  //
  // ⚠️ Si guarda il CORPO, non solo il numero: la rotta puo' rispondere male per
  // tanti motivi, e una prova che si accontenta di «non 200» sarebbe verde anche
  // il giorno in cui fallisse per un guasto invece che per un rifiuto.
  const senzaAccesso = await pg.request.post(`${BASE_URL}/api/subscriptions/checkout`, {
    data: {
      piano: "pro",
      periodicita: "mensile",
      obbligoDiPagare: true,
      attivazioneImmediata: false,
      lingua: "it",
    },
    failOnStatusCode: false,
  });
  const corpoSenzaAccesso = await senzaAccesso.text();
  check(
    senzaAccesso.status() === 401,
    `una richiesta anonima alla cassa riceve 401 (${senzaAccesso.status()})`,
  );
  check(
    !/stripe\.com|checkout\.stripe/.test(corpoSenzaAccesso),
    "e nella risposta non c'e' nessun indirizzo di pagamento",
  );
  // ⚠️ Il controllo positivo di quella riga qui sopra: se la rotta non esistesse
  // affatto, «niente indirizzo Stripe» sarebbe vero per il motivo sbagliato.
  const rottaInesistente = await pg.request.post(
    `${BASE_URL}/api/subscriptions/checkout-che-non-esiste`,
    { data: {}, failOnStatusCode: false },
  );
  check(
    rottaInesistente.status() === 404 && senzaAccesso.status() !== 404,
    `la rotta esiste davvero: 404 su una finta, ${senzaAccesso.status()} su quella vera`,
  );

  // ═══ LA SCHERMATA D'ORDINE (8/8) ═════════════════════════════════════════
  // ⚠️ Perche' `/dev/acquista-preview` e non `/acquista`: quest'ultima oggi
  // mostra sempre «i piani non sono ancora attivi», perche' i prezzi su Stripe
  // non esistono. Giusto cosi', ma vorrebbe dire che il modulo vero non lo
  // guarda nessuno — e su una schermata da cui dipende se un contratto e'
  // vincolante non basta averlo scritto.
  //
  // ⚠️ E si guardano i CONTRASSEGNI, non le parole: la pagina e' tradotta in 32
  // lingue, e la prima stesura di questo blocco cercava frasi inglesi su una
  // schermata che rende in italiano. E' la regola gia' scritta nel progetto —
  // «una prova non si aggancia a una parola tradotta» — e c'e' pure un
  // cancello che vieta i valori del dizionario italiano dentro le prove.
  await pg.goto(`${BASE_URL}/dev/acquista-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="pagina-acquista"]', { timeout: 30_000 });

  // Le quattro cose dell'art. 51 comma 2 devono stare LI', sopra il pulsante,
  // e non dentro un pannello da aprire: si verifica che ognuna sia presente e
  // non vuota.
  for (const [id, cosa] of [
    ["acquista-piano", "che cosa si compra"],
    ["acquista-totale", "il totale per periodo"],
    ["acquista-durata", "la durata e il rinnovo"],
    ["acquista-disdetta", "come si disdice"],
    ["acquista-vincolo", "che non c'e' durata minima"],
  ]) {
    const testo = (await pg.locator(`[data-testid="${id}"]`).innerText()).trim();
    check(testo.length > 5, `l'ordine dichiara ${cosa} (${testo.slice(0, 40)})`);
  }
  // Il totale porta la cifra vera, non un segnaposto: e' l'unica cosa che si
  // puo' cercare per contenuto senza agganciarsi a una traduzione.
  check(
    /79/.test(await pg.locator('[data-testid="acquista-totale"]').innerText()),
    "e il totale mostra la cifra, non un segnaposto",
  );

  // ⚠️ MAI PRESPUNTATE. Una casella gia' segnata non e' un consenso: e' un
  // consenso che non e' mai stato dato.
  for (const q of ["pagare", "attivazione"]) {
    check(
      !(await pg.locator(`[data-testid="acquista-spunta-${q}"]`).isChecked()),
      `la casella «${q}» nasce NON spuntata`,
    );
  }

  const bottone = pg.locator('[data-testid="acquista-ordina"]');
  check(await bottone.isDisabled(), "senza la prima spunta il pulsante d'ordine e' spento");
  await pg.locator('[data-testid="acquista-spunta-pagare"]').check();
  check(await bottone.isEnabled(), "spuntando la prima casella il pulsante si accende");
  // ⚠️ La seconda resta un'altra cosa: sono due fatti giuridici diversi, e
  // spuntare la prima non deve trascinarla.
  check(
    !(await pg.locator('[data-testid="acquista-spunta-attivazione"]').isChecked()),
    "e la seconda casella resta indipendente dalla prima",
  );

  // ═══ LA CONFERMA D'ORDINE (9/8) ═══════════════════════════════════════════
  // ⚠️ Le prove unitarie verificano che ogni voce obbligatoria ci sia. Quello
  // che non possono vedere e' se il documento si LEGGE: e' una mail lunga, con
  // dieci sezioni e un modulo di recesso dentro, e un muro di testo su una
  // ricevuta e' un documento che nessuno apre. Qui si guarda l'impaginazione
  // vera, resa dal browser, e si controlla che le due varianti — con la spunta
  // dell'attivazione immediata e senza — dicano davvero cose diverse.
  await pg.goto(`${BASE_URL}/dev/conferma-ordine-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="conferma-ordine-preview"]', { timeout: 30_000 });

  const conSpunta = await pg.locator('[data-testid="conferma-ordine-preview"]').innerText();
  // Le sezioni si vedono come sezioni, e si contano da un contrassegno stabile:
  // undici sono le voci obbligatorie dichiarate da `VOCI_OBBLIGATORIE`.
  const titoli = await pg.locator("[data-sezione]").count();
  check(titoli === 11, `la conferma mostra le sue undici sezioni separate (${titoli})`);
  // ⚠️ SENZA MAIUSCOLE/MINUSCOLE, e non e' pigrizia: i titoli delle sezioni
  // hanno `text-transform: uppercase`, e `innerText` restituisce il testo COME
  // SI VEDE. La prima stesura cercava «Modulo di recesso tipo» e trovava
  // «MODULO DI RECESSO TIPO» — rossa su una mail perfettamente corretta. E' la
  // differenza fra leggere il sorgente e leggere lo schermo: le prove unitarie
  // guardano il primo, questa guarda il secondo, e servono tutte e due.
  check(/modulo di recesso tipo/i.test(conSpunta), "il modulo di recesso ha la sua sezione");
  check(
    /Cancellare la dicitura inutile/i.test(conSpunta) &&
      /notifichiamo il recesso/i.test(conSpunta),
    "ed e' riprodotto per intero nel corpo, non descritto",
  );
  check(
    /quota proporzionale ai giorni/i.test(conSpunta),
    "con l'attivazione immediata compare l'avviso del pagamento proporzionale",
  );
  check(
    (await pg.locator('[data-testid="conferma-ordine-preview"]').getAttribute("data-allegato")) ===
      `termini-immaginia-it-${VERSIONE_TERMINI}.txt`,
    "e i Termini viaggiano come allegato, con la lingua e la versione nel nome",
  );

  // ⚠️ OGNI INDIRIZZO CHE LA MAIL NOMINA DEVE ESISTERE. La prima stesura
  // prometteva `/supporto` — in italiano, come si scriverebbe — e la rotta si
  // chiama `/support`: **404 dentro un documento contrattuale**, cioe' la
  // sezione «Reclami e assistenza» mandava la gente in un vicolo cieco. Non si
  // vede rileggendo il testo, si vede solo aprendo gli indirizzi.
  const indirizzi = [...new Set(conSpunta.match(/https:\/\/www\.immaginia\.com\/[a-z0-9/-]+/gi) ?? [])];
  check(indirizzi.length >= 2, `la conferma nomina degli indirizzi (${indirizzi.length})`);
  for (const url of indirizzi) {
    const locale = url.replace("https://www.immaginia.com", BASE_URL);
    const stato = (await pg.request.get(locale, { maxRedirects: 0 })).status();
    check(stato !== 404, `l'indirizzo ${url.replace("https://www.immaginia.com", "")} esiste (${stato})`);
  }

  // ⚠️ SU UN TELEFONO NON DEVE USCIRE DALLO SCHERMO. Il corpo della mail e'
  // largo 600px fissi: un programma di posta su un telefono lo restringe, ma la
  // pagina di anteprima no — quindi qui si misura, invece di fidarsi.
  await pg.setViewportSize({ width: 360, height: 780 });
  const largo = await pg.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  check(largo, "a 360px la conferma non sborda in orizzontale");
  await pg.setViewportSize({ width: 1280, height: 900 });

  // ⚠️ E IN TUTTE LE ALTRE LINGUE NON DEVE COMPARIRE UNA GRAFFA. Le prove
  // unitarie lo verificano su tutte e trentadue, ma solo sul testo composto:
  // qui si guarda quello che il browser RENDE davvero, che è la cosa che il
  // cliente riceve. Tre lingue con tre alfabeti e tre lunghezze di parola —
  // tedesco (parole lunghe, colonna stretta), polacco, greco (alfabeto diverso).
  // ⚠️ A 360px, cioè nel caso peggiore: è lì che una parola tedesca che non si
  // spezza sfonda la colonna, e su un telefono la mail la si legge davvero.
  await pg.setViewportSize({ width: 360, height: 780 });
  for (const [lingua, allegato] of [
    ["de", "en"],
    ["pl", "en"],
    ["el", "en"],
    ["it", "it"],
  ]) {
    await pg.goto(`${BASE_URL}/dev/conferma-ordine-preview?lingua=${lingua}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await pg.waitForSelector('[data-testid="conferma-ordine-preview"]', { timeout: 30_000 });
    const testo = await pg.locator('[data-testid="conferma-ordine-preview"]').innerText();
    const graffe = testo.match(/\{\w+\}/g);
    check(!graffe, `${lingua}: nessun segnaposto rimasto a vista${graffe ? " (" + [...new Set(graffe)].join(" ") + ")" : ""}`);
    check(
      (await pg.locator("[data-sezione]").count()) === 11,
      `${lingua}: undici sezioni anche qui`,
    );
    check(
      (await pg.locator('[data-testid="conferma-ordine-preview"]').getAttribute("data-allegato")) ===
        `termini-immaginia-${allegato}-${VERSIONE_TERMINI}.txt`,
      `${lingua}: allega i Termini in ${allegato}`,
    );
    // ⚠️ La colonna della mail è larga 600px fissi: il tedesco ha parole che
    // non si spezzano, e una parola più larga della colonna sfonda l'impaginazione
    // in ogni programma di posta. Si misura, invece di sperare.
    const sborda = await pg.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    check(!sborda, `${lingua}: a 360px non sborda in orizzontale`);
  }
  await pg.setViewportSize({ width: 1280, height: 900 });

  // ⚠️ E LA VARIANTE SENZA SPUNTA DICE IL CONTRARIO, non la stessa cosa. Con la
  // spunta si puo' trattenere la quota dei giorni usati; senza, si rimborsa
  // tutto. Se le due varianti dicessero lo stesso, una delle due sarebbe falsa.
  await pg.goto(`${BASE_URL}/dev/conferma-ordine-preview?subito=no`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="conferma-ordine-preview"]', { timeout: 30_000 });
  const senzaSpunta = await pg.locator('[data-testid="conferma-ordine-preview"]').innerText();
  check(
    /senza trattenere niente/i.test(senzaSpunta) &&
      !/quota proporzionale ai giorni/i.test(senzaSpunta),
    "senza la spunta la conferma promette il rimborso intero, e non la quota parziale",
  );
  // ⚠️ La frase che l'AGCM contesta piu' spesso non c'e' in nessuna delle due:
  // la spunta dell'art. 51 c.8 non estingue il recesso, lo rende oneroso.
  for (const [testo, quale] of [[conSpunta, "con la spunta"], [senzaSpunta, "senza la spunta"]]) {
    check(
      !/perd(i|e|uto|erai) il diritto di recesso perch/i.test(testo),
      `${quale}, la conferma non nega il diritto di recesso`,
    );
  }

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nPrezzi e invito: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nPrezzi e invito: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
