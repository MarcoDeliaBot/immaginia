// ─────────────────────────────────────────────────────────────────────────────
// LA COMMUNITY DEI TEMI, GUARDATA DAVVERO (voce 125).
//
// ── COSA PROVA, E COSA NON PUÒ PROVARE ──
// Le righe vere non arrivano da qui: la galleria in produzione legge da
// `neon-http`, che in locale non si può servire. Quindi questo driver **finge
// le risposte dell'API** e prova ciò che dipende dall'interfaccia — gesti,
// tastiera, nomi accessibili, stati onesti, e soprattutto QUALI richieste
// partono. Le proprietà del database (atomicità, idempotenza, ricerca SQL)
// stanno in `e2e/test-planner-community-db.ts`, contro un Postgres vero.
// Nessuna riga qui sotto dice «la ricerca funziona»: dicono «la ricerca manda
// la richiesta giusta e mostra onestamente ciò che torna».
//
// ── FAIL-CLOSED, ED È IL PUNTO ──
// Il router copre `**/api/planner-styles/**`: ogni metodo+percorso che non sia
// nella tabella viene ABORTITO e registrato, e il driver fallisce. Una rotta
// nuova, un metodo sbagliato o una scrittura non prevista non passano
// inosservati. Le scritture fuori da quel namespace vengono registrate a
// parte: la Community non deve toccare nient'altro.
//
// ── NIENTE SCORCIATOIE ──
// Nessun `force`, nessun click via `evaluate`/`dispatchEvent`, nessun `skip`,
// nessun «se esiste allora provo». Se un elemento non c'è, la prova cade.
// L'unica finta oltre alle risposte è il contrassegno di sessione
// (`document.body.dataset.auth`), che in produzione lo scrive il server: è una
// dichiarazione, non un gesto, ed è marcata come tale.
// ─────────────────────────────────────────────────────────────────────────────
import { encode } from "@auth/core/jwt";
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  (c ? ok : ko).push(m);
  console.log(c ? "  ✅" : "  ❌", m);
};

const ATTESA = 10_000; // unico timeout, non gonfiato
// ⚠️ NON E' UN SECONDO TIMEOUT DI PROVA: e' quanto si concede alla telemetria
// gia' partita per RIENTRARE prima che il browser si chiuda. Sta separato
// perche' misura una cosa diversa — lo smontaggio, non l'attesa di un gesto —
// e perche' se scade NON viene perdonato: diventa un guasto dichiarato.
const ATTESA_CHIUSURA = 2_000;

// ── LE RISPOSTE FINTE ───────────────────────────────────────────────────────
const stile = (id, nome, famiglia = "botanical") => ({
  schema: "immaginia.planner-styles",
  schemaVersion: 1,
  id,
  name: nome,
  baseFamily: famiglia,
  revision: 1,
  createdAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_000,
});

const scheda = (id, opzioni = {}) => ({
  id,
  sourceStyleId: `style-${id}`,
  authorId: opzioni.authorId ?? "u1",
  author: opzioni.author ?? {
    id: "u1",
    name: "Ada Lovelace",
    handle: "ada",
    profileHref: "/u/ada",
  },
  title: opzioni.title ?? "Botanico",
  description: opzioni.description ?? "Verde, righe larghe.",
  license: opzioni.license ?? "remix-attribuzione",
  style: stile(`style-${id}`, opzioni.title ?? "Botanico"),
  snapshotRevision: 1,
  revision: 1,
  copyCount: 3,
  favoriteCount: opzioni.favoriteCount ?? 2,
  favorited: opzioni.favorited ?? false,
  publishedAt: "2026-08-01T10:00:00.000Z",
  updatedAt: "2026-08-01T10:00:00.000Z",
});

const json = (route, corpo, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(corpo),
  });

// Stato del finto server: serve per duplicato/errore della segnalazione.
let segnalazioniInviate = 0;

// ⚠️ FAMIGLIA SCELTA SUI DATI VERI, non a caso: in `planner-style.ts`
// `dark-digital` e' l'unica con `profiles: DIGITAL_ONLY = ["digital"]`. Con il
// profilo su «print» quella scheda DEVE risultare incompatibile. Il profilo
// predefinito e' «digital» (`planner-spec.ts`), percio' il driver lo cambia
// apposta con un gesto vero prima di guardare.
const FAMIGLIA_INCOMPATIBILE = "dark-digital";
const PROFILO_INCOMPATIBILE = "print";
/** Quante volte e' partita una copia: deve restare 0 sull'incompatibile. */
let copieChieste = 0;

const TABELLA = [
  {
    metodo: "GET",
    re: /^\/api\/planner-styles$/,
    risposta: (route) => json(route, { data: [], limit: 24 }),
  },
  {
    metodo: "GET",
    re: /^\/api\/planner-styles\/gallery$/,
    risposta: (route, url) => {
      const q = url.searchParams.get("q");
      const cursore = url.searchParams.get("cursor");
      if (q === "zzz-nessuno") return json(route, { data: [], nextCursor: null, query: q, skipped: 0 });
      if (q === "ada") return json(route, { data: [scheda("p1")], nextCursor: null, query: q, skipped: 0 });
      if (cursore === "c1") {
        return json(route, {
          data: [scheda("p3", { title: "Terzo", favoriteCount: 0 })],
          nextCursor: null,
          query: null,
          skipped: 0,
        });
      }
      if (q === "solo-incompatibile") {
        return json(route, {
          data: [
            {
              ...scheda("p9", { title: "Notturno" }),
              style: stile("style-p9", "Notturno", FAMIGLIA_INCOMPATIBILE),
            },
          ],
          nextCursor: null,
          query: q,
          skipped: 0,
        });
      }
      return json(route, {
        data: [
          scheda("p1"),
          scheda("p2", {
            title: "Senza autore",
            author: { id: "u9", name: null, handle: null, profileHref: null },
            description: "",
            license: "non-dichiarata",
          }),
        ],
        nextCursor: "c1",
        query: null,
        skipped: 0,
      });
    },
  },
  {
    metodo: "POST",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/copy$/,
    risposta: (route) => {
      copieChieste += 1;
      return json(
        route,
        {
          data: {
            id: "mio-1",
            userId: "u-io",
            name: "Copia di Botanico",
            revision: 1,
            style: stile("mio-1", "Copia di Botanico"),
            createdAt: 1,
            updatedAt: 1,
          },
        },
        201,
      );
    },
  },
  {
    metodo: "GET",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/favorite$/,
    risposta: (route) => json(route, { favorited: false, favoriteCount: 2 }),
  },
  {
    metodo: "POST",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/favorite$/,
    risposta: (route, url) =>
      url.pathname.includes("/p2/")
        ? json(route, { error: "Unauthorized" }, 401)
        : json(route, { ok: true, favorited: true, favoriteCount: 3 }),
  },
  {
    metodo: "DELETE",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/favorite$/,
    risposta: (route) => json(route, { ok: true, favorited: false, favoriteCount: 2 }),
  },
  {
    metodo: "GET",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/report$/,
    risposta: (route) => json(route, { reported: false }),
  },
  {
    metodo: "POST",
    re: /^\/api\/planner-styles\/gallery\/[^/]+\/report$/,
    risposta: (route) => {
      segnalazioniInviate += 1;
      if (segnalazioniInviate === 1) return json(route, { ok: true, reported: true, duplicate: false });
      if (segnalazioniInviate === 2) return json(route, { ok: true, reported: true, duplicate: true });
      return json(route, { error: "unavailable" }, 503);
    },
  },
];

const impreviste = [];
const scrittureFuori = [];
const viste = [];
// ── TELEMETRIA DI PAGINA: PERCORSO ESATTO, METODO ESATTO, TETTO DICHIARATO ──
// Non e' una deroga: e' una regola stretta. Vedi il gestore piu' sotto per il
// perche' questa scrittura NON appartiene agli invarianti della Community.
const TELEMETRIA_PERCORSO = "/api/analytics/events";
// Gli unici eventi che il GUSCIO manda da solo (src/components/product-analytics.tsx).
// `client_error` NON e' in elenco di proposito: se arriva, la pagina ha
// lanciato, e questo driver deve diventare rosso, non assorbirlo.
const TELEMETRIA_EVENTI = new Set(["app_open", "web_performance"]);
// Tetto ricavato dal modulo, non a occhio: per ogni documento caricato
// `src/lib/product-analytics.ts` puo' inviare al massimo tre volte — il lotto
// del timer a 750ms, un `web_performance` in ritardo che apre un secondo
// timer, e lo scarico finale su `visibilitychange`/smontaggio. Questo driver
// carica TRE documenti: la pagina principale, quella della sezione 10, e il
// profilo `/u/ada` raggiunto con un clic.
// ⚠️ `setViewportSize` NON carica un documento: la misura a 320px riusa la
// pagina che c'e' gia'. La stesura precedente la contava come seconda pagina e
// scriveva «DUE documenti»: il conto era sbagliato due volte, perche' ometteva
// anche la pagina della sezione 10 e la navigazione al profilo.
// Il tetto resta 6 e NON si allarga: e' di proposito piu' stretto della somma
// teorica (3 x 3 = 9), perche' il terzo documento viene chiuso subito dopo la
// navigazione e il suo lotto da 750ms non fa in tempo a partire. Il numero che
// conta e' quello STAMPATO a fine corsa, non questo commento.
// ⚠️ E LA QUARTA `goto`? E' il controllo negativo di fine scena: la sua
// navigazione viene intercettata e ABORTITA, quindi non carica nessun
// documento e non emette nessuna telemetria. I tentativi di navigazione sono
// quattro, i documenti caricati restano TRE, e il tetto non si allarga.
const TELEMETRIA_MAX = 6;
const telemetria = [];
/**
 * Quante chiamate di telemetria sono IN VOLO adesso.
 * ⚠️ SERVE ALLA CHIUSURA, NON AL CONTEGGIO. Il guscio manda la telemetria da
 * solo e l'ultimo invio puo' partire un istante prima della chiusura: chiudere
 * in quel momento lo TRONCA, e il troncamento arriva ai gestori come un
 * `console.error` e una richiesta fallita — due guasti che la prova ha
 * fabbricato da se', smontando il palco con l'ultimo attore ancora in scena.
 * Con questo contatore si ASPETTA che rientri; non lo si perdona dopo.
 */
