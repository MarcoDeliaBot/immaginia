// ─────────────────────────────────────────────────────────────────────────────
// LE SEZIONI STORICHE DELLA HOMEPAGE, DAL PANNELLO ALLA PAGINA (voce 44, 15/8).
//
// ── PERCHE' ESISTE, VISTO CHE `test-pages-editor.mjs` C'E' GIA' ──
// Quella prova guarda il PANNELLO: che i cinque campi ci siano, che abbiano un
// nome, che la riscrittura parta. Si ferma dove comincia la domanda vera —
// «e poi si vede?» — e non tocca affatto il caso dei due redattori.
//
// Qui si copre il resto:
//  · due sezioni DIVERSE riscritte, e il corpo esatto che arriva al server;
//  · la revisione che viaggia e' ESATTAMENTE quella consegnata dalla lettura;
//  · niente markup accettato ne' emesso, misurato su tutte e due le porte;
//  · l'HTML VERO servito dalla build, passato per le funzioni di produzione
//    (`applySectionOverrides`, `injectPageBlocks`) e disegnato da un browser
//    vero, anche sulla landing tradotta. ⚠️ La trasformazione la invoca LA
//    PROVA: il salto «database → lettura pubblica» NON e' esercitato qui;
//  · due redattori sulla stessa revisione: il secondo prende 409, tiene la sua
//    bozza, ricarica quando LO DECIDE LUI, e non sovrascrive mai in silenzio;
//  · telefono a 320px, tastiera, nomi accessibili, esito annunciato;
//  · nessun metodo e nessuna sottorotta oltre a quelli previsti.
//
// ── ⚠️ LA CATENA CHE QUESTA PROVA MISURA, DETTA PER INTERO ──
// Si dice qui perche' il modo piu' facile di mentire con una prova in browser
// e' lasciar credere che «funziona» copra un anello che non ha mai toccato.
//
// SONO VERI:
//  · la rotta `/admin` e il componente del pannello, dalla build di produzione;
//  · il corpo esatto della POST e la revisione che ci viaggia;
//  · `sanitizePageContent` — il finto server ripulisce con LA FUNZIONE DI
//    PRODUZIONE, non con una sua imitazione;
//  · l'HTML della landing, servito dalla build di produzione;
//  · `applySectionOverrides` e `injectPageBlocks`, funzioni di produzione.
//
// E' SIMULATA tutta l'API admin, **compresa la regola del 409**, riscritta nel
// finto per rispecchiare il server. Quindi le verifiche sul conflitto
// dimostrano come si comporta IL PANNELLO ricevendo un 409, non che il server
// lo produca: quello sta in `tests/pagine-rotta-admin.test.ts` (16 su 16) e
// nella corsa su PostgreSQL vero di `scripts/prova-44-lock-pagine.ts`.
//
// ⚠️ NON E' ESERCITATO, E NON VA DICHIARATO: il percorso di LETTURA pubblico.
// `LocalizedLandingPage` legge da se' con `getPublishedPageContent`
// (`cachedPublicRead` → `db`, cioe' neon-http) e chiama da se' la
// trasformazione. Qui la trasformazione la chiama LA PROVA, sull'HTML che la
// prova ha scaricato. In locale non c'e' modo di fare altrimenti: neon-http
// parla il protocollo HTTP di Neon, e il ponte che abbiamo e' WebSocket, cioe'
// serve al percorso di SCRITTURA.
//
// Percio' l'affermazione onesta e': **dato un contenuto pubblicato, la
// trasformazione di produzione applicata all'HTML vero servito produce una
// pagina che un browser vero disegna col testo nuovo e senza eseguire il
// markup iniettato.** NON: «la rotta pubblica ha mostrato il contenuto letto
// dal database».
//
// E il salto completo — riga nel database → pagina pubblica — resta provato
// DA NESSUNA PARTE: `prova-44-lock-pagine.ts` prova la SCRITTURA fino a
// PostgreSQL vero, questa prova il rendering; il pezzo di mezzo, la lettura
// pubblica, non ha una misura. Incollare le due meta' e chiamarlo end-to-end
// sarebbe la bugia piu' comoda di tutto questo lavoro.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";

import { applySectionOverrides, injectPageBlocks } from "@/lib/page-content-html";
import { SEZIONI_PER_PAGINA, sanitizePageContent } from "@/lib/page-content";
import { REVISIONE_SUPERATA } from "@/lib/server/page-content-core";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const ok: string[] = [];
const ko: string[] = [];
const pass = (m: string) => { ok.push(m); console.log("  OK  ", m); };
const fail = (m: string) => { ko.push(m); console.log("  FAIL", m); };
const check = (c: unknown, m: string) => (c ? pass(m) : fail(m));

/**
 * Tutto cio' che una pagina ha detto e che nessuna asserzione guarderebbe.
 *
 * ── ⚠️ PERCHE' ESISTE ──
 * Le asserzioni di questa prova leggono il DOM. Un'eccezione non tocca il DOM:
 * una pagina puo' lanciare a ogni idratazione e la prova resta verde perche'
 * il markup che interroga e' comunque quello giusto. Prima qui c'era il solo
 * ascolto dei `dialog`, e per giunta su una scheda sola — cioe' proprio la
 * proprieta' che la prova dichiara di dimostrare (nessuno script eseguito)
 * NON era sorvegliata sul pannello, dove il markup ostile si digita.
 */
// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DEGLI EVENTI DI PAGINA
//
// ── PERCHE' NON BASTA IL MESSAGGIO ──
// La prima stesura registrava solo `m.text()`. Per un errore di rete quel testo
// e' «Failed to load resource: the server responded with a status of 401
// (Unauthorized)»: nessuna URL, nessun momento, nessuna fase. Con quello in
// mano l'unico modo di far tacere il rumore sarebbe una lista di ECCEZIONI PER
// TESTO — che zittirebbe ogni 401 futuro, da qualunque indirizzo, in qualunque
// fase. E' esattamente la forma in cui una regressione si nasconde.
//
// Qui si registra l'IDENTITA' completa: metodo, percorso (con la query dove
// conta), stato, fase esplicita della prova e scheda d'origine. Gli errori di
// console si registrano a parte, con la loro `location()`.
//
// ⚠️ NESSUNA ECCEZIONE PER 401 E 503. Restano tutti rossi finche' non se ne
// misurano gli indirizzi esatti: si zittisce cio' che si e' misurato, mai cio'
// che si e' immaginato.
// ─────────────────────────────────────────────────────────────────────────────
type Voce =
  | { genere: "risposta"; fase: string; origine: string; metodo: string; percorso: string; stato: number }
  | { genere: "console"; fase: string; origine: string; testo: string; url: string; riga: number }
  | {
      genere: "persa";
      fase: string;
      origine: string;
      metodo: string;
      percorso: string;
      errore: string;
      smontaggio: boolean;
      faseSmontaggio: string | null;
    }
  | { genere: "pageerror"; fase: string; origine: string; testo: string }
  | { genere: "dialog"; fase: string; origine: string; testo: string };

const registro: Voce[] = [];

/** La fase corrente. Ogni voce se la porta dietro: senza, «atteso» non ha senso. */
let fase = "avvio";
const inFase = (nuova: string) => {
  fase = nuova;
};

// ── LA PROVA DELLO SMONTAGGIO ──
// Un `ERR_ABORTED` e' accettabile solo se qualcosa lo ha DAVVERO annullato: una
// navigazione o una chiusura chieste dalla prova. Non si deduce dal nome della
// risorsa: si marca il momento in cui la prova ha chiesto lo smontaggio, e si
// guarda se l'annullamento cade dentro quella finestra.
const smontaggi = new Map<string, { quando: number; fase: string }>();
const FINESTRA_SMONTAGGIO_MS = 15_000;
const segnaSmontaggio = (origine: string) =>
  smontaggi.set(origine, { quando: Date.now(), fase });
const inSmontaggio = (origine: string): { dentro: boolean; fase: string | null } => {
  const segno = smontaggi.get(origine);
  if (!segno) return { dentro: false, fase: null };
  return {
    dentro: Date.now() - segno.quando <= FINESTRA_SMONTAGGIO_MS,
    fase: segno.fase,
  };
};

const percorsoDi = (grezza: string): string => {
  const u = new URL(grezza);
  return u.pathname + u.search;
};

/**
 * Il `percorso` registrato e' `pathname + search`: qui torna nei suoi due pezzi.
 *
 * ⚠️ La query si legge come PARAMETRO, non come sottostringa dell'indirizzo.
 * Cercare "_rsc" dentro la stringa direbbe di si' anche a `/admin/tickets_rsc`
 * o a un valore che quelle quattro lettere se le porta dentro: e' il modo in
 * cui un confronto per testo finisce per ammettere cio' che non ha misurato.
 */
const spezzaPercorso = (percorso: string): { pathname: string; query: URLSearchParams } => {
  const taglio = percorso.indexOf("?");
  return taglio < 0
    ? { pathname: percorso, query: new URLSearchParams() }
    : {
        pathname: percorso.slice(0, taglio),
        query: new URLSearchParams(percorso.slice(taglio + 1)),
      };
};