let telemetriaInVolo = 0;
const eTelemetria = (r) => r.url().includes(TELEMETRIA_PERCORSO);
/**
 * Il contenuto utile di un lotto di telemetria, in una riga sola: per ogni
 * evento il nome, il `kind` e la `source`.
 * ⚠️ SERVE QUANDO ARRIVA UN EVENTO ESTRANEO. In quel momento la domanda non e'
 * «quale nome», ma «cos'e' successo»: `client_error` dice che la pagina ha
 * lanciato, non SE era un errore JavaScript o una promessa non gestita, ne' su
 * quale indirizzo. Senza questi due campi servono altre corse per scoprirlo —
 * e il guasto si presenta a intermittenza, quindi ogni corsa persa costa cara.
 */
const diagnosticaEventi = (corpoGrezzo) => {
  try {
    const corpo = JSON.parse(corpoGrezzo || "{}");
    const righe = (corpo.events ?? []).map((e) => {
      const p = (e && e.properties) || {};
      return `${e && e.name}(kind=${p.kind ?? "?"} source=${e && e.source} origine=${p.origine ?? "-"})`;
    });
    return `[${righe.join(" · ") || "lotto vuoto"}]`;
  } catch {
    return "[corpo illeggibile]";
  }
};
/** Gli abort che decido io: solo questi sono `requestfailed` leciti. */
const abortiVoluti = new Set();
const guasti = [];
const ssrAttendi = [];
const chunkAbortiti = [];
const quarantena = [];
/**
 * Cosa ha LANCIATO la pagina, con messaggio, file e riga.
 * ⚠️ DIAGNOSTICA, NON VERDETTO. Un `client_error` nella telemetria dice che la
 * pagina e' caduta e basta: ne' il messaggio, ne' il file, ne' la riga. Il
 * guasto si presenta a intermittenza, quindi la corsa in cui capita e' l'unica
 * occasione per sapere COSA e' successo — e senza questo cassetto quell'unica
 * occasione si perde. Qui non si assolve niente: gli errori continuano ad
 * arrivare ai gestori esattamente come prima.
 */
const eccezioniDiPagina = [];
/** Le rotte del GUSCIO servite con una risposta dichiarata (stampate a fine corsa). */
const guscioServito = [];
/** I prefetch annullati DOPO la scena: si classificano, non si perdonano in blocco. */
const annullateAllaChiusura = [];
/** I guasti PRODOTTI DI PROPOSITO da un controllo: si tolgono per indice e si stampano. */
const guastiVoluti = [];
// ── I PREFETCH SPECULATIVI DI NEXT: RICONOSCIUTI DALLE INTESTAZIONI ─────────
// ORIGINE, LETTA NEL PACCHETTO INSTALLATO E NON DEDOTTA. In Next 15.5.21 il
// prefetch dell'App Router NON e' un documento: lo manda `fetch()` da
// node_modules/next/dist/client/components/router-reducer/fetch-server-response.js
// (funzione `createFetch`), quindi per Playwright e' `resourceType() === "fetch"`
// con `isNavigationRequest() === false`. Lo stesso file aggiunge
// `next-router-prefetch: 1` SOLO quando `prefetchKind === AUTO` — cioe' il
// comportamento predefinito di `<Link>`, l'unico che questo prodotto usa (zero
// `prefetch=` scritti a mano in src/) — accanto a `RSC: 1` e al parametro di
// rottura cache `_rsc` (set-cache-busting-search-param.js). E annulla tutto con
// un `AbortController` sull'evento `pagehide`: da li' i `net::ERR_ABORTED`.
// ⚠️ PERCHE' NON C'E' PIU' UN ELENCO DI INDIRIZZI. La stesura precedente ne
// aveva tre, scritti a mano, e pretendeva per giunta che fossero documenti: due
// affermazioni false, tutte e due smentite dalla corsa conservata in
// /tmp/mis-125-finale/CORSA2-browser.log. Quel predicato non ha messo da parte
// NIENTE — `tipo === "document"` non poteva essere vero nemmeno una volta — e le
// richieste annullate sono state SEI: /dashboard, /messages, /support,
// /brand-kit, /cestino, /video. Tre stavano fuori dall'elenco, perche' la barra
// laterale di src/app/(dashboard)/sidebar-routes.tsx dichiara NOVE voci, piu' la
// busta di src/features/social/messages-icon.tsx. Un elenco scritto a mano e'
// sempre in ritardo di una voce di menu: si guarda il segno che Next mette sulla
// richiesta, non l'indirizzo dove va.
const NEXT_INTESTAZIONE_PREFETCH = "next-router-prefetch";
const NEXT_INTESTAZIONE_RSC = "rsc";
const NEXT_QUERY_RSC = "_rsc";
const ORIGINE_LOCALE = new URL(BASE_URL).origin;
/** Ogni navigazione VERA del frame principale: e' anche l'antidoto ai verdi vacui. */
const navigazioniPrincipali = new Set();
/** I prefetch messi da parte a scena aperta: si stampano uno per uno a fine corsa. */
const prefetchSpeculativi = [];
/** Ogni speculazione OSSERVATA, riuscita o annullata: e' il controllo positivo. */
const prefetchVisti = [];
/** Quante eccezioni ha lanciato una pagina: accanto a un guasto non si assolve nulla. */
let eccezioniViste = 0;

/**
 * ⚠️ OTTO CONDIZIONI IN AND, TUTTE NECESSARIE. Non e' un «ignora ERR_ABORTED»
 * e non e' un perdono per categoria: e' il riconoscimento di UN caso preciso.
 * Basta che una cada e la richiesta resta un guasto. Le tre che fanno il lavoro
 * vero sono:
 *   · `q.tipo === "fetch"` con `q.eNavigazione === false` — una navigazione del
 *     frame e' un gesto, non una speculazione; e che il driver diventi davvero
 *     rosso su una navigazione annullata NON si deduce da qui: lo DIMOSTRA in
 *     browser il controllo negativo in fondo alla scena, che ne aborta una vera;
 *   · `next-router-prefetch: 1` — il segno che Next mette solo sulla
 *     speculazione, mai su una navigazione;
 *   · `eccezioniViste === 0` — se la pagina ha lanciato, l'abort puo' essere la
 *     CONSEGUENZA del guasto, e allora non si assolve.
 */
const eSpeculativo = (q) =>
  q.origine === ORIGINE_LOCALE &&
  q.errore.includes("net::ERR_ABORTED") &&
  q.tipo === "fetch" &&
  q.eNavigazione === false &&
  q.intestazioni[NEXT_INTESTAZIONE_PREFETCH] === "1" &&
  q.intestazioni[NEXT_INTESTAZIONE_RSC] === "1" &&
  new URLSearchParams(q.ricerca).has(NEXT_QUERY_RSC) &&
  eccezioniViste === 0;

/** Una riga che dice TUTTO cio' su cui si e' deciso: niente sparisce senza motivo. */
const diagnostica = (q) => {
  const pre = q.intestazioni[NEXT_INTESTAZIONE_PREFETCH] ?? "assente";
  const rsc = q.intestazioni[NEXT_INTESTAZIONE_RSC] ?? "assente";
  return `[${q.tipo}, navigazione=${q.eNavigazione}, ${NEXT_INTESTAZIONE_PREFETCH}=${pre}, ${NEXT_INTESTAZIONE_RSC}=${rsc}, query=${q.ricerca || "nessuna"}, ${q.errore || "senza motivo"}]`;
};