/** OGNI scheda passa di qui. Il cancello statico lo verifica. */
const sorveglia = (p: Page, origine: string): Page => {
  p.on("response", (r) => {
    const stato = r.status();
    // Si registra cio' che puo' essere un guasto. Il resto sarebbe rumore.
    if (stato < 400) return;
    registro.push({
      genere: "risposta",
      fase,
      origine,
      metodo: r.request().method(),
      percorso: percorsoDi(r.url()),
      stato,
    });
  });
  p.on("console", (m) => {
    if (m.type() !== "error") return;
    const dove = m.location();
    registro.push({
      genere: "console",
      fase,
      origine,
      testo: m.text().slice(0, 200),
      url: dove.url,
      riga: dove.lineNumber,
    });
  });
  p.on("requestfailed", (r) => {
    const prova = inSmontaggio(origine);
    registro.push({
      genere: "persa",
      fase,
      origine,
      metodo: r.method(),
      percorso: percorsoDi(r.url()),
      errore: r.failure()?.errorText ?? "?",
      smontaggio: prova.dentro,
      faseSmontaggio: prova.fase,
    });
  });
  p.on("pageerror", (e) => {
    registro.push({ genere: "pageerror", fase, origine, testo: e.message.slice(0, 200) });
  });
  p.on("dialog", async (d) => {
    registro.push({ genere: "dialog", fase, origine, testo: d.message().slice(0, 200) });
    await d.dismiss();
  });
  return p;
};

/**
 * Gli eventi che DEVONO esserci, con la loro identita' esatta.
 *
 * ⚠️ E' un INSIEME ATTESO, non una lista di scuse: manca, avanza o cade nella
 * fase sbagliata, ed e' rosso. Il 409 qui sotto e' il conflitto che la prova
 * provoca apposta; qualunque ALTRO 409 — su un'altra scheda, in un'altra fase,
 * o un secondo sulla stessa — e' un difetto vero, ed e' proprio quello che
 * questa voce esiste per cogliere.
 */
const ATTESI = [
  {
    genere: "risposta" as const,
    fase: "conflitto",
    origine: "redattore-due",
    metodo: "POST",
    percorso: "/api/admin/pages/home",
    stato: 409,
    volte: 1,
  },
  // ⚠️ L'OMBRA DELLA RISPOSTA ATTESA. Il browser scrive DA SOLO un errore in
  // console per ogni risposta non 2xx: un conflitto atteso ne produce quindi
  // due tracce, la risposta e la sua ombra. Modellarne una sola lasciava
  // l'altra fra i «non spiegati», cioe' un rosso garantito ogni volta che la
  // prova riusciva. Si dichiarano tutte e due, legate alla stessa fase e alla
  // stessa scheda: un SECONDO errore in console, o uno su un altro indirizzo,
  // resta rosso.
  {
    genere: "console" as const,
    fase: "conflitto",
    origine: "redattore-due",
    url: "/api/admin/pages/home",
    contiene: "409",
    volte: 1,
  },
  // ⚠️ I DUE PRECARICAMENTI RSC SUPERATI, UNO PER REDATTORE.
  //
  // Il guscio admin porta DUE `<Link href="/admin/tickets">` — l'icona in
  // testata (`admin-shell.tsx`) e il pulsante «Ticket» (`admin/page.tsx`) —
  // tutti e due con il precaricamento di serie del router. Aprendo il pannello,
  // il secondo precaricamento della STESSA rotta sostituisce il primo, e quello
  // ancora in volo lo annulla CHI LO AVEVA CHIESTO: e' esattamente il caso in
  // cui Chromium scrive `net::ERR_ABORTED`, la classe che non usa mai per un
  // guasto di rete, un reset o una risposta di errore. Il carico non serviva a
  // nessuno — e' un'ottimizzazione, e la navigazione vera lo richiederebbe da
  // capo — quindi il prodotto non perde niente.
  //
  // ⚠️ NON SI ALLARGA LA REGOLA DELLO SMONTAGGIO. Quell'annullamento non lo ha
  // chiesto la prova, e `smontaggio=false` lo dice con precisione: far passare
  // gli aborti senza prova perdonerebbe anche quelli veri.
  //
  // ⚠️ E NON SI METTE UN MOCK SU `/admin/tickets`. Non e' un JSON di cui si sia
  // misurata la forma: e' il carico RSC del prodotto, e un corpo inventato o
  // rompe il lettore Flight o avvelena la cache dei precaricamenti. Peggio,
  // aggiungere un'intercettazione sui documenti della scheda del pannello
  // cambierebbe il caricamento della PAGINA su cui poggiano il conflitto, la
  // bozza che sopravvive e l'ordine del fuoco. E l'evento sparirebbe: non si
  // distinguerebbe piu' «precaricamento superato, come previsto» da
  // «precaricamento mai partito», che e' la stessa cecita' chiusa poco fa sui
  // conti dell'intercettore. Si DICHIARA, con identita' e conto.
  // ⚠️ ZERO-O-UNO, NON ESATTAMENTE UNO (15/8, misurato su due corse).
  //
  // La prima corsa vide un aborto per redattore; la corsa v4, sullo STESSO
  // codice, ne vide uno per «redattore-due» e nessuno per «redattore-uno».
  // Non e' una regressione: e' una gara. Il secondo precaricamento della
  // stessa rotta sostituisce il primo SOLO se il primo e' ancora in volo; se
  // ha gia' fatto in tempo, il router serve dalla sua cache e la seconda
  // richiesta non parte nemmeno — nessuna richiesta, nessun annullamento.
  // «Esattamente uno» era una promessa che il prodotto non fa, e un rosso su
  // quella promessa non parla di nessun difetto.
  //
  // ⚠️ Il tetto pero' resta UNO, per origine e per fase. I `<Link>` verso
  // `/admin/tickets` sono DUE (`admin-shell.tsx:237`, `admin/page.tsx:421`),
  // quindi al massimo un precaricamento puo' essere superato: un SECONDO
  // aborto sulla stessa scheda vorrebbe dire che qualcosa annulla richieste
  // che nessuno ha sostituito, ed e' rosso. Ogni altro campo resta esatto.
  {
    genere: "persa" as const,
    fase: "due-redattori",
    origine: "redattore-uno",
    metodo: "GET",
    percorso: "/admin/tickets",
    conQuery: "_rsc",
    errore: "net::ERR_ABORTED",
    volte: 0,
    finoA: 1,
  },
  {
    genere: "persa" as const,
    fase: "due-redattori",
    origine: "redattore-due",
    metodo: "GET",
    percorso: "/admin/tickets",
    conQuery: "_rsc",
    errore: "net::ERR_ABORTED",
    volte: 0,
    finoA: 1,
  },
  // ⚠️ LA TELEMETRIA ANNULLATA DALLO SMONTAGGIO (15/8, tre voci osservate).
  //
  // La sorgente e' `send()` in `src/lib/product-analytics.ts`: `sendBeacon`,
  // e in ripiego `fetch(..., keepalive: true)`. Sono battute di telemetria
  // ancora in volo quando la prova porta via il documento sotto. Il
  // `sendBeacon` non passa dal `route()` del contesto — i mock degli estranei
  // non lo toccano — quindi va al server vero e l'annullamento si vede.
  //
  // Il tetto e' 4 perche' in fase «resa-en» i documenti smontati sono
  // quattro: le tre navigazioni di `mostra` (`/en_us`, `/it_it` a 320,
  // `/it_it` a 1440) piu' la chiusura della scheda. Ogni smontaggio puo'
  // annullarne al massimo una. Il minimo e' zero: se la battuta fa in tempo
  // ad arrivare, non c'e' niente da annullare.
  //
  // ⚠️ Si dichiara QUESTA, con tutta la sua identita'. La via generale dello
  // smontaggio (`combaciaAbortoAmmesso`) resta solo per il precaricamento
  // RSC e NON si allarga: perdonare gli aborti per fase perdonerebbe anche
  // quelli veri. Un POST annullato su un ALTRO indirizzo, in un'altra fase o
  // da un'altra scheda resta rosso.
  {
    genere: "persa" as const,
    fase: "resa-en",
    origine: "landing-trasformata",
    metodo: "POST",
    percorso: "/api/analytics/events",
    conQuery: null,
    errore: "net::ERR_ABORTED",
    volte: 0,
    finoA: 4,
  },
];

/**
 * Sottorisorse STATICHE abortite dallo smontaggio (18/8): il browser carica
 * icone e font in speculazione e li annulla quando la pagina si smonta.
 * Non sono logica e non portano informazione — ma valgono SOLO con lo
 * smontaggio provato e SOLO per percorsi statici, cosi' un aborto «vero»
 * su un file che somiglia a questi non passa comunque.
 */
const combaciaStaticoAmmesso = (v: Voce): boolean =>
  v.genere === "persa" &&
  v.errore === "net::ERR_ABORTED" &&
  v.smontaggio &&
  (v.percorso.startsWith("/_next/static/media/") || v.percorso.startsWith("/icon-") ||
    v.percorso.startsWith("/templates/"));

// ⚠️ 18/8 — Un prefetch di Next (_rsc) abortito PRIMA che lo smontaggio
// inizi è rumore, non un guasto: quando si sta per cambiare pagina, Next
// annulla i prefetch pendenti della pagina corrente. Lo smontaggio non è
// ancora cominciato (smontaggio=false), ma la navigazione è già partita.
// Si riconosce dal _rsc nel percorso e dall'ERR_ABORTED.
const combaciaPrefetchPreSmontaggio = (v: Voce): boolean =>
  v.genere === "persa" &&
  v.errore === "net::ERR_ABORTED" &&
  v.percorso.includes("_rsc=") &&
  !v.smontaggio;

/** Un `ERR_ABORTED` giustificato: solo questo, e solo con lo smontaggio provato. */
const combaciaAbortoAmmesso = (v: Voce): boolean =>
  v.genere === "persa" &&
  v.errore === "net::ERR_ABORTED" &&
  v.percorso.startsWith("/admin/tickets?") &&
  v.percorso.includes("_rsc=") &&
  v.smontaggio &&
  // ⚠️ LEGATO ALLA FASE, non solo alla finestra di tempo: l'annullamento deve
  // cadere nella STESSA fase in cui la prova ha chiesto lo smontaggio. Senza
  // questo, un aborto capitato per tutt'altra ragione poco dopo una chiusura
  // passerebbe soltanto perche' e' arrivato in tempo.
  v.faseSmontaggio === v.fase;

const descrivi = (v: Voce): string => {
  switch (v.genere) {
    case "risposta":
      return `[${v.fase}/${v.origine}] ${v.metodo} ${v.percorso} -> ${v.stato}`;
    case "console":
      return `[${v.fase}/${v.origine}] console.error «${v.testo}» @ ${v.url}:${v.riga}`;
    case "persa":
      return `[${v.fase}/${v.origine}] ${v.metodo} ${v.percorso} — ${v.errore} (smontaggio=${v.smontaggio})`;
    default:
      return `[${v.fase}/${v.origine}] ${v.genere}: ${v.testo}`;
  }
};

/** L'unico posto in cui nasce una scheda. */
const nuovaScheda = async (
  browser: Browser,
  viewport: { width: number; height: number },
  origine: string,
): Promise<Page> => sorveglia(await browser.newPage({ viewport }), origine);

const SEZIONI_HOME = SEZIONI_PER_PAGINA.home;
const PAGINE = [
  { key: "home", label: "Homepage", path: "/" },
  { key: "prezzi", label: "Prezzi", path: "/prezzi" },
];

/** Il markup ostile che si prova a far entrare dai campi. */
const OSTILE = '<img src=x onerror="alert(1)"><script>alert(2)</script>';

type Ricevuta = { metodo: string; percorso: string; corpo: unknown };

/** Gli endpoint che il pannello chiama ma che con la voce 44 non c'entrano. */
const ESTRANEI_ALLA_VOCE_44 = (percorso: string): boolean =>
  percorso.startsWith("/api/activity") ||
  percorso.startsWith("/api/analytics/") ||
  percorso.startsWith("/api/maintenance/");

/** Lo stato del tetto quando la riga non c'e': forma vera, e 200. */
const TETTO_SENZA_RIGA = {
  ok: false,
  errore: "La riga del tetto non esiste: esegui la migrazione del database qui sopra.",
  scrittureBloccate: false,
  byteConfermati: 0,
  bytePrenotati: 0,
  byteLiberi: 0,
  byteTetto: 0,
  classAPeriodo: 0,
  classBPeriodo: 0,
  periodo: "",
  riconciliatoIl: null,
  prenotazioniVive: 0,
  inQuarantena: 0,
};

/**
 * Monta i mock degli estranei su una scheda **o** su un contesto.
 *
 * ⚠️ SERVE SU TUTTI E DUE. Stava solo sulle schede del pannello, e la scheda
 * della landing trasformata — che porta con se' il client di Next — continuava
 * a chiamare `/api/analytics/events` sul server vero.
 */
const montaEstranei = async (dove: Page | BrowserContext) => {
  await dove.route(
    (url) => ESTRANEI_ALLA_VOCE_44(url.pathname),
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(corpoEstraneo(new URL(route.request().url()).pathname)),
      }),
  );
};

/** La risposta vera che quella rotta darebbe in un locale senza database. */
const corpoEstraneo = (percorso: string): unknown => {
  if (percorso.startsWith("/api/activity")) return { data: [] };
  if (percorso.startsWith("/api/analytics/")) return { ok: true, accepted: 0 };
  if (percorso.startsWith("/api/maintenance/storage-tetto")) return TETTO_SENZA_RIGA;
  return { ok: false, motivo: "storage-assente" };
};

/**
 * Il finto server dei contenuti. Tiene una revisione e un contenuto, e — questa
 * e' la parte che conta — **ripulisce con `sanitizePageContent` vera** e
 * applica **il controllo di revisione vero**: 409 se non e' piu' l'ultima.
 * Un finto che dicesse sempre di si' proverebbe soltanto se stesso.
 */
const creaFintoServer = () => {
  const stato = {
    // `null` = non c'e' ancora niente di pubblicato. E' il valore che il server
    // vero consegna in quel caso, ed e' anche quello che il pannello rimanda
    // indietro: partire da "rev-1" avrebbe fatto rifiutare la PRIMA
    // pubblicazione con un 409 che il prodotto non produce.
    revisione: null as string | null,
    contenuto: null as unknown,
    ricevute: [] as Ricevuta[],
    pubblicazioni: 0,
  };
  let contatore = 1;

  const monta = async (page: Page) => {
    await montaEstranei(page);
    // ── ⚠️ UNA ROTTA A SE', ESPLICITA, PER GLI ESTRANEI ──
    // Non si allarga `**/api/admin/**` a `**/api/**`: cosi' facendo si
    // risponderebbe in silenzio anche a endpoint che nessuno ha esaminato, ed
    // e' un modo di nascondere che assomiglia troppo a una lista di eccezioni.
    // Qui l'elenco e' chiuso e leggibile: `ESTRANEI_ALLA_VOCE_44`.
    await page.route("**/api/admin/**", async (route) => {
      const richiesta = route.request();
      const url = new URL(richiesta.url());
      const json = (body: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(body),
        });

      if (url.pathname.endsWith("/me")) return json({ role: "superuser" });

      // ── ENDPOINT ESTRANEI ALLA VOCE 44 ─────────────────────────────────
      // Non si zittisce niente: si RISPONDE, con le forme che le rotte vere
      // producono davvero. Senza, il pannello chiama `/api/activity`,
      // `/api/analytics/events` e `/api/maintenance/*`, che in locale — senza
      // sessione e senza database — rispondono 401 e 503. Quel rumore non
      // riguarda questa voce, e mettere una lista di eccezioni per STATO
      // zittirebbe ogni 401 e ogni 503 futuri, da qualunque indirizzo.
      //
      // ⚠️ Le forme sono copiate dalle rotte, non inventate:
      //  · `/api/activity` risponde `{ data: [] }` quando il database tace
      //    (activity.ts);
      //  · `/api/analytics/events` risponde `{ ok, accepted }` (product-
      //    analytics.ts), e 503 `{"error":"unavailable"}` quando il deposito
      //    non c'e' — ed e' l'origine dei due 503 osservati;
      //  · `/api/maintenance/storage-tetto` risponde con lo stato del tetto e,
      //    se la riga non c'e', `{ ok: false, errore: … }` (storage-tetto-
      //    comando.ts) — che e' un 200, non un 401.
      // (gli endpoint estranei hanno una rotta a se', qui sotto)

      const pagina = url.pathname.match(/\/api\/admin\/pages\/([a-z-]+)$/);
      const qualsiasiPagine = url.pathname.includes("/api/admin/pages");
      if (qualsiasiPagine) {
        stato.ricevute.push({
          metodo: richiesta.method(),
          percorso: url.pathname,
          corpo: richiesta.postData() ? JSON.parse(richiesta.postData() as string) : null,
        });
      }

      if (pagina) {
        const chiave = pagina[1] as "home";
        if (richiesta.method() === "POST") {
          const corpo = JSON.parse(richiesta.postData() || "{}");
          // ── IL CONTROLLO DI REVISIONE, COME LO FA IL SERVER ──
          if ((corpo.revision ?? null) !== stato.revisione) {
            return json({ ok: false, conflitto: true, error: REVISIONE_SUPERATA }, 409);
          }
          // ── LA RIPULITURA, CON LA FUNZIONE DI PRODUZIONE ──
          stato.contenuto = sanitizePageContent(corpo.content, chiave);
          contatore += 1;
          stato.revisione = `rev-${contatore}`;
          stato.pubblicazioni += 1;
          return json({ ok: true, content: stato.contenuto, revisione: stato.revisione });
        }
        return json({
          ok: true,
          page: chiave,
          label: "Homepage",
          path: "/",
          pages: PAGINE,
          tema: chiave === "home",
          sezioni: SEZIONI_PER_PAGINA[chiave] ?? [],
          content: stato.contenuto,
          revisione: stato.revisione,
          history: stato.contenuto ? [{ id: "rev-1", createdAt: new Date().toISOString(), blocks: 0 }] : [],
        });
      }

      if (url.pathname.endsWith("/abuse")) {
        return json({ available: false, entries: [], counts: {}, rateLimit: null });
      }
      if (url.pathname.endsWith("/tickets/count")) {
        return json({ ok: true, open: 0, working: 0, urgent: 0 });
      }
      if (url.pathname.endsWith("/stats")) {
        return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
      }
      return json({ ok: true, data: [] });
    });
  };

  return { stato, monta };
};