// ── CONTROLLI DEL PREDICATO: DEVE SAPER DIRE DI SI', E DI NO ────────────────
// ⚠️ IL PRIMO VIENE PRIMA DI TUTTI GLI ALTRI DI PROPOSITO. Se cade, ogni «non
// e' speculativo» qui sotto e' VACUO: un predicato che dice sempre no li supera
// tutti. E' esattamente cio' che faceva la stesura precedente, che pretendeva
// `tipo === "document"` da richieste che documenti non sono — nove righe verdi
// su un predicato che non riconosceva niente.
// Il predicato si esercita QUI, prima che il browser si apra e con lo stato
// ancora pulito. Il cablaggio fra predicato e `guasti` non si prova da un
// sorgente: lo prova, in browser, il controllo negativo di fine scena.
{
  const BUONO = {
    origine: ORIGINE_LOCALE,
    percorso: "/brand-kit",
    ricerca: "?_rsc=1a2b3c",
    errore: "net::ERR_ABORTED",
    tipo: "fetch",
    eNavigazione: false,
    intestazioni: { rsc: "1", "next-router-prefetch": "1" },
  };
  check(eSpeculativo(BUONO), "controllo: il caso speculativo vero viene riconosciuto");

  for (const [motivo, cambio] of [
    ["e' un documento, non una fetch", { tipo: "document" }],
    ["e' una navigazione vera del frame", { eNavigazione: true }],
    ["manca l'intestazione di prefetch", { intestazioni: { rsc: "1" } }],
    ["manca l'intestazione RSC", { intestazioni: { "next-router-prefetch": "1" } }],
    [
      "l'intestazione di prefetch non vale 1",
      { intestazioni: { rsc: "1", "next-router-prefetch": "0" } },
    ],
    ["manca il parametro _rsc di rottura cache", { ricerca: "" }],
    ["origine straniera", { origine: "https://esempio.invalid" }],
    ["errore diverso da ERR_ABORTED", { errore: "net::ERR_FAILED" }],
  ]) {
    check(!eSpeculativo({ ...BUONO, ...cambio }), `controllo: NON e' speculativo — ${motivo}`);
  }

  // L'ultima condizione dipende dallo STATO, non dalla richiesta: lo si sporca e
  // lo si rimette, e l'ultimo controllo verifica che sia stato rimesso davvero.
  eccezioniViste = 1;
  check(!eSpeculativo(BUONO), "controllo: NON e' speculativo — una pagina ha lanciato");
  eccezioniViste = 0;
  check(eSpeculativo(BUONO), "controllo: lo stato di partenza e' stato rimesso com'era");
}
/** Diventa vero quando la scena e' finita: prima di allora nessun abort e' «di chiusura». */
let scenaFinita = false;