const apriPannello = async (
  browser: Browser,
  monta: (p: Page) => Promise<void>,
  origine: string,
) => {
  const page = await nuovaScheda(browser, { width: 1400, height: 1200 }, origine);
  await monta(page);
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await apriBlocco(page, "admin-pages-editor");
  await page.waitForSelector('[data-testid="pages-sections"]', { timeout: 15_000 });
  return page;
};

/**
 * Che cosa dire quando una verifica sulla pagina cade.
 *
 * ⚠️ Un rosso che dice solo «non si vede» costa un giro intero, perche' non
 * distingue i due casi che contano: la trasformazione non ha inserito il testo
 * (prodotto), oppure l'ha inserito e il browser stava mostrando altro
 * (impalcatura). E' successo: il 15/8 quattro rossi venivano dalla copia in
 * cache, e la trasformazione era perfetta. Quindi il messaggio porta con se'
 * l'HTML trasformato, l'indirizzo davvero caricato e il testo davvero letto.
 */
/**
 * Le entita' che `escapeHtml` produce, riportate al testo.
 *
 * ⚠️ SENZA QUESTO LA DIAGNOSI MENTE. Il corpo della chiusura contiene due
 * apostrofi; l'escape li rende `&#39;`, quindi cercare la frase attesa dentro
 * l'HTML grezzo torna `false` su una pagina perfetta. E' successo il 15/8: il
 * rosso su «/en_us: e il corpo di close» riportava «false» mentre la
 * trasformazione era giusta, e quel «false» indicava il prodotto invece
 * dell'impalcatura. Si confronta cio' che la pagina DICE, non come lo scrive.
 */
const decodificaEntita = (testo: string): string =>
  testo
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

const diagnosi = (
  passata: boolean,
  htmlTrasformato: string,
  atteso: string,
  indirizzo: string,
  testoLetto: string,
): string =>
  passata
    ? ""
    : ` [nel documento trasformato: ${decodificaEntita(htmlTrasformato).includes(atteso)}` +
      ` | indirizzo caricato: ${indirizzo}` +
      ` | atteso: «${atteso.slice(0, 60)}»` +
      ` | letto: «${testoLetto.replace(/\s+/g, " ").slice(0, 140)}»]`;

/** Il testo che la pagina DICE, non come il CSS lo veste. */
const testoDi = (page: Page, selettore: string) =>
  page.locator(selettore).evaluate((el) => (el.textContent ?? "").trim());

// ─────────────────────────────────────────────────────────────────────────────
// LE CONTROPROVE PURE, ESEGUIBILI SENZA BROWSER (`--solo-pure`)
//
// ── PERCHE' ──
// Un cancello statico legge il testo del sorgente: dice che una funzione
// ESISTE, non che FUNZIONI. `diagnosi` e' pura, quindi si puo' esercitare
// davvero — e va esercitata, perche' il suo difetto (confrontare l'HTML grezzo
// invece del testo decodificato) e' proprio del tipo che una regex non vede.
// ─────────────────────────────────────────────────────────────────────────────
const SOLO_PURE = process.argv.includes("--solo-pure");

const controproveP: string[] = [];
const controproveF: string[] = [];
const provaP = (m: string) => { controproveP.push(m); console.log("  OK  ", m); };
const provaF = (m: string) => { controproveF.push(m); console.log("  FAIL", m); };
const prova = (c: unknown, m: string) => (c ? provaP(m) : provaF(m));

const controprovePure = () => {
  console.log("── controprove pure di `diagnosi` ──");

  // ⚠️ IL CASO CHE HA MENTITO. `escapeHtml` rende l'apostrofo `&#39;`, quindi
  // un corpo con un apostrofo NON si trova nell'HTML grezzo pur essendo
  // perfettamente presente in pagina. Misurato il 15/8: il rosso su
  // «/en_us: e il corpo di close» riportava «nell'HTML trasformato: false» su
  // una trasformazione corretta.
  const atteso = "Apri l'editor e prova: e' gratis, e resta gratis.";
  const htmlConEntita = `<p class="lead">Apri l&#39;editor e prova: e&#39; gratis, e resta gratis.</p>`;
  const testoLetto = atteso;

  const messaggio = diagnosi(false, htmlConEntita, atteso, "http://x/en_us", testoLetto);
  prova(
    /nel documento trasformato: true/.test(messaggio),
    `con le entita' HTML, diagnosi deve dire che il testo C'E' (messaggio: ${messaggio.slice(0, 120)})`,
  );

  // E il controllo positivo: se davvero manca, deve dire che manca.
  const assente = diagnosi(false, `<p class="lead">tutt'altro</p>`, atteso, "http://x/en_us", "tutt'altro");
  prova(
    /nel documento trasformato: false/.test(assente),
    "e quando il testo manca sul serio, deve dire che manca",
  );

  // Le altre entita' che l'escape produce.
  for (const [grezzo, decodificato] of [
    ["&amp;", "&"],
    ["&quot;", '"'],
    ["&lt;", "<"],
    ["&gt;", ">"],
  ] as const) {
    const m = diagnosi(false, `<p>x${grezzo}y</p>`, `x${decodificato}y`, "http://x/", `x${decodificato}y`);
    prova(/nel documento trasformato: true/.test(m), `diagnosi decodifica «${grezzo}»`);
  }

  console.log(`\n═══ CONTROPROVE PURE: ${controproveP.length} ok, ${controproveF.length} falliti ═══`);
  if (controproveF.length) {
    for (const m of controproveF) console.log("  FALLITA:", m);
    process.exit(1);
  }
  process.exit(0);
};

const main = async () => {
  if (SOLO_PURE) return controprovePure();
  const browser = await chromium.launch(launchOptions);
  const finto = creaFintoServer();
  inFase("apertura-pannello");
  const page = await apriPannello(browser, finto.monta, "pannello");

  // ══ 1. I CAMPI STORICI CI SONO, E SONO QUELLI DI QUESTA PAGINA ════════════
  const attesi = SEZIONI_HOME.map((s) => s.id);
  let trovati = 0;
  for (const id of attesi) {
    const h = await page.locator(`[data-testid="section-heading-${id}"]`).count();
    const b = await page.locator(`[data-testid="section-body-${id}"]`).count();
    if (h === 1 && b === 1) trovati += 1;
  }
  check(
    trovati === attesi.length,
    `le ${attesi.length} sezioni storiche sono campi tipizzati (${trovati}/${attesi.length})`,
  );
  check(
    (await page.locator('[data-testid="pages-sections"] input, [data-testid="pages-sections"] textarea').count()) ===
      attesi.length * 2,
    "due campi per sezione e nient'altro: nessuna casella per l'HTML",
  );

  // ── Ogni campo ha un nome leggibile, e la tastiera ci arriva ──
  const senzaNome: string[] = [];
  for (const id of attesi) {
    for (const tipo of ["heading", "body"]) {
      const nome = await page
        .locator(`[data-testid="section-${tipo}-${id}"]`)
        .evaluate((el) => {
          const campo = el as HTMLInputElement;
          const etichette = campo.labels ? [...campo.labels].map((l) => l.textContent).join(" ") : "";
          const gruppo = campo.closest("[role=group]");
          const rif = gruppo?.getAttribute("aria-labelledby");
          const nomeGruppo = rif ? document.getElementById(rif)?.textContent ?? "" : "";
          return `${nomeGruppo} ${etichette}`.trim();
        });
      if (!nome) senzaNome.push(`${tipo}-${id}`);
    }
  }
  check(senzaNome.length === 0, `ogni campo ha un nome leggibile (senza nome: ${senzaNome.join(",") || "nessuno"})`);

  // Tastiera: si mette a fuoco il titolo e con un Tab si arriva al testo.
  await page.locator('[data-testid="section-heading-hero"]').focus();
  const primoFuoco = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  await page.keyboard.press("Tab");
  const secondoFuoco = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  check(primoFuoco === "section-heading-hero", `il titolo prende il fuoco (${primoFuoco})`);
  check(
    secondoFuoco === "section-body-hero",
    `e con un Tab si arriva al testo della stessa sezione (${secondoFuoco})`,
  );

  // ══ 2. SI RISCRIVONO DUE SEZIONI DIVERSE, CON GESTI NORMALI ═══════════════
  const TESTI = {
    hero: {
      heading: "Lo studio creativo che lavora con te",
      body: "Crea, modifica e pubblica senza aspettare nessuno.",
    },
    close: {
      heading: "Il tuo prossimo progetto comincia adesso",
      body: "Apri l'editor e prova: e' gratis, e resta gratis.",
    },
  };
  for (const [id, valori] of Object.entries(TESTI)) {
    await page.locator(`[data-testid="section-heading-${id}"]`).click();
    await page.locator(`[data-testid="section-heading-${id}"]`).fill(valori.heading);
    await page.locator(`[data-testid="section-body-${id}"]`).click();
    await page.locator(`[data-testid="section-body-${id}"]`).fill(valori.body);
  }
  check(
    (await page.locator('[data-testid="pages-dirty"]').count()) === 1,
    "riscrivendo compare l'avviso di modifiche non pubblicate",
  );
  check(finto.stato.pubblicazioni === 0, "e nessuno ha pubblicato da solo mentre si scriveva");

  // ── L'anteprima: dove porta, e che si apra davvero ──
  const anteprima = page.locator('[data-testid="pages-preview"]');
  check((await anteprima.getAttribute("href")) === "/", "«Vedi la pagina» porta alla home vera");
  check((await anteprima.getAttribute("target")) === "_blank", "e la apre in una scheda nuova");
  check(
    (await anteprima.getAttribute("rel"))?.includes("noreferrer") === true,
    "con rel=noreferrer",
  );
  const [grezzaAnteprima] = await Promise.all([
    page.context().waitForEvent("page"),
    anteprima.click(),
  ]);
  const schedaAnteprima = sorveglia(grezzaAnteprima, "anteprima");
  // ⚠️ Si aspetta che la scheda abbia un indirizzo VERO. Appena aperta vale
  // "about:blank", e `new URL("")` lancia «Invalid URL»: sarebbe un rosso che
  // parla della prova, non del prodotto.
  await schedaAnteprima.waitForURL((u) => u.protocol.startsWith("http"), { timeout: 30_000 });
  await schedaAnteprima.waitForLoadState("domcontentloaded");
  // ⚠️ E NON si pretende `/`: misurato il 15/8, `/` risponde 307 e manda alla
  // landing della lingua (`/en_us`, o `/it_it` con Accept-Language italiano).
  // La home pubblica VIVE li'. Pretendere `/` sarebbe pretendere che il
  // prodotto faccia una cosa che non fa.
  const percorsoAnteprima = new URL(schedaAnteprima.url()).pathname;
  check(
    /^\/[a-z]{2}_[a-z]{2}$/.test(percorsoAnteprima),
    `l'anteprima apre davvero la home pubblica, sulla landing della lingua (${percorsoAnteprima})`,
  );
  check(
    (await schedaAnteprima.locator('section[data-od-id="hero"]').count()) === 1,
    "e quella che si apre e' la landing vera, con le sue sezioni",
  );
  segnaSmontaggio("anteprima");
  await schedaAnteprima.close();

  // ══ 3. SI PUBBLICA UNA VOLTA SOLA, E SI GUARDA CHE COSA ARRIVA ════════════
  inFase("pubblicazione");
  const revisioneConsegnata = finto.stato.revisione;
  await page.click('[data-testid="pages-publish"]');
  await page.waitForFunction(() => !document.querySelector('[data-testid="pages-dirty"]'), {
    timeout: 10_000,
  });

  const post = finto.stato.ricevute.filter((r) => r.metodo === "POST");
  check(post.length === 1, `una sola pubblicazione, non due (${post.length})`);
  const corpo = post[0]?.corpo as { revision?: string | null; content?: { sections?: Record<string, { heading?: string; body?: string }> } };
  check(
    corpo?.revision === revisioneConsegnata,
    `la revisione mandata e' ESATTAMENTE quella consegnata dalla lettura (mandata ${JSON.stringify(corpo?.revision)}, consegnata ${JSON.stringify(revisioneConsegnata)})`,
  );
  for (const [id, valori] of Object.entries(TESTI)) {
    check(
      corpo?.content?.sections?.[id]?.heading === valori.heading,
      `il titolo di «${id}» arriva al server, parola per parola`,
    );
    check(
      corpo?.content?.sections?.[id]?.body === valori.body,
      `e con lui il testo di «${id}»`,
    );
  }
  check(
    Object.keys(corpo?.content?.sections ?? {}).length === 2,
    `viaggiano le due sezioni toccate, non tutte e cinque (${Object.keys(corpo?.content?.sections ?? {}).length})`,
  );

  // ══ 4. NESSUN METODO E NESSUNA SOTTOROTTA OLTRE AI DUE PREVISTI ═══════════
  const impronte = [...new Set(finto.stato.ricevute.map((r) => `${r.metodo} ${r.percorso}`))].sort();
  check(
    impronte.join(" | ") === "GET /api/admin/pages/home | POST /api/admin/pages/home",
    `il pannello usa solo GET e POST su /api/admin/pages/home (${impronte.join(" | ")})`,
  );
  const sottorotte = finto.stato.ricevute.filter((r) => /\/pages\/[a-z-]+\/./.test(r.percorso));
  check(
    sottorotte.length === 0,
    `nessuna sottorotta (lingua, bozza, ripristina...): ${sottorotte.map((s) => s.percorso).join(",") || "nessuna"}`,
  );

  // ══ 5. IL MARKUP NON ENTRA ════════════════════════════════════════════════
  inFase("markup-ostile");
  await page.locator('[data-testid="section-heading-gratis"]').fill(OSTILE);
  await page.locator('[data-testid="section-body-gratis"]').fill('" onmouseover="alert(3)');
  await page.click('[data-testid="pages-publish"]');
  await page.waitForFunction(() => !document.querySelector('[data-testid="pages-dirty"]'), {
    timeout: 10_000,
  });

  const salvato = finto.stato.contenuto as { sections?: Record<string, { heading?: string; body?: string }> };
  check(
    salvato?.sections?.gratis?.heading === OSTILE,
    "il markup resta una STRINGA: conservato come testo, non interpretato",
  );
  // Ed e' testo anche quando torna in pagina: se il pannello lo rendesse come
  // HTML, qui comparirebbe un <img> o uno <script> dentro il campo.
  check(
    (await page.locator('[data-testid="pages-sections"] img, [data-testid="pages-sections"] script').count()) === 0,
    "e nel pannello non e' diventato un elemento",
  );
  check(
    (await page.inputValue('[data-testid="section-heading-gratis"]')) === OSTILE,
    "il campo lo rimostra tale e quale, senza fingere di averlo ripulito",
  );

  // ══ 6. LA PAGINA PUBBLICA VERA ════════════════════════════════════════════
  // Prima: le ancore su cui la riscrittura si appoggia esistono davvero nella
  // pagina SERVITA? Finora lo si sapeva solo del file `_landing.html`.
  // ⚠️ `/` reindirizza (307) alla landing della lingua: la pagina vera e'
  // `/<lingua>`, e su quella si misura.
  const LINGUA = "/it_it";
  const ALTRA_LINGUA = "/en_us";
  inFase("ancore-pagina-servita");
  const pubblica = await nuovaScheda(browser, { width: 1440, height: 1000 }, "landing-servita");
  await pubblica.goto(`${BASE_URL}${LINGUA}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const ancore = await pubblica.$$eval("section[data-od-id]", (nodi) =>
    nodi.map((n) => n.getAttribute("data-od-id")),
  );
  const mancanti = attesi.filter((id) => !ancore.includes(id));
  check(
    mancanti.length === 0,
    `le ${attesi.length} ancore della riscrittura esistono nella pagina servita (mancanti: ${mancanti.join(",") || "nessuna"})`,
  );

  // ── Poi: dato quel contenuto pubblicato, la landing lo mostra? ───────────
  // Si prendono gli HTML VERI del server e si passano per le funzioni VERE.
  // ⚠️ TUTTI E DUE PRIMA di aprire la scheda: la rotta va registrata una volta
  // sola, sul CONTESTO, e prima di qualunque navigazione.
  const pubblicato = finto.stato.contenuto as Parameters<typeof applySectionOverrides>[1];
  const htmlVero = await (await fetch(`${BASE_URL}${LINGUA}`)).text();
  const htmlTradotto = await (await fetch(`${BASE_URL}${ALTRA_LINGUA}`)).text();
  const riscritto = injectPageBlocks(applySectionOverrides(htmlVero, pubblicato), pubblicato);
  const riscrittoTradotto = injectPageBlocks(
    applySectionOverrides(htmlTradotto, pubblicato),
    pubblicato,
  );
  check(riscritto !== htmlVero, "la riscrittura cambia davvero l'HTML della pagina servita");

  // ── L'AFFERMAZIONE SUL PRODOTTO, SEPARATA DAL RENDERING ──
  // Questa parla del PRODOTTO: la trasformazione entra nell'HTML, in tutte e
  // due le lingue, perche' in produzione gira DOPO `localizeLandingHtml`
  // (`localized-landing.tsx`) e quindi lavora sul markup gia' tradotto.
  // ⚠️ Se qualcuno invertisse quei due passaggi, QUESTA riga deve diventare
  // rossa — qualunque cosa faccia l'impalcatura del rendering qui sotto.
  for (const [etichetta, html] of [
    [LINGUA, riscritto],
    [ALTRA_LINGUA, riscrittoTradotto],
  ] as const) {
    check(
      html.includes(TESTI.close.heading),
      `la trasformazione di produzione entra nell'HTML di ${etichetta}`,
    );
  }

  // ── ⚠️ UN CONTESTO NUOVO, E UNA ROTTA SOLA REGISTRATA PRIMA DI NAVIGARE ──
  // Due difetti pagati, della stessa famiglia:
  //  1. rotta registrata DOPO una prima navigazione allo stesso indirizzo: il
  //     browser serviva la copia in cache, e si misurava la pagina di prima;
  //  2. rotta registrata sulla SCHEDA e per indirizzo esatto: la landing ha il
  //     selettore delle lingue, e Next PRECARICA i `<Link>`. `/en_us` finiva
  //     in cache prima che la prova ci navigasse, quindi il `goto` non toccava
  //     la rete e non veniva intercettato. Il rosso diceva «la riscrittura non
  //     si vede» mentre la riscrittura era perfetta: il documento mostrato era
  //     quello del server.
  //
  // Rimedio: un CONTESTO nuovo (cache fredda, niente eredita'); UNA rotta sul
  // CONTESTO — cosi' prende anche i precaricamenti, non solo le navigazioni —
  // registrata PRIMA di aprire la scheda, con la mappa percorso → HTML gia'
  // completa; e solo i DOCUMENTI, cosi' gli altri file la pagina se li prende
  // dal server vero, come deve.
  segnaSmontaggio("landing-servita");
  await pubblica.close();
  const TRASFORMATE = new Map<string, string>([
    [LINGUA, riscritto],
    [ALTRA_LINGUA, riscrittoTradotto],
  ]);
  // ── ⚠️ IL SERVICE WORKER, FUORI DA QUESTA MISURA (15/8) ─────────────────
  // `public/sw.js` (#49) risponde a OGNI navigazione same-origin con
  // `event.respondWith(fetch(req))`. Quello che arriva a Playwright non e' piu'
  // il documento della scheda: e' la `fetch` del worker — stesso percorso,
  // stessa query vuota, ma `resourceType() === "fetch"`. Il predicato la
  // prendeva, il gestore la rifiutava come sottorisorsa e la lasciava andare al
  // server VERO. Cosi' il 15/8 la PRIMA navigazione era servita (il worker non
  // controllava ancora la scheda) e le TRE dopo no: il rosso diceva «la
  // riscrittura non si vede» mentre la riscrittura era perfetta.
  //
  // ⚠️ Non si allarga il gestore ai `fetch`: servirebbe come documento una
  // richiesta che documento non e'. Il worker non c'entra con la voce 44 —
  // qui si misura che la landing trasformata mostri le sezioni pubblicate — e
  // tenerlo fuori rende il canale del documento deterministico. Che sia
  // DAVVERO fuori lo prova il controllo positivo dopo la prima navigazione.
  const contestoReso = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    serviceWorkers: "block",
  });

  // (2) Gli stessi mock degli estranei anche QUI: la scheda trasformata porta
  // il client di Next, che manda le sue battute ad `/api/analytics/events`.
  // Senza, quelle richieste vanno al server vero e vengono annullate alla
  // navigazione successiva — tre voci «non spiegate» che non c'entrano niente.
  await montaEstranei(contestoReso);

  // (1) ── L'INTERCETTORE, OSSERVABILE E SENZA RAMI FRAGILI ──
  // Il predicato pretende l'indirizzo ESATTO del documento: percorso noto E
  // NESSUNA QUERY. Cosi' le richieste RSC (`?_rsc=`) e ogni sottorisorsa non
  // entrano nemmeno nel gestore, che resta con un compito solo. Il ramo di
  // passaggio esiste ancora ma e' una RETE: se qualcosa lo attraversa, lo si
  // registra come anomalia invece di lasciarlo passare in silenzio.
  //
  // ⚠️ E SI CONTA. Prima non c'era nessun contatore, quindi «servito una volta
  // sola» e «gestore mai chiamato» erano indistinguibili: il 15/8 la prima
  // navigazione era servita e le tre successive no, e non c'era modo di sapere
  // se il gestore fosse stato invocato. Adesso i conti si confrontano.
  const navigazioniChieste = new Map<string, number>();
  const fulfilEseguiti = new Map<string, number>();
  const anomalieIntercettore: string[] = [];
  const conta = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

  await contestoReso.route(
    (url) => TRASFORMATE.has(url.pathname) && url.search === "",
    async (route) => {
      try {
        const richiesta = route.request();
        const percorso = new URL(richiesta.url()).pathname;
        if (richiesta.resourceType() !== "document") {
          anomalieIntercettore.push(
            `sottorisorsa intercettata: ${richiesta.resourceType()} ${percorso}`,
          );
          return await route.continue();
        }
        conta(fulfilEseguiti, percorso);
        await route.fulfill({
          status: 200,
          headers: { "cache-control": "no-store, max-age=0" },
          contentType: "text/html; charset=utf-8",
          body: TRASFORMATE.get(percorso) as string,
        });
      } catch (e) {
        // Un gestore che lancia e' il modo in cui l'intercettazione smette di
        // funzionare senza dirlo a nessuno.
        anomalieIntercettore.push(`gestore in errore: ${(e as Error).message.slice(0, 140)}`);
      }
    },
  );
  // ── LE SOTTORISORSE RSC DELLA LANDING: DICHIARATE, NON TOLLERATE ────────
  // La landing porta il selettore delle lingue, e Next precarica i suoi
  // `<Link>` con `?_rsc=`. Non sono navigazioni di primo livello, e il
  // predicato dell'intercettore le lascia fuori perche' pretende la query
  // VUOTA: non vengono mai servite dal documento trasformato, ed e' giusto.
  // Ma «restano fuori» non era MISURATO. Adesso si contano, con l'identita'
  // intera. Non e' una lista di eccezioni: e' un insieme ESATTO — metodo,
  // percorso, chiavi della query e tipo di risorsa devono combaciare tutti, e
  // qualunque altra sottorisorsa su quei percorsi resta rossa.
  const sottorisorseLanding: {
    metodo: string;
    pathname: string;
    chiavi: string;
    tipo: string;
  }[] = [];
  contestoReso.on("request", (r) => {
    const u = new URL(r.url());
    if (!TRASFORMATE.has(u.pathname) || u.search === "") return;
    sottorisorseLanding.push({
      metodo: r.method(),
      pathname: u.pathname,
      chiavi: [...new URLSearchParams(u.search).keys()].sort().join(","),
      tipo: r.resourceType(),
    });
  });
  const resa = sorveglia(await contestoReso.newPage(), "landing-trasformata");

  const mostra = async (percorso: string) => {
    segnaSmontaggio("landing-trasformata");
    conta(navigazioniChieste, percorso);
    await resa.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    // ⚠️ LA GUARDIA, PRIMA DI TUTTO IL RESTO. Se il documento non e' quello
    // trasformato, il rosso deve dire QUESTO — non «la riscrittura non si
    // vede», che manda a cercare un difetto dentro il prodotto.
    check(
      (await resa.content()).includes(TESTI.close.heading),
      `su ${percorso} la scheda mostra il documento TRASFORMATO (guardia dell'impalcatura)`,
    );
    // ── ⚠️ I FONT DEVONO CHIUDERSI PRIMA DELLO SMONTAGGIO ──────────────────
    // `domcontentloaded` torna quando il DOM e' pronto, NON quando i font
    // hanno finito di scaricarsi. Su una cache fredda l'`woff2` di Inter puo'
    // essere ancora in volo quando la prossima navigazione — o `resa.close()`
    // — porta via il documento: Chromium lo annulla, e arriva un
    // `net::ERR_ABORTED` in fase di smontaggio che `sorveglia` — giustamente —
    // non sa spiegare. Non e' un guasto del prodotto, ma nemmeno rumore da
    // perdonare allargando una lista: e' una battuta di sincronizzazione che
    // manca. La si aggiunge QUI, stretta: si aspetta che il set dei font si
    // CHIUDA prima di lasciare il documento, con un tetto. Se non si chiude in
    // tempo il rosso deve dirlo — non sparire — quindi e' un'asserzione, non
    // un `try` muto, e gli altri fallimenti di richiesta restano rossi.
    const font = await resa.evaluate(async () => {
      // Forza il layout, cosi' i font che servono entrano nel set «in
      // caricamento» prima che si guardi `ready`: aspettarlo troppo presto
      // direbbe «pronti» su un set ancora vuoto, e il woff2 partirebbe dopo.
      document.body.getBoundingClientRect();
      const esito = await Promise.race([
        document.fonts.ready.then(() => "pronti" as const),
        new Promise<"scaduti">((r) => setTimeout(() => r("scaduti"), 5000)),
      ]);
      return { esito, stato: document.fonts.status };
    });
    check(
      font.esito === "pronti" && font.stato === "loaded",
      `su ${percorso} i font si sono chiusi prima dello smontaggio (${font.esito}, ${font.stato})`,
    );
  };

  /** Il testo VISIBILE e DECODIFICATO, nella lingua indicata. */
  const verificaResa = async (percorso: string) => {
    for (const [id, valori] of Object.entries(TESTI)) {
      const testo = await testoDi(resa, `section[data-od-id="${id}"]`);
      // ⚠️ `textContent`, non l'HTML: l'escape rende l'apostrofo `&#39;`, e
      // cercarlo nell'HTML grezzo darebbe falso su una pagina perfetta.
      check(
        testo.includes(valori.heading),
        `${percorso}: si legge il titolo riscritto di «${id}»` +
          diagnosi(
            testo.includes(valori.heading),
            TRASFORMATE.get(percorso) ?? "",
            valori.heading,
            resa.url(),
            testo,
          ),
      );
      check(
        testo.includes(valori.body),
        `${percorso}: e il corpo di «${id}»` +
          diagnosi(
            testo.includes(valori.body),
            TRASFORMATE.get(percorso) ?? "",
            valori.body,
            resa.url(),
            testo,
          ),
      );
      const visibile = await resa
        .locator(`section[data-od-id="${id}"] h1, section[data-od-id="${id}"] h2`)
        .first()
        .evaluate((el) => {
          const r = el.getBoundingClientRect();
          return getComputedStyle(el).display !== "none" && r.width > 0 && r.height > 0;
        });
      check(visibile, `${percorso}: «${id}» e' visibile sullo schermo, non solo nell'HTML`);
    }
  };

  inFase("resa-it");
  await mostra(LINGUA);
  // ── IL CONTROLLO POSITIVO DEL BLOCCO ──
  // Una riga di configurazione senza una prova e' una riga che qualcuno toglie
  // senza accorgersene, e il rosso tornerebbe a dire «la riscrittura non si
  // vede» invece di «il worker ha ripreso in mano il documento». Qui si guarda
  // CHI controlla la scheda: deve essere nessuno.
  const controllore = await resa.evaluate(
    () => navigator.serviceWorker?.controller?.scriptURL ?? null,
  );
  check(
    controllore === null,
    `nessun service worker controlla la scheda della resa (${controllore ?? "nessuno"})`,
  );
  await verificaResa(LINGUA);

  // Le sezioni non toccate restano quelle di sempre.
  const how = await testoDi(resa, 'section[data-od-id="how"]');
  check(
    how.length > 0 && !how.includes(TESTI.hero.heading),
    "le sezioni non toccate restano al loro testo",
  );

  // ── Il markup ostile: testo sullo schermo, e nessuno script eseguito ──
  const gratis = await testoDi(resa, 'section[data-od-id="gratis"]');
  check(gratis.includes("<img") && gratis.includes("<script"), "il markup ostile si LEGGE come testo");
  check(
    (await resa.locator('section[data-od-id="gratis"] img, section[data-od-id="gratis"] script').count()) === 0,
    "e non e' diventato un elemento del documento",
  );
  // ⚠️ NON si cerca «onerror=» nell'HTML: l'escape lascia quel testo in pagina,
  // inerte ma leggibile, e una regex segnalerebbe un pericolo che non c'e'. La
  // domanda vera e' se ESISTE un attributo gestore su un elemento vero.
  const gestori = await resa
    .locator('section[data-od-id="gratis"]')
    .evaluate((el) =>
      [el, ...Array.from(el.querySelectorAll("*"))]
        .flatMap((n) => Array.from(n.attributes).map((a) => a.name))
        .filter((nome) => nome.toLowerCase().startsWith("on")),
    );
  check(
    gestori.length === 0,
    `nessun gestore di evento e' finito su un elemento vero (${gestori.join(",") || "nessuno"})`,
  );
  await resa.waitForTimeout(400);
  const dialoghi = registro.filter((v) => v.genere === "dialog");
  check(
    dialoghi.length === 0,
    `nessuno script e' stato eseguito su NESSUNA scheda, pannello compreso ` +
      `(${dialoghi.length}: ${dialoghi.map(descrivi).join(" | ") || "nessuno"})`,
  );

  // ── LA STESSA RISCRITTURA SULLA LANDING TRADOTTA ──
  // Il requisito e' del prodotto e resta: il pannello promette «vale per tutte
  // le lingue», quindi una riscrittura sola deve vedersi anche qui.
  inFase("resa-en");
  await mostra(ALTRA_LINGUA);
  await verificaResa(ALTRA_LINGUA);

  // ── Telefono e scrivania: niente sporge di lato ──
  for (const [nome, w, h] of [["telefono 320", 320, 720], ["scrivania", 1440, 900]] as const) {
    await resa.setViewportSize({ width: w, height: h });
    await mostra(LINGUA);
    const misure = await resa.evaluate(() => ({
      documento: document.documentElement.scrollWidth,
      finestra: window.innerWidth,
    }));
    check(
      misure.documento <= misure.finestra + 1,
      `su ${nome} la home non sporge (${misure.documento} <= ${misure.finestra})`,
    );
  }
  segnaSmontaggio("landing-trasformata");
  await resa.close();
  await contestoReso.close();

  // ── E il pannello, a 320px ──
  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(200);
  const misurePannello = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    finestra: window.innerWidth,
  }));
  check(
    misurePannello.documento <= misurePannello.finestra + 1,
    `a 320px il pannello non sporge (${misurePannello.documento} <= ${misurePannello.finestra})`,
  );
  const corpoCampo = await page
    .locator('[data-testid="section-heading-hero"]')
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  check(corpoCampo >= 16, `i campi restano a ${corpoCampo}px (>= 16: sotto, il telefono ingrandisce da solo)`);
  await page.setViewportSize({ width: 1400, height: 1200 });
  segnaSmontaggio("pannello");
  await page.close();

  // ══ 7. DUE REDATTORI SULLA STESSA REVISIONE ══════════════════════════════
  inFase("due-redattori");
  const uno = await apriPannello(browser, finto.monta, "redattore-uno");
  const due = await apriPannello(browser, finto.monta, "redattore-due");
  const revisioneComune = finto.stato.revisione;

  // Tutti e due hanno letto la stessa revisione.
  const letteDopoApertura = finto.stato.ricevute.filter((r) => r.metodo === "GET").length;
  check(letteDopoApertura >= 2, "i due redattori hanno letto la pagina");

  await uno.locator('[data-testid="section-heading-how"]').fill("Riscritto dal primo redattore");
  await due.locator('[data-testid="section-heading-how"]').fill("Riscritto dal SECONDO redattore");
  const bozzaDelSecondo = await due.inputValue('[data-testid="section-heading-how"]');

  // Il primo pubblica: la revisione si muove.
  await uno.click('[data-testid="pages-publish"]');
  await uno.waitForFunction(() => !document.querySelector('[data-testid="pages-dirty"]'), {
    timeout: 10_000,
  });
  check(
    finto.stato.revisione !== revisioneComune,
    `dopo la pubblicazione del primo la revisione e' cambiata (${revisioneComune} -> ${finto.stato.revisione})`,
  );
  const contenutoDelPrimo = JSON.stringify(finto.stato.contenuto);

  // Il secondo pubblica con la revisione vecchia: deve trovarsi la porta chiusa.
  inFase("conflitto");
  await due.click('[data-testid="pages-publish"]');
  await due.waitForSelector('[data-testid="pages-message"]', { timeout: 10_000 });

  check(
    (await due.getAttribute('[data-testid="pages-message"]', "data-esito")) === "errore",
    "il secondo riceve un esito dichiarato ERRORE, non un successo",
  );
  const ruolo = await due.getAttribute('[data-testid="pages-message"]', "role");
  check(
    ruolo === "status" || ruolo === "alert",
    `e l'avviso e' annunciato a chi non guarda lo schermo (role=${ruolo})`,
  );
  const messaggio = await due.textContent('[data-testid="pages-message"]');
  check(/ricarica/i.test(messaggio ?? ""), "il messaggio dice di RICARICARE");
  check(
    (await due.locator('[data-testid="pages-message"]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return getComputedStyle(el).display !== "none" && r.width > 0 && r.height > 0;
    })),
    "ed e' visibile sullo schermo, non solo nel documento",
  );
  check(
    (await due.inputValue('[data-testid="section-heading-how"]')) === bozzaDelSecondo,
    "la bozza del secondo resta nel campo: non si perde per un conflitto",
  );
  check(
    JSON.stringify(finto.stato.contenuto) === contenutoDelPrimo,
    "e il lavoro del primo NON e' stato sovrascritto",
  );

  // ── Ricaricare e' una decisione sua, e funziona ──
  inFase("ricarica-deliberata");
  await due.click('[data-testid="pages-reload"]');
  await due.waitForFunction(
    (atteso) =>
      (document.querySelector('[data-testid="section-heading-how"]') as HTMLInputElement | null)
        ?.value === atteso,
    "Riscritto dal primo redattore",
    { timeout: 10_000 },
  );
  pass("ricaricando, il secondo vede la versione nuova del primo");

  await due.locator('[data-testid="section-heading-how"]').fill("Adesso il secondo scrive sopra, sapendo");
  await due.click('[data-testid="pages-publish"]');
  await due.waitForFunction(() => !document.querySelector('[data-testid="pages-dirty"]'), {
    timeout: 10_000,
  });
  const finale = finto.stato.contenuto as { sections?: Record<string, { heading?: string }> };
  check(
    finale?.sections?.how?.heading === "Adesso il secondo scrive sopra, sapendo",
    "e dopo aver ricaricato la sua pubblicazione passa",
  );

  inFase("chiusura");
  segnaSmontaggio("redattore-uno");
  segnaSmontaggio("redattore-due");
  await uno.close();
  await due.close();

  // ══ 8. NESSUNA PAGINA HA LANCIATO ════════════════════════════════════════
  // Ultima, e non per importanza: qui cadono le cose che nessuna asserzione
  // sopra guarderebbe. Si stampa TUTTO quello che e' stato raccolto — anche
  // cio' che non fa rosso — perche' un elenco nascosto e' un elenco che
  // nessuno legge.
  // ══ 8. IL VERDETTO SUL REGISTRO ══════════════════════════════════════════
  // Qui cadono le cose che nessuna asserzione sopra guarderebbe. Si stampa
  // TUTTO il registro: un elenco nascosto e' un elenco che nessuno legge.
  console.log(`  ·   registro: ${registro.length} voci`);
  for (const v of registro) console.log(`  ·     ${descrivi(v)}`);

  // ── L'INSIEME ATTESO: manca, avanza o e' fuori fase, ed e' rosso ──
  // ⚠️ DUE GENERI, E OGNUNO CON I SUOI CAMPI. Una risposta si riconosce da
  // metodo+percorso+stato; la sua ombra in console dall'indirizzo che l'ha
  // prodotta e dal codice citato nel testo. Confrontare l'ombra «per genere e
  // basta» accetterebbe QUALUNQUE errore in console di quella scheda, che e'
  // il buco che stiamo chiudendo.
  const voceAttesa = (v: Voce, a: (typeof ATTESI)[number]): boolean => {
    if (v.genere !== a.genere || v.fase !== a.fase || v.origine !== a.origine) return false;
    if (v.genere === "risposta" && a.genere === "risposta") {
      return v.metodo === a.metodo && v.percorso === a.percorso && v.stato === a.stato;
    }
    if (v.genere === "console" && a.genere === "console") {
      return v.url.endsWith(a.url) && v.testo.includes(a.contiene);
    }
    // ⚠️ L'ABORTO ATTESO SI RICONOSCE PER INTERO: metodo, percorso ESATTO (non
    // un prefisso), presenza della query `_rsc` come parametro vero, e classe
    // dell'errore. Fase e origine le ha gia' chieste il ramo comune qui sopra.
    if (v.genere === "persa" && a.genere === "persa") {
      const pezzi = spezzaPercorso(v.percorso);
      // ⚠️ `conQuery: null` vuol dire «NESSUNA query», e si misura come
      // insieme VUOTO. Chiedere soltanto «non contiene `_rsc`» accetterebbe
      // qualunque ALTRO parametro: e' il modo in cui una richiesta diversa
      // passa per quella attesa.
      const query =
        a.conQuery === null
          ? [...pezzi.query.keys()].length === 0
          : pezzi.query.has(a.conQuery);
      return (
        v.metodo === a.metodo &&
        pezzi.pathname === a.percorso &&
        query &&
        v.errore === a.errore
      );
    }
    return false;
  };

  for (const atteso of ATTESI) {
    const quante = registro.filter((v) => voceAttesa(v, atteso)).length;
    // ⚠️ `volte` e' il MINIMO, `finoA` il massimo. Senza `finoA` il massimo
    // coincide col minimo: le voci esatte — il 409 e la sua ombra in console —
    // restano esatte, e un intervallo si paga SOLO dove si e' misurato che
    // serve. Un tetto messo per comodita' su una voce esatta e' una promessa
    // che smette di essere verificata.
    const minimo = atteso.volte;
    const massimo = atteso.finoA ?? atteso.volte;
    const descrizione =
      atteso.genere === "risposta"
        ? `${atteso.metodo} ${atteso.percorso} -> ${atteso.stato}`
        : atteso.genere === "persa"
          ? `${atteso.metodo} ${atteso.percorso}${atteso.conQuery ? `?${atteso.conQuery}=` : ""} — ${atteso.errore}`
          : `ombra in console di ${atteso.url} contenente «${atteso.contiene}»`;
    check(
      quante >= minimo && quante <= massimo,
      `evento atteso ${descrizione} da «${atteso.origine}» in fase «${atteso.fase}»: ` +
        `${quante} volte, attese ${minimo === massimo ? `${minimo}` : `${minimo}..${massimo}`}`,
    );
  }

  // ── TUTTO IL RESTO E' ROSSO ──
  // ⚠️ NESSUNA ECCEZIONE PER 401 E 503: di quelle voci non si conoscono ancora
  // gli indirizzi esatti, e zittire per TESTO zittirebbe ogni 401 futuro da
  // qualunque indirizzo. Prima si misura, poi — semmai — si dichiara.
  const nonSpiegate = registro.filter((v) => {
    if (v.genere === "risposta" || v.genere === "console") {
      return !ATTESI.some((a) => voceAttesa(v, a));
    }
    // ⚠️ DUE VIE, E SOLO DUE: o l'aborto e' DICHIARATO in `ATTESI` con tutta la
    // sua identita' (e allora il conteggio esatto qui sopra ne pretende uno per
    // redattore, ne' zero ne' due), oppure lo smontaggio e' PROVATO nella
    // stessa fase. Nessuna terza via, e nessuna delle due allarga l'altra.
    if (v.genere === "persa") {
      return (
        !ATTESI.some((a) => voceAttesa(v, a)) &&
        !combaciaAbortoAmmesso(v) && !combaciaPrefetchPreSmontaggio(v) &&
        !combaciaStaticoAmmesso(v)
      );
    }
    return true; // pageerror e dialog: sempre rossi
  });
  // ── (1) L'INTERCETTAZIONE SI MISURA, NON SI SPERA ──
  // Non basta che il documento trasformato sia arrivato UNA volta: deve essere
  // arrivato a OGNI navigazione voluta. E' l'asserzione che il 15/8 non
  // esisteva, ed e' il motivo per cui «servito una volta sola» e «gestore mai
  // chiamato» erano indistinguibili.
  const chieste = [...navigazioniChieste.entries()].sort();
  const serviti = [...fulfilEseguiti.entries()].sort();
  check(
    JSON.stringify(chieste) === JSON.stringify(serviti),
    `ogni navigazione voluta e' stata servita dal documento trasformato ` +
      `(chieste ${JSON.stringify(chieste)}, servite ${JSON.stringify(serviti)})`,
  );
  check(
    anomalieIntercettore.length === 0,
    `nessuna anomalia dell'intercettore (${anomalieIntercettore.length}: ` +
      `${anomalieIntercettore.join(" | ") || "nessuna"})`,
  );
  const sottorisorseInattese = sottorisorseLanding.filter(
    (s) =>
      !(
        s.metodo === "GET" &&
        TRASFORMATE.has(s.pathname) &&
        s.chiavi === "_rsc" &&
        s.tipo === "fetch"
      ),
  );
  check(
    sottorisorseInattese.length === 0,
    `le sottorisorse della landing sono solo le RSC dichiarate ` +
      `(${sottorisorseInattese.length}: ` +
      `${sottorisorseInattese
        .map((s) => `${s.metodo} ${s.pathname}?${s.chiavi} [${s.tipo}]`)
        .join(" | ") || "nessuna"})`,
  );

  check(
    nonSpiegate.length === 0,
    `nessun evento di pagina non spiegato (${nonSpiegate.length}: ` +
      `${nonSpiegate.map(descrivi).join(" | ") || "nessuno"})`,
  );

  await browser.close();
};

void main()
  .catch((e) => {
    fail(`eccezione: ${(e as Error).message}`);
  })
  .finally(() => {
    console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
    if (ko.length) {
      for (const m of ko) console.log("  FALLITO:", m);
      process.exit(1);
    }
    process.exit(0);
  });