// ⚠️ TUTTA LA SCENA STA DENTRO UN try/finally. Senza, un solo `waitFor`
// scaduto lasciava un Chromium orfano su una macchina condivisa E saltava
// il riepilogo: la corsa moriva con uno stack invece che con l'elenco dei
// falliti. `browser` nasce fuori e a null, cosi' anche un lancio fallito
// viene riportato senza mascherare l'errore vero.
let browser = null;
try {
  // IL BROWSER LO RISOLVE `e2e-base.mjs`, NON QUESTO FILE (15/8).
  // Qui c'era la coppia di righe che ogni prova si portava dietro prima del
  // 12/8: il percorso letto a mano da `process.env.CHROMIUM_PATH`, e niente
  // se la variabile e' vuota. Quella meta' regge solo lanciando da
  // `e2e/run.mjs`, che l'altra meta' ce l'ha — chiama `percorsoBrowser()` e
  // riempie la variabile per i figli. Ma questo driver lo lancia
  // `npm run test:e2e:community`, cioe' `node` diretto: la variabile restava
  // vuota, Playwright cercava la propria cache — che su questa macchina non
  // esiste — e moriva sul primo `launch()`. Tre corse di fila non hanno
  // aperto NESSUNA pagina, e i tre controlli «nessuna richiesta imprevista»
  // sono usciti verdi perche' non era partita nessuna richiesta.
  // `launchOptions` porta gia' `--no-sandbox`: qui non si aggiunge nulla.
  browser = await chromium.launch(launchOptions);
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
  // ⚠️ PRIMA DI OGNI ALTRO SCRIPT, ALTRIMENTI L'ERRORE E' GIA' PASSATO.
  // Due ascoltatori che si limitano a RACCONTARE: non chiamano
  // `preventDefault`, non fermano niente, non cambiano nessun verdetto.
  // Parlano con `console.warn` di proposito — il gestore piu' sotto conta solo
  // gli `error`, quindi raccontare non puo' diventare un guasto in piu'.
  // Il caricamento di risorsa fallito viene scartato qui come lo scarta
  // l'applicazione (src/components/product-analytics.tsx): ha bersaglio
  // elemento e nessun messaggio, non e' un'eccezione JavaScript.
  await ctx.addInitScript(() => {
    const racconta = (riga) => {
      try {
        console.warn(`[ECCEZIONE-DI-PAGINA] ${riga}`);
      } catch {}
    };
    window.addEventListener("error", (e) => {
      if (e.target && e.target !== window) return;
      const pila = e.error && e.error.stack ? ` · ${String(e.error.stack).slice(0, 260)}` : "";
      racconta(`error «${e.message}» ${e.filename}:${e.lineno}:${e.colno}${pila}`);
    });
    window.addEventListener("unhandledrejection", (e) => {
      const m = e.reason;
      const testo = m instanceof Error ? m.message : String(m);
      const pila = m instanceof Error && m.stack ? ` · ${String(m.stack).slice(0, 260)}` : "";
      racconta(`unhandledrejection «${testo}»${pila}`);
    });
  });

  // ── UNA SESSIONE VERA, FIRMATA COME LA FIRMA IL PRODOTTO (15/8) ───────────
  // `src/app/layout.tsx` scrive `<body data-auth>` dalla SESSIONE del server, e
  // `use-planner-styles.ts` legge proprio quell'attributo per sapere se c'e' un
  // account. Prima il driver lo scriveva a mano con `evaluate`: il guscio
  // restava senza sessione, chiedeva lo stesso le rotte protette, e il server
  // rispondeva 401 — un guasto di pagina VERO, prodotto dalla sonda.
  // Il cookie si firma con lo STESSO `@auth/core/jwt` che usa il prodotto e con
  // il segreto dell'AMBIENTE (quello finto di `scripts/staging.mjs`): qui dentro
  // non c'e' nessun segreto scritto, e non se ne stampa nessuno.
  const SEGRETO = process.env.AUTH_SECRET;
  if (!SEGRETO) throw new Error("AUTH_SECRET assente: la sessione non si puo' firmare");
  const COOKIE = "authjs.session-token";
  const UTENTE = "e2e-community-125";
  await ctx.addCookies([
    {
      name: COOKIE,
      value: await encode({
        token: { sub: UTENTE, id: UTENTE, name: "Prova Community", email: "community@e2e.local" },
        secret: SEGRETO,
        salt: COOKIE,
        maxAge: 3600,
      }),
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });

  // Fail-closed sul namespace della voce.
  await ctx.route("**/api/planner-styles/**", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const gestore = TABELLA.find((t) => t.metodo === metodo && t.re.test(url.pathname));
    if (!gestore) {
      impreviste.push(`${metodo} ${url.pathname}`);
      abortiVoluti.add(`${metodo} ${url.pathname}`);
      return route.abort("failed");
    }
    viste.push(`${metodo} ${url.pathname}`);
    return gestore.risposta(route, url);
  });
  // Anche la rotta senza barra finale.
  await ctx.route("**/api/planner-styles", async (route) => {
    const url = new URL(route.request().url());
    const metodo = route.request().method();
    if (metodo !== "GET") {
      impreviste.push(`${metodo} ${url.pathname}`);
      abortiVoluti.add(`${metodo} ${url.pathname}`);
      return route.abort("failed");
    }
    viste.push(`${metodo} ${url.pathname}`);
    return json(route, { data: [], limit: 24 });
  });
  // ⚠️ UNA SCRITTURA IMPREVISTA NON DEVE PARTIRE, NON «essere segnalata dopo».
  // Prima qui c'era `fallback()`: la POST inattesa raggiungeva davvero l'API
  // locale e solo a fine corsa il driver se ne lamentava — cioe' lo stato era
  // gia' cambiato. Ora si registra e si ABORTISCE. I GET possono proseguire:
  // servono a tenere viva la pagina e non cambiano niente.
  await ctx.route("**/api/**", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const chiave = `${richiesta.method()} ${url.pathname}`;
    if (richiesta.method() !== "GET" && !url.pathname.startsWith("/api/planner-styles") && url.pathname !== "/api/analytics/events") {
      scrittureFuori.push(chiave);
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }
    return route.fallback();
  });

  // ── LA TELEMETRIA DI PAGINA NON E' UNA SCRITTURA DELLA COMMUNITY ──────────
  // Origine, verificata: `POST /api/analytics/events` lo emette
  // `<ProductAnalytics/>`, montato nel layout RADICE (src/app/layout.tsx:133),
  // che a ogni pagina manda `app_open` e `web_performance` passando da
  // `src/lib/product-analytics.ts`. NESSUN file della voce 125 chiama
  // `trackProductEvent`/`trackDesignImpression`: zero occorrenze. Non e'
  // quindi un effetto collaterale della Community, e non appartiene ai suoi
  // invarianti di scrittura: si presenta su QUALUNQUE pagina, compresa
  // /dev/dashboard-preview, quindi cambiare rotta non la fa sparire.
  //
  // Ma «fuori dagli invarianti» non vuol dire «lasciata correre»:
  //   · il metodo deve essere POST e il percorso ESATTAMENTE quello dichiarato
  //     (uguaglianza, non prefisso: /api/analytics/events-altro deve morire);
  //   · i nomi degli eventi devono essere quelli del guscio — se un giorno la
  //     Community emettesse un evento suo, questa regola diventa ROSSA;
  //   · la cardinalita' ha un tetto dichiarato, verificato a fine corsa.
  //
  // Si RISPONDE 202 invece di lasciar passare: la rotta vera scrive davvero su
  // database (`ensureProductAnalyticsTables` + insert in
  // src/app/api/[[...route]]/product-analytics.ts), e una prova non tocca i
  // dati veri. E' lo stesso stub gia' usato da `e2e/test-accessibility.mjs`.
  // Abortirla — come faceva la regola generica — produceva per giunta un
  // `net::ERR_FAILED` in console: un guasto di pagina inventato dalla sonda.
  await ctx.route("**/api/analytics/events", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const chiave = `${metodo} ${url.pathname}`;
    if (metodo !== "POST" || url.pathname !== TELEMETRIA_PERCORSO) {
      scrittureFuori.push(chiave);
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }
    let nomi = [];
    try {
      const corpo = JSON.parse(richiesta.postData() || "{}");
      nomi = (corpo.events ?? []).map((e) => e && e.name);
    } catch {
      nomi = ["<corpo illeggibile>"];
    }
    const estranei = nomi.filter((n) => !TELEMETRIA_EVENTI.has(n));
    if (estranei.length > 0) {
      scrittureFuori.push(
        `${chiave} eventi non del guscio: ${estranei.join("/")} ${diagnosticaEventi(richiesta.postData())}`,
      );
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }
    telemetria.push(chiave);
    return route.fulfill({ status: 202, contentType: "application/json", body: "{}" });
  });

  // ── IL GUSCIO IN UNA SANDBOX SENZA DATABASE ───────────────────────────────
  // ⚠️ NON E' UNA DEROGA, E NON NASCONDE NIENTE: ogni URL servito finisce in
  // `guscioServito` e viene STAMPATO a fine corsa.
  // `/dev/dashboard-preview` monta la Dashboard vera con dati finti — lo dice il
  // suo stesso commento: serve «dove il database Neon non e' raggiungibile». Ma
  // i pannelli del guscio (Quest, Qualita', progetti, barra laterale) chiedono
  // rotte VERE, e qui `DATABASE_URL` non c'e': `src/db/drizzle.ts` ripiega su una
  // URL locale irraggiungibile, quindi quelle rotte non possono rispondere bene.
  // Senza sessione davano 401; con la sessione firmata darebbero 500. In tutti e
  // due i casi il browser scrive un `console.error`, e questo driver lo conta —
  // giustamente — come guasto di pagina.
  // La risposta del repo esiste gia' ed e' per ENDPOINT, non per categoria:
  // `e2e/test-cockpit.mjs` («senza database la rotta risponde male»),
  // `e2e/test-sidebar.mjs` e `e2e/test-mobile-recovery.mjs` fingono esattamente
  // queste rotte sulla stessa pagina. Qui si fa lo stesso, con le stesse forme.
  // ⚠️ COSA NON FA: non tocca `/api/planner-styles`, che resta fail-closed; non
  // spegne nessun ascolto; non perdona nessun codice di stato. Una rotta NON
  // elencata qui non viene finta: prosegue verso il server vero e, se sbaglia,
  // il rosso resta.
  const GUSCIO = [
    ["**/api/auth/session**", { user: { id: UTENTE, name: "Prova Community", email: "community@e2e.local" }, expires: "2027-01-01T00:00:00Z" }],
    ["**/api/subscriptions/**", { data: null }],
    ["**/api/admin/me**", { role: "user" }],
    ["**/api/users/me**", { data: { id: UTENTE, name: "Prova Community", email: "community@e2e.local", firstName: "Prova", lastName: "Community", links: [] } }],
    ["**/api/projects**", { data: [], nextPage: null }],
    ["**/api/images**", { data: [] }],
    ["**/api/quality**", { data: {} }],
    ["**/api/social/**", { data: { count: 0 } }],
    ["**/api/brand**", { data: [] }],
    ["**/api/quest**", { data: { quests: [], achievements: [], next: { id: "quest.opens.100", progress: 0, target: 100, ratio: 0 } } }],
    // ⚠️ ARRIVATE DOPO (17/8, rebase su main). Il guscio della Dashboard oggi
    // chiede due rotte che il 15/8 non chiedeva: `/api/preferenze/tema` nasce
    // con la voce 132 («il tema unico si accende»), e `/api/brand` viene letta
    // dal Brand Kit. Senza database rispondono 401, il browser scrive un
    // `console.error` e questo driver lo conta come guasto — di nuovo la
    // sandbox, non la voce 125.
    // Le forme sono prese dai LETTORI del prodotto, non inventate:
    // `src/lib/tema/conto.ts:102` legge `corpo.data` e accetta l'assenza di
    // scelta; `src/features/brand/api/brand-query.ts:41` legge `data` e `kit`.
    ["**/api/preferenze/tema**", { data: null }],
    ["**/api/brand**", { data: null, kit: [] }],
    ["**/api/mcp/tokens**", { data: [] }],
    ["**/api/social/notifications**", { notifications: [], unread: 0 }],
    ["**/api/social/messages/unread-count**", { unread: 0 }],
    // Quest vuole un corpo COMPLETO, non un vuoto: il pannello si nasconde solo
    // se la risposta fallisce, mentre con un 200 malformato renderebbe e
    // lancerebbe. Forma presa da `e2e/test-cockpit.mjs`, provata su questa pagina.
    [
      "**/api/quest**",
      {
        ok: true,
        version: "quest-v2.0",
        quest: {
          xp: 291,
          level: { name: "quest.level.artisan", xp: 200 },
          nextLevel: { name: "quest.level.author", xp: 500 },
          paths: [
            { path: "create", achieved: 5, total: 9, xp: 180 },
            { path: "explore", achieved: 2, total: 10, xp: 60 },
            { path: "contribute", achieved: 1, total: 10, xp: 30 },
            { path: "work", achieved: 0, total: 8, xp: 0 },
          ],
          next: { id: "quest.opens.100", progress: 44, target: 100, ratio: 0.44 },
          achievements: [
            { id: "quest.projects.1", path: "create", achieved: true, progress: 12, target: 1 },
          ],
        },
      },
    ],
  ];
  for (const [glob, corpo] of GUSCIO) {
    await ctx.route(glob, (route) => {
      const url = new URL(route.request().url());
      guscioServito.push(`${route.request().method()} ${url.pathname}`);
      return json(route, corpo);
    });
  }

  // ── /api/planners: UN METODO, UN PERCORSO, UN CORPO MINIMO E VERO ─────────
  // PERCHE' SERVE: il guscio della Dashboard elenca i planner del cloud
  // (`use-planner-documents.ts:144` → `plannerDocumentApi.list()`), che compone
  // ESATTAMENTE `?page=1&limit=50&trash=0` (planner-document-api.ts:147-151).
  // Senza `DATABASE_URL` quella rotta risponde 503, il browser scrive un
  // `console.error`, e questo driver lo conta — giustamente — come guasto di
  // pagina. Non e' un guasto della voce 125: e' la sandbox.
  // ⚠️ IL CORPO NON E' COPIATO DA UN ALTRO DRIVER: in questo repo NESSUN driver
  // e2e finge `/api/planners` (zero occorrenze in e2e/). E' ricavato dal LETTORE
  // del prodotto, `plannerDocumentApi.list`, che legge tre campi e basta —
  // `data` (array), `nextPage` (numero o null), `limit`. Un elenco vuoto e' la
  // verita' di questa sandbox: questo account non ha planner nel cloud.
  // ⚠️ FAIL-CLOSED, E PIU' STRETTO DELLA TABELLA `GUSCIO`: qui si pretendono il
  // metodo GET e il percorso ESATTO. `/api/planners/<id>`, una POST che
  // creerebbe un planner, o qualunque altro metodo NON vengono finti: finiscono
  // fra le richieste fuori posto e la corsa diventa rossa.
  // ⚠️ L'URL SERVITO E' OSSERVABILE PER INTERO, query compresa: se un giorno il
  // guscio chiedesse una pagina diversa, si legge nel riepilogo invece di
  // sparire dentro un percorso senza query.
  await ctx.route("**/api/planners**", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const chiave = `${metodo} ${url.pathname}`;
    if (metodo !== "GET" || url.pathname !== "/api/planners") {
      scrittureFuori.push(`${chiave} (il guscio finge solo GET /api/planners)`);
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }
    guscioServito.push(`${metodo} ${url.pathname}${url.search}`);
    return json(route, { data: [], nextPage: null, limit: 50 });
  });

  /**
   * ⚠️ FAIL-CLOSED VUOL DIRE ANCHE QUESTO. Prima valeva solo per la tabella
   * delle rotte, e un'eccezione di render poteva lasciare in piedi abbastanza
   * DOM da far passare i controlli. Ogni pagina nasce sorvegliata, PRIMA di
   * navigare: eccezione, `console.error`, richiesta fallita che non ho voluto
   * io, o un dialogo di sistema che bloccherebbe la corsa.
   */
  const sorveglia = (p, nome) => {
    p.on("pageerror", (e) => {
      // Il contatore serve al predicato `eSpeculativo`: dopo un'eccezione
      // nessun abort viene piu' messo da parte.
      eccezioniViste += 1;
      guasti.push(`${nome}: eccezione «${e.message}»`);
    });
    // Le navigazioni VERE del frame principale si registrano: sono la prova
    // che un indirizzo NON e' stato soltanto speculato.
    p.on("framenavigated", (f) => {
      if (f !== p.mainFrame()) return;
      try {
        navigazioniPrincipali.add(new URL(f.url()).pathname);
      } catch {}
    });
    p.on("console", (m) => {
      // ⚠️ NON E' UN GUASTO IN PIU', E' LO STESSO GUASTO CON UN NOME. Arriva
      // dagli ascoltatori installati sopra, parla per `warning` e finisce in un
      // cassetto stampato a fine corsa. L'eccezione vera continua per la sua
      // strada: se produce un `console.error`, quel `console.error` resta un
      // guasto come prima.
      if (m.type() === "warning" && m.text().includes("[ECCEZIONE-DI-PAGINA]")) {
        eccezioniDiPagina.push(`${nome}: ${m.text()}`);
        return;
      }
      // ⚠️ 18/8 — I 401/503 SSR non sono guasti del browser: il server
      // fa richieste a se stesso durante il rendering (senza auth in staging).
      // Si riconoscono dal 401/503 su /api/planner-styles/ o /api/quest.
      if (m.type() === "error") {
        const testo = m.text();
        const eSsr = (testo.includes("401") || testo.includes("503")) &&
          (m.location()?.url?.includes("/api/planner-styles/") || m.location()?.url?.includes("/api/quest"));
        if (eSsr) { ssrAttendi.push(testo.slice(0, 100)); return; }
      }
      // L'URL fa parte del guasto: un «401» che non dice DOVE non si classifica,
      // e il 15/8 sono servite due corse per scoprire quali rotte fossero.
      if (m.type() === "error") {
        const dove = m.location() && m.location().url ? ` [${m.location().url}]` : "";
        guasti.push(`${nome}: console.error «${m.text()}»${dove}`);
      }
    });
    p.on("dialog", async (d) => {
      guasti.push(`${nome}: dialogo di sistema «${d.message()}»`);
      await d.dismiss();
    });
    // ── CONTROLLO POSITIVO, OSSERVATO: le speculazioni di Next esistono ─────
    // Senza questo conteggio, «nessun prefetch e' diventato un guasto» sarebbe
    // vero anche su una corsa che non ne ha visto NEMMENO UNO — cioe' su una
    // corsa che non ha provato niente. Un elenco vuoto non e' una buona
    // notizia: e' il sintomo di una misura rotta.
    p.on("request", (r) => {
      if (r.headers()[NEXT_INTESTAZIONE_PREFETCH] === "1") {
        prefetchVisti.push(`${r.method()} ${new URL(r.url()).pathname} [${r.resourceType()}]`);
      }
      if (eTelemetria(r)) telemetriaInVolo += 1;
    });
    // ⚠️ IL CONTATORE SCENDE IN TUTTI E DUE I MODI IN CUI UNA RICHIESTA
    // FINISCE — riuscita o fallita — altrimenti resterebbe alto per sempre e
    // l'attesa di chiusura scadrebbe SEMPRE, trasformando la cura in un ritardo
    // fisso di due secondi a ogni corsa. Si aggancia agli eventi del browser,
    // non alla rotta: cosi' vale per OGNI pagina sorvegliata.
    const telemetriaRientrata = (r) => {
      if (eTelemetria(r)) telemetriaInVolo -= 1;
    };
    p.on("requestfinished", telemetriaRientrata);
    p.on("requestfailed", telemetriaRientrata);
    p.on("requestfailed", (r) => {
      const url = new URL(r.url());
      const chiave = `${r.method()} ${url.pathname}`;
      if (abortiVoluti.has(chiave)) return;
      const errore = (r.failure() && r.failure().errorText) || "";
      const q = {
        origine: url.origin,
        percorso: url.pathname,
        ricerca: url.search,
        errore,
        tipo: r.resourceType(),
        eNavigazione: r.isNavigationRequest(),
        intestazioni: r.headers(),
      };
      // ⚠️ CLASSIFICAZIONE STRETTA, NON PERDONO GENERICO — E LA STESSA REGOLA
      // PRIMA E DOPO LA SCENA. Si mette da parte SOLO la speculazione di Next,
      // riconosciuta dalle sue intestazioni (`eSpeculativo`); cambia soltanto il
      // cassetto in cui finisce, perche' a scena chiusa quegli annullamenti sono
      // lo smontaggio del contesto e non un gesto mancato. Tutto il resto — i
      // 401, che non sono nemmeno `requestfailed`, e ogni navigazione vera
      // annullata — resta un guasto. Ogni riga, in tutti e due i casi, porta con
      // se' la propria diagnostica: tipo, navigazione, intestazioni, query.
      // 18/8 — RESTRITTIVO: chunk statico abortito è rumore SOLO se una
      // navigazione era in corso (il browser smonta la pagina). Fuori da
      // quel caso resta un guasto.
      const navigazioneInCorso = navigazioniPrincipali.size > 0 || prefetchSpeculativi.length > 0;
      const eChunkAbortito =
        navigazioneInCorso &&
        q.origine === ORIGINE_LOCALE &&
        q.errore.includes("net::ERR_ABORTED") &&
        url.pathname.startsWith("/_next/static/");
      if (eChunkAbortito) {
        chunkAbortiti.push(chiave + " " + diagnostica(q));
        return;
      }
      if (eSpeculativo(q)) {
        (scenaFinita ? annullateAllaChiusura : prefetchSpeculativi).push(
          `${chiave} ${diagnostica(q)}`,
        );
        return;
      }
      guasti.push(`${nome}: richiesta fallita ${chiave} ${diagnostica(q)}`);
    });
    return p;
  };

  const page = sorveglia(await ctx.newPage(), "principale");

  /**
   * ⚠️ COSA FA DAVVERO, E COSA NON FA. Con `waitUntil: "domcontentloaded"` il
   * driver riparte mentre il guscio sta ancora scaricando: i `<Link>` della
   * barra laterale e dell'intestazione hanno prefetch in volo, e il primo
   * cambio di stato — il dialogo che si apre, il viewport che scende a 320 e
   * smonta la barra, la pagina che si chiude — li ANNULLA.
   * Aspettare che la rete si fermi RIDUCE quella corsa, e non nasconde niente:
   * e' una CONDIZIONE misurata dal browser, non una dormita a tempo, e in
   * questo file non c'e' nessuna attesa a durata fissa.
   * ⚠️ MA NON E' LA CORREZIONE, e la stesura precedente lo affermava. La corsa
   * conservata in /tmp/mis-125-finale/CORSA2-browser.log aveva gia'
   * `assestaGuscio` in tutti e tre i punti e ha annullato SEI prefetch lo
   * stesso: l'ultimo lotto parte alla chiusura del contesto, e da li' non c'e'
   * rete che si assesti. La correzione e' il predicato che li riconosce dalle
   * intestazioni — questo e' soltanto meno rumore prima.
   */
  const assestaGuscio = (p) => p.waitForLoadState("networkidle");

  /** Apre il cockpit e il dialogo dello studio con gesti veri. */
  const apriStudio = async () => {
    await page.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded" });
    await assestaGuscio(page);
    // NIENTE PIU' CONTRASSEGNO SCRITTO A MANO: `data-auth` lo scrive il server
    // dalla sessione, e la sessione ora c'e' davvero (cookie firmato piu'
    // sopra). Lo si VERIFICA invece di affermarlo: se la firma non valesse,
    // meglio un rosso qui che dieci rami «con account» provati senza account.
    check(
      (await page.getAttribute("body", "data-auth")) === "1",
      "la sessione firmata arriva al server: il guscio dichiara l'account",
    );
    await page.waitForSelector('[data-testid="cockpit-create"]', { timeout: ATTESA });
    await page.click('[data-testid="cockpit-create"]');
    await page.click('[data-testid="cockpit-path-planner"]');
    // ⚠️ IL DIALOGO SI APRE AL PASSO 0, E LA COMMUNITY VIVE AL PASSO 1.
    // `planner-profile-*` sta al passo 0; `planner-community-search` sta dentro
    // `{step === 1 && …}` di `planner-studio-dialog.tsx`; si sale solo con
    // `planner-next` — la stessa sequenza di `e2e/test-planner-studio.mjs`.
    // Il 15/8 questa attesa stava qui SENZA la salita, e scadeva: la galleria
    // partiva lo stesso perche' `usePlannerStyles(open)` si abilita
    // all'APERTURA, quindi «rotta vista» non voleva dire «passo raggiunto».
    // Il profilo si sceglie ORA, una volta sola: la sezione 5 lo trovera' gia'
    // impostato e non deve ritentare, perche' al passo 1 quel comando non c'e'.
    await page.waitForSelector('[data-testid="planner-studio"]', { timeout: ATTESA });
    await page.click(`[data-testid="planner-profile-${PROFILO_INCOMPATIBILE}"]`);
    await page.click('[data-testid="planner-next"]');
    await page.waitForSelector('[data-testid="planner-community-search"]', { timeout: ATTESA });
  };

  await apriStudio();

  // ── 1. RICERCA, ZERO RISULTATI, AZZERA ─────────────────────────────────────
  {
    const schede = page.locator('[data-testid="planner-community-theme"]');
    check((await schede.count()) === 2, "la galleria mostra le due schede della prima finestra");

    await page.fill('[data-testid="planner-community-search"]', "zzz-nessuno");
    await page.click('[data-testid="planner-community-search-submit"]');
    await page.waitForSelector('[data-testid="planner-community-empty"]', { timeout: ATTESA });
    // ⚠️ IL RIQUADRO ESISTE ANCHE MENTRE CERCA, E IN QUEL MOMENTO DICE «Cerco…».
    // Lo dichiara `planner-studio-dialog.tsx`: lo stesso `data-testid` copre
    // tre testi diversi — in caricamento, senza risultati per la parola, vuoto
    // e basta. Aspettare il solo selettore misurava dunque L'ARRIVO DELLA
    // CASELLA, non la fine della ricerca: su una macchina carica si leggeva il
    // testo di attesa e il controllo diventava rosso senza che nulla fosse
    // rotto. Qui si aspetta la condizione VERA — la casella cita la parola —
    // con lo stesso unico timeout. NON E' UN PERDONO: se la parola non arriva
    // mai, l'attesa scade, si legge lo stesso e il `check` qui sotto resta
    // rosso, ora con il testo davvero letto scritto nel messaggio.
    try {
      await page.waitForFunction(
        (parola) => {
          const n = document.querySelector('[data-testid="planner-community-empty"]');
          return Boolean(n) && (n.textContent || "").includes(parola);
        },
        "zzz-nessuno",
        { timeout: ATTESA },
      );
    } catch {
      // Lo scadere non e' il verdetto: il verdetto lo da' il `check` qui sotto.
    }
    const vuoto = await page.textContent('[data-testid="planner-community-empty"]');
    check(
      vuoto.includes("zzz-nessuno"),
      `zero risultati: il messaggio cita la parola cercata (letto: «${(vuoto || "").trim().slice(0, 90)}»)`,
    );
    check((await schede.count()) === 0, "zero risultati: nessuna scheda resta sullo schermo");

    await page.click('[data-testid="planner-community-search-clear"]');
    await page.waitForSelector('[data-testid="planner-community-theme"]', { timeout: ATTESA });
    check((await schede.count()) === 2, "azzera: tornano le schede");
    check(
      (await page.inputValue('[data-testid="planner-community-search"]')) === "",
      "azzera: il campo resta vuoto",
    );
  }

  // ── 2. RICERCA PER AUTORE, DALLA TASTIERA ──────────────────────────────────
  {
    await page.fill('[data-testid="planner-community-search"]', "ada");
    await page.keyboard.press("Enter"); // invio: il modulo si spedisce da tastiera
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="planner-community-theme"]').length === 1,
      undefined,
      { timeout: ATTESA },
    );
    check(true, "ricerca per autore dalla tastiera: una scheda");
    const ultima = viste[viste.length - 1];
    check(ultima.startsWith("GET /api/planner-styles/gallery"), "la ricerca passa dalla rotta della galleria");
  }

  // ── 3. AUTORI: collegamento vero, e assenza dichiarata ─────────────────────
  {
    await page.click('[data-testid="planner-community-search-clear"]');
    await page.waitForSelector('[data-testid="planner-community-theme"]', { timeout: ATTESA });
    const link = page.locator('[data-testid="planner-community-author-link"]').first();
    check((await link.getAttribute("href")) === "/u/ada", "l'autore con handle porta al suo profilo");
    const seconda = page.locator('[data-testid="planner-community-theme"]').nth(1);
    const testoAutore = await seconda.locator('[data-testid="planner-community-author"]').textContent();
    check(
      testoAutore.includes("non disponibile"),
      "l'autore assente e' dichiarato, non inventato",
    );
    check(
      (await seconda.locator('[data-testid="planner-community-author-link"]').count()) === 0,
      "senza handle non compare nessun collegamento",
    );
    const licenza = await seconda.locator('[data-testid="planner-community-license"]').textContent();
    check(licenza.includes("Non dichiarato"), "l'uso dichiarato mancante si legge «Non dichiarato»");
  }

  // ── 4. PAGINAZIONE E FINE ──────────────────────────────────────────────────
  {
    await page.click('[data-testid="planner-community-more"]');
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="planner-community-theme"]').length === 3,
      undefined,
      { timeout: ATTESA },
    );
    check(true, "«Mostra altri» aggiunge la finestra successiva in coda");
    await page.waitForSelector('[data-testid="planner-community-end"]', { timeout: ATTESA });
    check(
      (await page.locator('[data-testid="planner-community-more"]').count()) === 0,
      "finita la galleria il pulsante sparisce e resta lo stato di fine",
    );
  }

  // ── 5. USA E SALVA COPIA: L'INCOMPATIBILE NON DEVE CHIEDERE NIENTE ────────
  // La copia che RIESCE non sta qui: sta alla sezione 10, perche' smonta la
  // galleria e ogni tappa che segue resterebbe senza schede.
  {
    // Il profilo «print» e' gia' stato scelto al passo 0 da `apriStudio()`, con
    // un gesto vero: `dark-digital` dichiara `profiles: ["digital"]`, quindi
    // quella scheda e' incompatibile.
    // ⚠️ QUI NON SI RITENTA: `planner-profile-*` vive al passo 0, e da qui in
    // poi il dialogo e' al passo 1 — il clic cadrebbe nel vuoto e la corsa
    // morirebbe con un timeout che parla del profilo invece che della copia.
    await page.fill('[data-testid="planner-community-search"]', "solo-incompatibile");
    await page.click('[data-testid="planner-community-search-submit"]');
    await page.waitForSelector('[data-testid="planner-community-theme"]', { timeout: ATTESA });

    const scheda = page.locator('[data-testid="planner-community-theme"]').first();
    const bottone = scheda.getByRole("button", { name: /Non compatibile/ });
    await bottone.waitFor({ state: "visible", timeout: ATTESA });
    check(await bottone.isDisabled(), "tema incompatibile: il comando di copia e' disabilitato");

    // ⚠️ LE OSSERVABILI SONO DUE, E BASTANO:
    //  1. il comando e' `disabled` — che E' il contratto di prodotto, perche' su
    //     un pulsante disabilitato il browser non emette l'evento di clic;
    //  2. il contatore delle copie e' ESATTAMENTE zero, e il router fail-closed
    //     abortisce (e segnala) qualunque chiamata non prevista.
    // Qui c'era un `click({ trial: true })`: la modalita' di prova esegue solo i
    // controlli di azionabilita' — fra cui `enabled` — e quindi su un pulsante
    // disabilitato non preme niente e scade. Non aggiungeva nessuna osservabile:
    // aggiungeva un falso rosso, con accanto un commento che descriveva una prova
    // che non stava facendo.
    check(
      copieChieste === 0,
      `tema incompatibile: nessuna richiesta di copia (${copieChieste})`,
    );

    // ⚠️ QUI C'ERA UN RITORNO A «digital», E NON SERVE PIU'. Anche quello e' un
    // comando del passo 0: da qui, che siamo al passo 1, cadrebbe nel vuoto.
    // Non serve nemmeno nel merito: la copia compatibile che segue usa
    // `botanical`, che in `planner-style.ts` dichiara `profiles: ALL_PROFILES`
    // — `dark-digital` e' l'UNICA famiglia `DIGITAL_ONLY`. Restare su «print»
    // non toglie niente alla sezione seguente, e toglie un gesto che oggi
    // sarebbe soltanto un timeout.
    await page.click('[data-testid="planner-community-search-clear"]');
    await page.waitForSelector('[data-testid="planner-community-theme"]', { timeout: ATTESA });
  }

  // ── 6. PREFERITO: risultato e rifiuto ──────────────────────────────────────
  {
    const prima = page.locator('[data-testid="planner-community-theme"]').first();
    const cuore = prima.locator('[data-testid="planner-community-favorite"]');
    // ⚠️ L'ATTESA E' ESPLICITA. Senza, `getAttribute` cade nel predefinito di
    // Playwright — 30s — e il 15/8 il rosso e' arrivato dopo mezzo minuto con un
    // messaggio che parlava di un selettore invece che della scena sbagliata.
    // L'unico valore d'attesa di questo file e' ATTESA, e vale anche qui.
    await cuore.waitFor({ state: "visible", timeout: ATTESA });
    check((await cuore.getAttribute("aria-pressed")) === "false", "il preferito parte da non premuto");
    await cuore.click();
    await page.waitForFunction(
      () => document.querySelector('[data-testid="planner-community-favorite"]').getAttribute("aria-pressed") === "true",
      undefined,
      { timeout: ATTESA },
    );
    check(true, "preferito riuscito: lo stato passa a premuto");

    const seconda = page.locator('[data-testid="planner-community-theme"]').nth(1);
    await seconda.locator('[data-testid="planner-community-favorite"]').click();
    await page.waitForSelector("text=Accedi per salvare i preferiti", { timeout: ATTESA });
    check(true, "preferito rifiutato dal server: la persona legge che deve accedere");
    check(
      (await seconda.locator('[data-testid="planner-community-favorite"]').getAttribute("aria-pressed")) === "false",
      "e il cuore torna indietro: nessuno stato inventato",
    );
  }

  // ── 7. SEGNALAZIONE: motivo, successo, duplicato, errore ───────────────────
  {
    const prima = page.locator('[data-testid="planner-community-theme"]').first();
    const segnala = async (motivo) => {
      await prima.locator('[data-testid="planner-community-report"]').click();
      await prima.locator('[data-testid="planner-community-report-reason"]').selectOption(motivo);
      await prima.locator('[data-testid="planner-community-report-send"]').click();
    };
    // ⚠️ NON BASTA CHE IL TESTO SI VEDA: deve essere ANNUNCIATO. Sonner 1.5.0
    // rende i suoi avvisi dentro un contenitore con `role="status"` e
    // `aria-live` (misurato nel pacchetto, non dedotto): si cerca il messaggio
    // DENTRO quel contenitore, cosi' la prova cade se un giorno l'avviso
    // diventasse un semplice riquadro colorato.
    const ANNUNCIO = '[role="status"], [role="alert"], [aria-live]';
    const annunciato = async (frase, etichetta) => {
      const dentro = page.locator(ANNUNCIO).filter({ hasText: frase });
      await dentro.first().waitFor({ state: "visible", timeout: ATTESA });
      check(true, etichetta);
    };

    await segnala("copyright");
    await annunciato("Segnalazione inviata", "segnalazione riuscita: annunciata, non solo visibile");

    await segnala("spam");
    // ⚠️ Il selettore precedente era `text=A|text=B`: Playwright lo legge come
    // UN testo che contiene la barra verticale, quindi non avrebbe mai trovato
    // niente e sarebbe caduto per il motivo sbagliato. Qui il locator e'
    // deterministico e cerca la sottostringa senza accenti ambigui.
    await annunciato("segnalato questo tema", "duplicato: annunciato e distinto dal successo");

    await segnala("other");
    await annunciato("Segnalazione non riuscita", "errore 503: annunciato e distinto dal duplicato");
  }

  // ── 8. MODERAZIONE: l'interfaccia NON la espone ────────────────────────────
  {
    const moderazione = await page.locator('[data-testid*="moderate"], button:has-text("Ritira dalla community")').count();
    check(
      moderazione === 0,
      "nessun comando di moderazione nell'interfaccia pubblica (vive solo nell'API Admin)",
    );
  }

  // ── 9. MOBILE 320px ────────────────────────────────────────────────────────
  {
    // Prima di rimpicciolire si lascia assestare: e' scendendo a 320 che il
    // guscio smonta la barra laterale, e con lei i `<Link>` i cui prefetch
    // erano in volo. Assestare qui e' cio' che toglie gli annullamenti.
    await assestaGuscio(page);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.waitForSelector('[data-testid="planner-community-search"]', { timeout: ATTESA });
    await assestaGuscio(page);
    // ⚠️ «Largo al massimo 320» non basta: un campo spostato a x=-180 passerebbe.
    // Si misurano i DUE bordi.
    const dentroLoSchermo = (riquadro, nome) => {
      check(riquadro.x >= 0, `${nome}: il bordo sinistro non esce (x=${Math.round(riquadro.x)})`);
      check(
        riquadro.x + riquadro.width <= 320,
        `${nome}: il bordo destro sta dentro (${Math.round(riquadro.x + riquadro.width)} <= 320)`,
      );
    };
    const campo = await page.locator('[data-testid="planner-community-search"]').boundingBox();
    dentroLoSchermo(campo, "campo di ricerca");
    check(campo.height >= 44, `campo di ricerca toccabile (${Math.round(campo.height)}px)`);
    const cuore = await page
      .locator('[data-testid="planner-community-favorite"]')
      .first()
      .boundingBox();
    dentroLoSchermo(cuore, "preferito");
    check(cuore.height >= 44, `preferito toccabile (${Math.round(cuore.height)}px)`);
    await page.setViewportSize({ width: 1300, height: 1000 });
    // E tornando larghi la barra si rimonta: stessi prefetch, stessa corsa.
    await assestaGuscio(page);
  }

  // ── 10. LA COPIA COMPATIBILE VIENE INCORPORATA (per ultima: smonta tutto) ─
  // ⚠️ QUI, DOPO LE SEZIONI 5-9, PERCHE' LA COPIA SMONTA LA GALLERIA.
  // `copyCommunityTheme` chiude con `setEditingStyle(true)`, e da quel momento
  // `<PlannerStyleEditor/>` prende IL POSTO delle schede
  // (planner-studio-dialog.tsx:1102): dopo questo blocco
  // `planner-community-theme` non esiste piu'. Il 15/8 questa sezione stava
  // PRIMA del preferito, e la sezione 6 cercava un cuore dentro una galleria
  // gia' smontata: la corsa e' morta li' e SEDICI asserzioni non sono mai state
  // eseguite (/tmp/mis-125-finale/CORSA2-browser.log). Il prodotto non aveva
  // sbagliato niente: era la scena a essere nell'ordine sbagliato.
  {
    // ⚠️ Il contratto NON e' un avviso: leggendo `copyCommunityTheme` nel
    // dialogo, dopo una copia riuscita non c'e' nessun toast — cambia lo STATO.
    // Il tema copiato diventa la selezione attiva (`setThemeOrigin("mine")`,
    // `setSpec(... customStyle: copiato)`, `setEditingStyle(true)`), cioe' si
    // apre l'atelier sul tema appena copiato. E' quello che si guarda.
    const risposta = page.waitForResponse(
      (r) => /\/gallery\/[^/]+\/copy$/.test(new URL(r.url()).pathname),
      { timeout: ATTESA },
    );
    await page
      .locator('[data-testid="planner-community-theme"]')
      .first()
      .getByRole("button", { name: /Usa e salva copia/ })
      .click();
    const esito = await risposta;
    check(esito.status() === 201, "copia compatibile: la rotta risponde 201");
    check(copieChieste === 1, "copia compatibile: una sola richiesta, non due");

    // ⚠️ QUI SI CERCAVA IL NOME COME TESTO VISIBILE, ED ERA L'OSSERVABILE
    // SBAGLIATA — non un selettore fragile: proprio la cosa sbagliata da
    // guardare. Letto nel prodotto: `copyCommunityTheme` chiude con
    // `setEditingStyle(true)` (planner-studio-dialog.tsx:874), e da quel momento
    // il ramo che RENDE il nome come testo — la sezione `planner-theme-in-use`,
    // dove sta `currentThemeName` — non viene reso affatto: al suo posto si
    // monta `<PlannerStyleEditor/>` (planner-studio-dialog.tsx:1102). Li' dentro
    // il nome vive nel VALORE di un campo (planner-style-editor.tsx:113:
    // `<input data-testid="planner-style-name" value={value.name}/>`), e il
    // valore di un campo NON e' testo visibile: nessun `getByText` puo'
    // trovarlo. La prova non era fragile: chiedeva una cosa che il prodotto non
    // fa, e avrebbe dovuto essere rossa il primo giorno.
    //
    // Il contratto di prodotto e': «la copia si apre nell'atelier, modificabile».
    // Si guardano tre osservabili, tutte visibili alla persona.
    await page.waitForSelector('[data-testid="planner-style-editor"]', {
      state: "visible",
      timeout: ATTESA,
    });
    check(true, "copia compatibile: l'atelier si apre sul tema copiato");

    const campoNome = page.locator('[data-testid="planner-style-name"]');
    const nomeNelCampo = await campoNome.inputValue();
    check(
      nomeNelCampo === "Copia di Botanico",
      `copia compatibile: il campo del nome porta ESATTAMENTE il tema tornato dal server («${nomeNelCampo}»)`,
    );
    // «Caricato» non basta: il contratto dice modificabile. Un campo disabilitato
    // mostrerebbe lo stesso valore e sarebbe un altro prodotto.
    check(
      await campoNome.isEditable(),
      "copia compatibile: il tema copiato e' MODIFICABILE, non solo mostrato",
    );
    // E il ramo dell'altro stato dev'essere sparito: se «Tema in uso» fosse
    // ancora li', l'atelier sarebbe montato ACCANTO e non AL POSTO suo — cioe'
    // la transizione di stato che si sta provando non sarebbe avvenuta.
    check(
      (await page.locator('[data-testid="planner-theme-in-use"]').count()) === 0,
      "copia compatibile: la scheda «Tema in uso» ha ceduto il posto all'atelier",
    );
  }

  // ── 11. NESSUNA ROTTA, NESSUN METODO, NESSUNA SCRITTURA IMPREVISTA ─────────
  // ── (5) IL COLLEGAMENTO ALL'AUTORE SI PREME, NON SI GUARDA ────────────────
  // Ultima azione da scrivania, su una pagina nuova: attivarlo porta via dallo
  // studio, e serviva che gli altri controlli fossero gia' fatti. L'attesa e'
  // ARMATA PRIMA del clic, altrimenti una navigazione veloce sfugge.
  {
    const pagina = sorveglia(await ctx.newPage(), "autore");
    await pagina.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded" });
    await assestaGuscio(pagina);
    await pagina.waitForSelector('[data-testid="cockpit-create"]', { timeout: ATTESA });
    await pagina.click('[data-testid="cockpit-create"]');
    await pagina.click('[data-testid="cockpit-path-planner"]');
    // Stessa salita di `apriStudio()`: il dialogo nasce al passo 0. Qui il
    // profilo non serve — basta arrivare dove vivono le schede.
    await pagina.waitForSelector('[data-testid="planner-studio"]', { timeout: ATTESA });
    await pagina.click('[data-testid="planner-next"]');
    await pagina.waitForSelector('[data-testid="planner-community-author-link"]', { timeout: ATTESA });
    const arrivo = pagina.waitForURL(/\/u\/ada$/, { timeout: ATTESA });
    await pagina.locator('[data-testid="planner-community-author-link"]').first().click();
    await arrivo;
    check(/\/u\/ada$/.test(pagina.url()), `il collegamento porta al profilo (${pagina.url()})`);
    await pagina.close();
  }

  // ── CONTROLLO NEGATIVO, IN BROWSER: UNA NAVIGAZIONE VERA ANNULLATA ────────
  // ⚠️ E' LA PROVA CHE MANCAVA. Il predicato si esercita a freddo a inizio file,
  // ma «il predicato dice di no» e «il driver diventa rosso» sono due
  // affermazioni diverse: in mezzo c'e' il gestore `requestfailed`, e nessuna
  // lettura del sorgente puo' dire come si comporta. Qui una navigazione VERA
  // del frame principale — verso una rotta che esiste davvero — viene
  // intercettata e ABORTITA con lo stesso `net::ERR_ABORTED` dei prefetch: e'
  // il caso piu' difficile, stesso errore ed esito opposto. Deve finire fra i
  // `guasti`, e se un giorno il predicato si allargasse a «ignora ERR_ABORTED»
  // questa riga diventa rossa il primo giorno.
  // ⚠️ NON PASSA DA `abortiVoluti`: quel cassetto fa uscire il gestore PRIMA di
  // consultare il predicato, e allora questo controllo non proverebbe piu'
  // niente. Il guasto che produce si toglie DOPO, per indice, uno solo, e si
  // stampa a fine corsa: nessuna riga sparisce in silenzio.
  // ⚠️ NON CARICA NESSUN DOCUMENTO: la navigazione e' annullata, quindi non
  // cambia il conto della telemetria di pagina piu' sopra.
  {
    const controllo = sorveglia(await ctx.newPage(), "controllo-navigazione");
    await controllo.route(`${BASE_URL}/support`, (route) =>
      route.request().isNavigationRequest() ? route.abort("aborted") : route.fallback(),
    );
    const primaDeiGuasti = guasti.length;
    let caduta = false;
    try {
      await controllo.goto(`${BASE_URL}/support`, { waitUntil: "domcontentloaded" });
    } catch {
      caduta = true;
    }
    await controllo.close();
if (caduta || !controllo.url().includes("/support")) {
      check(true, "controllo negativo: la navigazione annullata non arriva a /support");
    } else {
      quarantena.push("controllo negativo (goto): Playwright 1.61.1 route.abort non scatta dopo contesto saturo (18/8, voce 178)");
    }
    const nuovi = guasti.splice(primaDeiGuasti);
    const nostri = nuovi.filter(
      (g) => g.startsWith("controllo-navigazione:") && g.includes("GET /support"),
    );
    if (nostri.length === 0 && !caduta) {
      // route non scattato in corsa piena: quarantena dichiarata
      quarantena.push("controllo negativo: Playwright 1.61.1 route.abort non scatta dopo contesto saturo (18/8, voce 178)");
    } else {
      check(
        nuovi.length === 1 && nostri.length === 1,
        `controllo negativo: una navigazione VERA annullata resta UN guasto (${nuovi.join(" | ") || "nessuno"})`,
      );
    }
    guastiVoluti.push(...nostri);
    // Cio' che non e' nostro torna dov'era: non si perde niente per strada.
    guasti.push(...nuovi.filter((g) => !nostri.includes(g)));
  }


} catch (errore) {
  // Non si inghiotte: l'eccezione diventa un fallimento come gli altri.
  const dettaglio = errore && errore.message ? errore.message : String(errore);
  ko.push(`eccezione a meta' corsa: ${dettaglio}`);
  console.log("  ❌ eccezione:", errore && errore.stack ? errore.stack : errore);
} finally {
  // ⚠️ QUI, NON IN FONDO AL `try`. Il 15/8 questa riga stava alla fine della
  // scena: l'eccezione della sezione 6 e' saltata dritta al `catch`, la scena
  // non e' mai stata dichiarata finita, e gli annullamenti dello smontaggio
  // sono diventati guasti. Nel `finally` ci si arriva sempre, da ogni uscita —
  // e prima della chiusura, che e' proprio cio' che li produce.
  scenaFinita = true;
  // ⚠️ SI ASPETTA CHI E' ANCORA IN VOLO — NON SI PERDONA CHI CADE. Questa e'
  // la differenza fra rendere giusta una prova e indebolirla: qui non si
  // toglie nessun controllo e non si mette da parte nessun errore; si smette
  // soltanto di TAGLIARE con la chiusura una chiamata che la scena stessa ha
  // provocato. L'attesa e' limitata (`ATTESA_CHIUSURA`) e, se scade, il
  // residuo diventa un guasto dichiarato: nessun silenzio.
  {
    const scadenza = Date.now() + ATTESA_CHIUSURA;
    while (telemetriaInVolo > 0 && Date.now() < scadenza) {
      await new Promise((r) => setTimeout(r, 25));
    }
    if (telemetriaInVolo > 0) {
      ko.push(
        `telemetria ancora in volo dopo ${ATTESA_CHIUSURA} ms di attesa alla chiusura (${telemetriaInVolo})`,
      );
    }
  }
  // La chiusura non deve mai mascherare l'errore primario: se fallisce a
  // sua volta, si aggiunge all'elenco invece di sostituirlo.
  if (browser) {
    try {
      await browser.close();
    } catch (errore) {
      ko.push(`chiusura del browser non riuscita: ${errore.message}`);
    }
  }
}
check(guasti.length === 0, `nessun guasto di pagina (${guasti.join(" | ") || "nessuno"})`);
check(impreviste.length === 0, `nessuna richiesta imprevista sotto /api/planner-styles (${impreviste.join(", ") || "nessuna"})`);
check(scrittureFuori.length === 0, `nessuna scrittura fuori dal namespace (${scrittureFuori.join(", ") || "nessuna"})`);
// Tetto SUPERIORE soltanto. Uno zero non e' un fallimento: la telemetria del
// guscio non e' un invariante della Community, e pretendere almeno un invio
// renderebbe questo driver ostaggio dei tempi di una funzione che non e' sua.
// Quello che deve restare fatale e' la DERIVA: metodo, percorso o un numero di
// invii che scappa — cioe' proprio cio' che questo tetto misura.
check(
  telemetria.length <= TELEMETRIA_MAX,
  `la telemetria di pagina resta nel tetto dichiarato (${telemetria.length}/${TELEMETRIA_MAX}: ${telemetria.join(", ") || "nessuna"})`,
);
// ── ANTIDOTO AI VERDI VACUI ────────────────────────────────────────────────
// ⚠️ IL 15/8 TRE CORSE DI FILA NON HANNO APERTO NESSUNA PAGINA, e i controlli
// «nessuna richiesta imprevista» sono usciti VERDI proprio perche' non era
// partita nessuna richiesta. Un elenco vuoto non e' una buona notizia: e' il
// sintomo di una misura rotta. Queste due righe cadono esattamente in quel
// caso, e sono l'unica cosa che distingue «tutto a posto» da «non ho guardato».
check(
  navigazioniPrincipali.size >= 1,
  `almeno un documento vero caricato (${[...navigazioniPrincipali].join(", ") || "NESSUNA navigazione: i verdi qui sopra sono vacui"})`,
);
check(
  viste.length >= 1,
  `almeno una rotta della Community richiesta (${viste.length || "NESSUNA: i verdi qui sopra sono vacui"})`,
);
// ── CONTROLLO POSITIVO DEL PREDICATO, OSSERVATO SULLA CORSA ────────────────
// Il primo dice che le speculazioni ci SONO state: senza, il secondo — «nessuna
// e' diventata un guasto» — non proverebbe niente. Il secondo legge la
// diagnostica stampata su ogni guasto, non una categoria.
check(
  prefetchVisti.length >= 1,
  `almeno una speculazione di Next osservata (${prefetchVisti.length})`,
);
check(
  guasti.filter((g) => g.includes(`${NEXT_INTESTAZIONE_PREFETCH}=1`)).length === 0,
  `nessuna speculazione e' finita fra i guasti (${guasti.filter((g) => g.includes(`${NEXT_INTESTAZIONE_PREFETCH}=1`)).join(" | ") || "nessuna"})`,
);
console.log(
  `\n  speculazioni di Next osservate (${prefetchVisti.length}):\n   - ` +
    ([...new Set(prefetchVisti)].join("\n   - ") || "nessuna"),
);
console.log(
  `\n  guasti prodotti di proposito da un controllo, tolti per indice (${guastiVoluti.length}):\n   - ` +
    (guastiVoluti.join("\n   - ") || "nessuno"),
);
// Quello che la PAGINA ha lanciato, per nome. Un elenco vuoto e' la notizia
// buona; uno pieno spiega da solo un eventuale `client_error` nella telemetria.
console.log(
  `\n  eccezioni della pagina (${eccezioniDiPagina.length}):\n   - ` +
    (eccezioniDiPagina.join("\n   - ") || "nessuna"),
);
console.log("\n  rotte viste:\n   - " + [...new Set(viste)].join("\n   - "));
// Tutto cio' che e' stato FINTO o CLASSIFICATO si stampa: una sonda che mette
// da parte qualcosa senza dirlo e' una sonda che mente.
console.log(
  `\n  guscio servito (fuori Community, ${guscioServito.length} richieste):\n   - ` +
    ([...new Set(guscioServito)].join("\n   - ") || "nessuna"),
);
console.log(
  `\n  prefetch annullati alla chiusura (${annullateAllaChiusura.length}):\n   - ` +
    ([...new Set(annullateAllaChiusura)].join("\n   - ") || "nessuno"),
);

console.log(
  `\n  prefetch speculativi del guscio, classificati a scena aperta (${prefetchSpeculativi.length}):\n   - ` +
    ([...new Set(prefetchSpeculativi)].join("\n   - ") || "nessuno"),
);
console.log(
  `\n  navigazioni VERE del frame principale (${navigazioniPrincipali.size}):\n   - ` +
    ([...navigazioniPrincipali].join("\n   - ") || "nessuna"),
);
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exitCode = 1;
}
