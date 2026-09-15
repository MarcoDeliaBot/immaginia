// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRASTO DELLE SUPERFICI INTERNE, MISURATO SUI PIXEL (22/8).
//
// ── PERCHÉ ESISTE, VISTO CHE CI SONO GIÀ DUE SONDE ──
// `test-contrasto-marketing.mjs` e `test-accessibility.mjs` visitano
// **ventuno** indirizzi, tutti pubblici e tutti di marketing o di accesso.
// Dal 22/8 li guardano anche di notte, ed è stato un guadagno vero — 18 difetti
// notturni trovati. Ma chi le ha aperte ha scritto una cosa onesta: l'incarico
// parlava di un difetto notturno a **1,08**, e su quelle ventuno pagine il
// peggiore misurato era 1,76. Restavano tre possibilità: che stesse su una
// superficie che nessuna delle due guarda, dietro un punto cieco dichiarato,
// oppure in uno stato che nessuna delle due apre.
//
// Questa sonda porta lo STESSO occhio notturno sulle superfici che restavano
// fuori: l'editor, il cruscotto, lo Studio Video, gli articoli del blog, e ogni
// altra pagina che non compare negli elenchi delle due sonde.
//
// ── IL MECCANISMO È QUELLO DELLE DUE SONDE, NON UNO NUOVO ──
// I colori si DIPINGONO su una tela e si leggono i pixel: `getComputedStyle`
// restituisce `oklch(...)` e `color-mix(...)` come stringhe, e una sonda che le
// legge come RGB inventa i numeri (l'8/8 ne dichiarò 1,00 fra un testo e il suo
// fondo). Il tema si accende scrivendo in `localStorage` **e** nel cookie
// `immaginia.tema` — i due posti che legge `src/lib/tema/nucleo.ts` — e la
// controprova ha **due braccia**: gli attributi sul documento, e il token
// `--background` risolto DIVERSO da quello del giorno sulla stessa pagina.
//
// ⚠️ IL MOTORE È COPIATO, NON CONDIVISO, ED È UNA SCELTA. Estrarlo in un modulo
// comune avrebbe voluto dire riscrivere `test-contrasto-marketing.mjs`, che è
// un cancello verde con 7.056 elementi misurati e diciannove voci di debito
// registrate: un refactoring lì dentro mette a rischio una prova che funziona
// per guadagnare eleganza. Se un giorno le due dovranno divergere, questo file
// non le trascina; se dovranno convergere, la fusione si fa quando entrambe
// sono ferme.
//
// ── COME SI ENTRA DOVE SERVE UN ACCOUNT ──
// Il cruscotto vero (`/dashboard`, `/account`, `/board`, …) senza sessione
// **reindirizza al login**, e misurare una pagina di login dichiarando di aver
// misurato il cruscotto è il difetto di stasera con parole nuove. Non si
// falsifica nessuna sessione: si usano le rotte-arnese `/dev/*`, che montano i
// **componenti veri** dentro un `SessionProvider` annidato (è l'unico modo che
// funziona: `page.route("**/api/auth/session**")` non fa niente, misurato il
// 3/8). L'editor si apre su un progetto finto ma vero per l'applicazione, con
// `apriEditorReale`, cioè la stessa strada di dodici altre suite.
// Le rotte che restano fuori — quelle che pretendono un identificativo vero —
// si dichiarano in fondo, una per una, col motivo. Una sonda che dichiara di
// non vedere vale più di una che tace.
//
// ── I PUNTI CIECHI, E IL BUCO CHE SI RIESCE A FARCI ──
// Il modello «dipingo la catena degli sfondi» non vale quando in mezzo c'è un
// gradiente, un'immagine, un `opacity` o una velina `::before`. Le due sonde di
// stasera li contano e li dichiarano (304 elementi), ed è il posto più probabile
// dove un contrasto invisibile si nasconde — perché è il solo che nessuno
// misura. Qui se ne buca una parte con i PIXEL VERI: si fotografa il rettangolo
// del testo due volte, una com'è e una col testo reso trasparente, e si
// confrontano. Il pixel che cambia di più è il cuore della lettera: il suo
// colore nella prima foto è l'inchiostro composto, il suo colore nella seconda
// è il fondo composto, gradiente e veline comprese. Nessun modello, solo ciò
// che il browser ha davvero disegnato.
//
// ⚠️ E ANCHE QUESTA STRADA HA IL SUO CONTROLLO POSITIVO. Il ritaglio di una
// fotografia si può sbagliare in un modo che non dà nessun errore: se le
// coordinate fossero del documento invece che della finestra, su una pagina
// scorsa si fotograferebbe un altro pezzo di pagina e i numeri sarebbero
// inventati con la stessa faccia. Quindi prima di bucare qualsiasi cosa si
// scorre la pagina, si appiccica un francobollo di colore noto in un punto noto
// della finestra, lo si fotografa con la stessa formula e si controlla che il
// colore sia quello. Se non torna, non si buca niente e si dice perché.
//
// ── COSA NON PUÒ VEDERE, ANCORA ──
//  · un testo le cui lettere sono tutte più sottili di un pixel pieno: il
//    «cuore» della lettera non esiste, e la misura risulta più clemente del
//    vero. Sbaglia dalla parte che NON inventa difetti.
//  · un elemento che contiene altri elementi con testo: si misura solo il
//    rettangolo dei suoi nodi di testo PROPRI, e se non ne ha si lascia stare.
//  · ⚠️ SOPRA UN GRADIENTE, IL NUMERO È UN PUNTO SOLO. Si legge il pixel dove
//    il testo copre di più, che è un punto VERO della sfumatura ma non per
//    forza il PEGGIORE: se una scritta bianca attraversa un gradiente che va
//    dal viola scuro al lilla chiaro, il punto peggiore sta all'estremo
//    chiaro e questa sonda potrebbe averne letto un altro. Quindi un rapporto
//    misurato su un fondo sfumato è un LIMITE SUPERIORE ottimista: il vero
//    può solo essere uguale o peggiore, mai migliore.
//  · uno stato che nessuno apre (un menu chiuso, un dialogo mai evocato).
// ─────────────────────────────────────────────────────────────────────────────
import { appendFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO CHE SI SCRIVE MAN MANO (23/8).
//
// ⚠️ LA SERA DEL 22/8 QUESTA SONDA HA MISURATO 4.836 ELEMENTI E NON NE HA
// SALVATO NEMMENO UNO. Il browser è morto sull'ULTIMA pagina della corsa —
// il journal della macchina lo registra alle 23:06:23, con la sessione a 8,5 GB
// di picco e lo scambio su disco già in uso — e siccome tutto viveva in memoria
// fino alla stampa finale, due ore e mezza di misure sono uscite dal mondo
// insieme al processo. Non è un caso raro da mettere in conto «se capita»: è la
// condizione normale di una prova lunga su una macchina che fa anche altro.
//
// Quindi ogni pagina, appena finita, scrive la sua riga QUI e non aspetta
// nessuno. Se la corsa muore a metà, chi arriva dopo trova il lavoro fatto
// invece di rifarlo.
//
// ⚠️ FUORI DAL REPOSITORY, e non per pigrizia: un file di uscita dentro
// l'albero finirebbe in un `git add`, e questo progetto ha già pagato una volta
// il prezzo di committare la roba di qualcun altro.
// ─────────────────────────────────────────────────────────────────────────────
const REGISTRO = process.env.SONDA_REGISTRO || join(tmpdir(), "contrasto-interno-parziale.jsonl");
/** Azzera il registro: una corsa nuova non eredita le righe della precedente. */
const apriRegistro = () => {
  try {
    writeFileSync(REGISTRO, "");
    return true;
  } catch (e) {
    console.log(`⚠️ il registro parziale non si apre (${e.message}): la corsa continua, ma senza rete`);
    return false;
  }
};
/**
 * Una riga per pagina, appena la pagina è finita.
 *
 * ⚠️ SI SCRIVE E SI CHIUDE, SENZA BUFFER. `appendFileSync` arriva sul disco
 * prima di tornare: un flusso aperto con la sua coda in memoria avrebbe
 * esattamente il difetto che questo registro esiste per curare — la coda muore
 * col processo, e le ultime pagine (cioè quelle vicine all'incidente, cioè le
 * uniche che servono a capirlo) sono proprio quelle che si perdono.
 */
const scriviRegistro = (riga) => {
  try {
    appendFileSync(REGISTRO, JSON.stringify(riga) + "\n");
  } catch {
    // Un registro che non si scrive non deve fermare la misura: la misura è il
    // lavoro, il registro è la rete. Si dice a fine corsa, contando le righe.
  }
};

// ── LE MANOPOLE ──────────────────────────────────────────────────────────────
// Servono a chi indaga, non alla CI: di regola sono tutte accese.
const SOLO_DESKTOP = process.env.SONDA_SOLO_DESKTOP === "1";
const BUCA_CIECHE = process.env.SONDA_BUCA !== "0";
/** Quante cieche si bucano per pagina. Oltre, si STAMPA quante se ne lasciano. */
const MAX_BUCHI = Number(process.env.SONDA_MAX_BUCHI || 40);
/** Un filtro sul percorso, per rimisurare una pagina sola durante l'indagine. */
const SOLO = process.env.SONDA_SOLO || "";

// ─────────────────────────────────────────────────────────────────────────────
// LE PAGINE. Ognuna è una superficie che NON compare nell'elenco delle due
// sonde di stasera. Dove serve una sessione si passa dalla rotta-arnese, e il
// perché è scritto accanto.
// ─────────────────────────────────────────────────────────────────────────────
const PAGINE = [
  // ── L'EDITOR ───────────────────────────────────────────────────────────────
  // La superficie più grande del prodotto, e nessuna delle due sonde la apre.
  // `apriEditorReale` la apre su un progetto finto ma vero per l'applicazione:
  // è la strada che usano già dodici suite, non una scorciatoia nuova.
  {
    percorso: "/editor/e2e-reale",
    che: "l'editor su un progetto vero",
    apri: async (pagina) => {
      await apriEditorReale(pagina);
    },
  },
  // ── VOCE 255, tranche 1: LA SEZIONE APP ENTRA NEL REGISTRO ─────────────────
  // Il pannello App (apps-sidebar.tsx, `apps-panel`) è una superficie
  // dell'editor: la sonda lo apre (bottone «App» della barra laterale) e lo
  // misura nei due temi, come il resto dell'editor. Il percorso porta un
  // segnaposto nella query solo per distinguere l'etichetta: la rotta è la
  // stessa pagina, e l'arrivo-check resta valido.
  {
    percorso: "/editor/e2e-reale?pannello=app",
    che: "la sezione App dell'editor, aperta",
    apri: async (pagina) => {
      await apriEditorReale(pagina);
      await pagina.locator('[data-testid="sidebar-apps"]').click();
      await pagina
        .locator('[data-testid="apps-panel"]')
        .waitFor({ state: "visible", timeout: 20_000 });
    },
  },
  // La demo è l'unica superficie dell'editor senza account: stesso codice,
  // stato diverso (i divieti della demo accendono cartelli che l'editor vero
  // non mostra mai).
  { percorso: "/demo", che: "l'editor in demo, senza account", attendiEditor: true },

  // ── LO STUDIO VIDEO ────────────────────────────────────────────────────────
  // ⚠️ In cima al file c'è scritto che «il guscio di questa pagina è scritto a
  // mano ed è CHIARO» e che perciò «i colori qui dentro non possono passare dai
  // token». È esattamente la forma del difetto che si sta cercando.
  { percorso: "/video", che: "lo Studio Video" },
  { percorso: "/converti-video-audio", che: "la pagina-strumento della conversione audio" },

  // ── GLI ARTICOLI DEL BLOG ──────────────────────────────────────────────────
  // `/blog` (l'elenco) è nell'elenco della sonda di marketing; i due articoli
  // no, e sono un impianto tipografico diverso.
  { percorso: "/blog/png-jpg-webp-svg-quale-formato-usare", che: "il primo articolo del blog" },
  { percorso: "/blog/misure-immagini-social-2026", che: "il secondo articolo del blog" },

  // ── IL CRUSCOTTO, DIETRO LA SESSIONE ───────────────────────────────────────
  // `/dev/dashboard-vera` monta il layout `(dashboard)` VERO — testata e barra
  // laterale comprese — dentro un `SessionProvider` annidato. È la sola strada
  // che funziona senza falsificare una sessione.
  { percorso: "/dev/dashboard-vera", che: "il cruscotto autenticato (layout vero)" },
  ...["home", "progetti", "template", "ai-studio", "brand-kit", "pubblica",
      "comunita", "account", "bacheca", "analytics", "attivita"].map((s) => ({
    percorso: `/dev/dashboard-vera/${s}`,
    che: `il layout del cruscotto, schermata «${s}»`,
  })),

  // Le anteprime che montano i COMPONENTI VERI delle schermate interne.
  { percorso: "/dev/dashboard-preview", che: "la Dashboard V2 (componenti veri)" },
  { percorso: "/dev/account-preview", che: "la pagina Account" },
  { percorso: "/dev/analytics-preview", che: "le statistiche" },
  { percorso: "/dev/attivita-preview", che: "l'attività" },
  { percorso: "/dev/board-preview", che: "le bacheche" },
  { percorso: "/dev/bacheca-preview", che: "la scheda di una bacheca" },
  { percorso: "/dev/brand-kit-preview", che: "il Brand Kit" },
  { percorso: "/dev/premi-preview", che: "i premi" },
  { percorso: "/dev/reputazione-preview", che: "la reputazione" },
  { percorso: "/dev/support-preview", che: "l'assistenza" },
  { percorso: "/dev/traguardi-preview", che: "i traguardi" },
  { percorso: "/dev/spazio-preview", che: "lo spazio occupato" },
  { percorso: "/dev/critica-preview", che: "la critica di qualità" },
  { percorso: "/dev/elaborazione-preview", che: "l'elaborazione" },
  { percorso: "/dev/genera-preview", che: "la generazione di immagini" },
  { percorso: "/dev/confronto-preview", che: "il confronto fra versioni" },
  { percorso: "/dev/recesso-preview", che: "il recesso" },
  { percorso: "/dev/conferma-ordine-preview", che: "la conferma d'ordine" },
  { percorso: "/dev/invito-preview", che: "l'invito" },
  { percorso: "/dev/modelli-pro-preview", che: "i modelli pro" },
  { percorso: "/dev/data-outage-preview", che: "il guasto dei dati" },
  { percorso: "/dev/error-preview", che: "la schermata d'errore" },
  { percorso: "/dev/consenso-oauth-preview", che: "il consenso OAuth" },
  { percorso: "/dev/blog-copertina-preview", che: "la copertina di un articolo" },
  { percorso: "/dev/tema", che: "la vetrina dei token del tema" },

  // ── ALTRE PUBBLICHE FUORI DAI DUE ELENCHI ──────────────────────────────────
  { percorso: "/contatti", che: "i contatti" },
  { percorso: "/recesso", che: "il recesso" },
  { percorso: "/messages", che: "i messaggi privati (da sloggato)" },
  { percorso: "/modelli/post-instagram", che: "una categoria di modelli" },
  { percorso: "/attestato/token-non-valido", che: "un attestato con token rotto" },
  // Guardate da `test-accessibility.mjs` con axe, MAI misurate sui pixel: axe
  // rinuncia in silenzio quando non sa calcolare il fondo, ed è quasi sempre.
  { percorso: "/gallery", che: "la galleria pubblica" },
  { percorso: "/sign-in", che: "l'accesso" },
  { percorso: "/sign-up", che: "la registrazione" },
];

/**
 * Le rotte che questa sonda NON apre, e il motivo. Si stampano a ogni corsa.
 *
 * ⚠️ Un elenco di ciò che non si guarda è la metà che manca a ogni misura: senza,
 * «nessun difetto» e «non ho guardato» hanno esattamente lo stesso aspetto.
 */
const NON_APERTE = [
  ["/d/[id]", "pretende un progetto pubblicato vero: senza database non esiste nessun id"],
  ["/u/[handle]", "pretende un profilo vero"],
  ["/board/[id]", "pretende una bacheca vera, e la rotta è dietro la sessione"],
  ["/collaboration/[projectId]", "pretende un progetto condiviso vero"],
  ["/attestato/[token]", "pretende un token firmato vero (il token rotto invece si misura)"],
  ["/invito/[token]", "pretende un invito vero"],
  ["/review/[token]", "pretende una revisione vera"],
  ["/planner/live/[slug]", "pretende una diretta vera"],
  ["/oauth/authorize", "pretende i parametri di un client registrato"],
  ["/admin e /admin/tickets", "vietate da questo incarico: un altro agente ci sta scrivendo adesso"],
  ["/acquista, /termini, /privacy, /beta", "un altro agente le sta RIPARANDO stasera: misurarle qui produrrebbe un elenco di debito che litiga con la sua correzione"],
  ["(auth)/forgot-password, reset-password, verify-email", "pretendono un token di posta vero"],
];

const SCHERMI = SOLO_DESKTOP
  ? [{ nome: "desktop", width: 1280, height: 900 }]
  : [
      { nome: "desktop", width: 1280, height: 900 },
      { nome: "telefono", width: 390, height: 844 },
    ];

const TEMI = [
  { nome: "giorno", schema: "light" },
  { nome: "notte", schema: "dark" },
];

/** Quante volte si rimisura la stessa pagina per escludere una misura ballerina. */
const PASSATE = 2;
/** Quante coppie di passate si concedono a una pagina prima di dichiararla mossa. */
const TENTATIVI_STABILITA = Number(process.env.SONDA_TENTATIVI || 4);

// ─────────────────────────────────────────────────────────────────────────────
// IL DEBITO GIÀ IN PAGINA IL 22/8, MISURATO E SCRITTO QUI.
//
// ⚠️ VUOTO ALLA PRIMA CONSEGNA, E NON È UNA DIMENTICANZA. Questo incarico dice
// «NON RIPARARE NIENTE: misuri e riferisci», e stasera ci sono già due decisioni
// di grafica aperte. Registrare il debito qui dentro senza che nessuno l'abbia
// letto vorrebbe dire chiudere la questione da solo. Il numero misurato sta nel
// rapporto; l'elenco si riempie quando Marco avrà deciso che cosa si ripara e
// che cosa si accetta, ed è allora che questa sonda diventa un cancello.
// Finché è vuoto, la sonda MISURA e stampa, e non è rossa per il debito: lo
// dice, invece, con la riga «da decidere» in fondo.
// ─────────────────────────────────────────────────────────────────────────────
const DEBITO_NOTO = [];
const chiaveDebito = (d) => `${d.pagina}${d.tema === "notte" ? " [notte]" : ""} · ${d.elemento} · ${d.colori}`;
const DEBITO_PER_FIRMA = new Map(DEBITO_NOTO.map((d) => [chiaveDebito(d), d]));

const fallite = [];
const trovati = [];   // tutto quello che sta sotto il minimo
const bucati = [];    // i punti ciechi che si è riusciti a misurare
const restano = [];   // i punti ciechi che restano
const nonAperte = []; // le pagine che hanno reindirizzato o non hanno risposto
const interrotte = []; // le pagine su cui la misura è saltata a metà (23/8)
const vuote = [];     // le pagine aperte in cui non c'era NIENTE da misurare
let elementiMisurati = 0;
let pagineMisurate = 0;
const misuratiPerTema = new Map(TEMI.map((t) => [t.nome, 0]));
const fondoDiGiorno = new Map();

// ─────────────────────────────────────────────────────────────────────────────
// LA SONDA. Tutto il lavoro vive dentro il browser: la tela, la catena degli
// sfondi e il calcolo. Fuori resta il confronto con le soglie e la stampa.
// ─────────────────────────────────────────────────────────────────────────────
const SONDA = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 8;
  const ctx = cv.getContext("2d", { willReadFrequently: true });

  const dipingi = (colore, sotto) => {
    ctx.clearRect(0, 0, 8, 8);
    if (sotto) {
      ctx.fillStyle = sotto;
      ctx.fillRect(0, 0, 8, 8);
    }
    ctx.fillStyle = colore;
    ctx.fillRect(0, 0, 8, 8);
    const d = ctx.getImageData(4, 4, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const esa = (p) => "#" + p.map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("");
  const luminosita = ([r, g, b]) => {
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const rapporto = (a, b) => {
    const l1 = luminosita(a);
    const l2 = luminosita(b);
    const [alto, basso] = l1 > l2 ? [l1, l2] : [l2, l1];
    return +((alto + 0.05) / (basso + 0.05)).toFixed(2);
  };
  // Il calcolo del rapporto è anche fuori, per la fase delle fotografie.
  window.__sondaRapporto = rapporto;

  const TRASPARENTE = (c) => !c || c === "transparent" || /rgba\(0,\s*0,\s*0,\s*0\)/.test(c);
  const opaco = (c) => {
    if (TRASPARENTE(c)) return false;
    const m = /^rgba?\([^)]*?,\s*([\d.]+)\s*\)$/.exec(c);
    return !m || Number(m[1]) >= 1;
  };

  /**
   * Il fondo vero sotto un elemento: si dipinge TUTTA la catena, dall'alto in
   * giù, e l'alfa lo compone la tela. Fermarsi al primo sfondo «non
   * trasparente» e dipingerlo su una tela vuota fa leggere un inchiostro al 4%
   * come se fosse pieno — è come si dichiara 1,03 su un testo che ne ha 15.
   */
  const fondoDi = (elemento) => {
    const catena = [];
    for (let n = elemento; n && n.nodeType === 1; n = n.parentElement) catena.unshift(n);

    let inizio = 0;
    catena.forEach((n, i) => {
      if (opaco(getComputedStyle(n).backgroundColor)) inizio = i;
    });

    const motivi = [];
    for (let i = inizio; i < catena.length; i += 1) {
      const n = catena[i];
      const s = getComputedStyle(n);
      const nome = n.tagName.toLowerCase() + (n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/)[0] : "");
      if (s.backgroundImage !== "none") motivi.push(`sfondo a immagine o gradiente su ${nome}`);
      if (Number(s.opacity) < 1) motivi.push(`opacity ${s.opacity} su ${nome}`);
      if (s.filter !== "none") motivi.push(`filter su ${nome}`);
      if (s.mixBlendMode !== "normal") motivi.push(`mix-blend-mode su ${nome}`);
      if (s.backdropFilter && s.backdropFilter !== "none") motivi.push(`backdrop-filter su ${nome}`);
      for (const pseudo of ["::before", "::after"]) {
        const p = getComputedStyle(n, pseudo);
        if (p.content !== "none" && p.position === "absolute" && (p.backgroundImage !== "none" || !TRASPARENTE(p.backgroundColor))) {
          motivi.push(`velina ${pseudo} su ${nome}`);
        }
      }
    }

    ctx.clearRect(0, 0, 8, 8);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 8, 8);
    for (let i = 0; i < catena.length; i += 1) {
      const c = getComputedStyle(catena[i]).backgroundColor;
      if (!TRASPARENTE(c)) {
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 8, 8);
      }
    }
    const d = ctx.getImageData(4, 4, 1, 1).data;
    return { rgb: [d[0], d[1], d[2]], motivi };
  };

  const percorso = (elemento) => {
    const pezzi = [];
    for (let n = elemento; n && n.nodeType === 1 && pezzi.length < 4; n = n.parentElement) {
      const cls = typeof n.className === "string" && n.className.trim()
        ? "." + n.className.trim().split(/\s+/).slice(0, 2).join(".")
        : "";
      pezzi.unshift(n.tagName.toLowerCase() + (n.id ? "#" + n.id : "") + cls);
      if (n.tagName === "MAIN" || n.tagName === "HEADER" || n.tagName === "FOOTER") break;
    }
    return pezzi.join(" > ");
  };

  const IGNORA_TAG = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TITLE", "OPTION", "TEMPLATE", "svg", "path"]);

  /**
   * Il rettangolo dei nodi di testo PROPRI di un elemento, il più grande.
   * Serve alla fase delle fotografie: fotografare la scatola dell'elemento
   * prenderebbe anche il testo dei figli, e il pixel «che cambia di più»
   * potrebbe essere di un altro.
   */
  const rettangoloDelTesto = (elemento) => {
    let migliore = null;
    for (const n of elemento.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const box of r.getClientRects()) {
        if (box.width < 4 || box.height < 4) continue;
        if (!migliore || box.width * box.height > migliore.width * migliore.height) {
          migliore = { x: box.x, y: box.y, width: box.width, height: box.height };
        }
      }
    }
    return migliore;
  };

  const misuraElemento = (elemento) => {
    if (IGNORA_TAG.has(elemento.tagName)) return null;
    const testo = [...elemento.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join("")
      .trim();
    if (!testo) return null;

    const s = getComputedStyle(elemento);
    if (s.display === "none" || s.visibility === "hidden") return null;
    const r = elemento.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return null;

    const corpo = parseFloat(s.fontSize);
    const peso = Number(s.fontWeight) || (s.fontWeight === "bold" ? 700 : 400);
    const grande = corpo >= 24 || (corpo >= 18.66 && peso >= 700);
    const comune = {
      percorso: percorso(elemento),
      testo: testo.replace(/\s+/g, " ").slice(0, 40),
      corpo,
      peso,
      grande,
      minimo: grande ? 3 : 4.5,
    };

    // Testo reso invisibile a posta (titoli a gradiente): il colore che si vede
    // non è `color`, è la sfumatura sotto. La catena non lo sa; la fotografia sì.
    const testoAGradiente =
      s.webkitTextFillColor && /rgba\(0,\s*0,\s*0,\s*0\)/.test(s.webkitTextFillColor);
    if (/rgba\([^)]*,\s*0\s*\)$/.test(s.color) && !testoAGradiente) return null;

    const fondo = fondoDi(elemento);
    const motivi = [...fondo.motivi];
    if (testoAGradiente) motivi.push("testo a gradiente (-webkit-text-fill-color trasparente)");

    if (motivi.length) {
      return { ...comune, nonMisurabile: [...new Set(motivi)], rettangolo: rettangoloDelTesto(elemento) };
    }

    const colore = dipingi(s.color, esa(fondo.rgb));
    return {
      ...comune,
      coloreTesto: esa(colore),
      coloreFondo: esa(fondo.rgb),
      rapporto: rapporto(colore, fondo.rgb),
      nonMisurabile: null,
    };
  };

  // ── I CONTROLLI POSITIVI ──────────────────────────────────────────────────
  // Se questi non tornano, ogni altro numero di questa pagina è inventato.
  const controlli = () => {
    const scatola = document.createElement("div");
    scatola.setAttribute("style", "position:fixed;left:-10000px;top:0;width:240px;background:#FFFFFF;z-index:-1");
    scatola.innerHTML = `
      <div data-c="bianco su nero"        style="background:#000000;color:#FFFFFF;font-size:16px">Ag</div>
      <div data-c="grigio su bianco"      style="background:#FFFFFF;color:#767676;font-size:16px">Ag</div>
      <div data-c="uno strato al 50%"     style="background:rgba(0,0,0,.5);color:#000000;font-size:16px">Ag</div>
      <div style="background:rgba(0,0,0,.5)"><div style="background:transparent"><div
           data-c="strati vuoti in mezzo" style="background:transparent;color:#000000;font-size:16px">Ag</div></div></div>
      <div style="background:rgba(0,0,0,.5)"><div
           data-c="due strati al 50%"     style="background:rgba(0,0,0,.5);color:#FFFFFF;font-size:16px">Ag</div></div>
      <div data-c="testo translucido"     style="background:#FFFFFF;color:rgba(0,0,0,.5);font-size:16px">Ag</div>`;
    document.body.appendChild(scatola);
    const letti = {};
    for (const n of scatola.querySelectorAll("[data-c]")) {
      const m = misuraElemento(n);
      letti[n.dataset.c] = m ? m.rapporto : null;
    }
    scatola.remove();
    return letti;
  };

  const tarature = controlli();

  const misure = [];
  let seme = 0;
  for (const elemento of document.body.querySelectorAll("*")) {
    const m = misuraElemento(elemento);
    if (!m) continue;
    // Le cieche prendono un contrassegno, così la fase delle fotografie
    // ritrova ESATTAMENTE l'elemento invece di ricercarlo per selettore.
    if (m.nonMisurabile && m.rettangolo) {
      const id = `s${seme++}`;
      elemento.setAttribute("data-sonda-id", id);
      m.id = id;
    }
    misure.push(m);
  }
  return { tarature, misure };
};

const STATO_TEMA = () => ({
  tema: document.documentElement.dataset.tema,
  scelta: document.documentElement.dataset.sceltaTema,
  dark: document.documentElement.classList.contains("dark"),
  schema: document.documentElement.style.colorScheme,
  fondoToken: getComputedStyle(document.documentElement).getPropertyValue("--background").trim(),
});

const TARATURE = [
  { nome: "bianco su nero", min: 20.95, max: 21.05 },
  { nome: "grigio su bianco", min: 4.49, max: 4.59 },
  { nome: "uno strato al 50%", min: 5.15, max: 5.45 },
  { nome: "due strati al 50%", min: 10.15, max: 10.75 },
  { nome: "testo translucido", min: 3.85, max: 4.05 },
];

// ─────────────────────────────────────────────────────────────────────────────
// LA FASE DELLE FOTOGRAFIE: il buco nei punti ciechi.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Legge TRE fotografie dello stesso ritaglio — col testo, senza, di nuovo col
 * testo — e ne ricava il contrasto vero.
 *
 * ⚠️ LA TERZA FOTOGRAFIA È UN CONTROLLO, NON UNA RIPETIZIONE. Il metodo si
 * regge su un'ipotesi: che fra i due scatti sia cambiato SOLO il testo. Su un
 * elemento che si anima — un fondo a gradiente in movimento, un `animate-pulse`,
 * una transizione ancora in corso — quell'ipotesi è falsa: cambia tutto, il
 * «pixel che cambia di più» capita a caso, e ne esce un numero preciso e
 * inventato. Peggio di una misura mancante, perché ha l'aria di una misura.
 * Il terzo scatto rimette il testo dov'era: se non ritorna uguale al primo,
 * quello che si è mosso non era il testo, e la misura si BUTTA.
 */
const LEGGI_FOTO = async ([b64a, b64b, b64c]) => {
  // ⚠️ NIENTE `fetch("data:…")`: la CSP del sito ha un `connect-src` che lo
  // vieta, e l'errore che ne esce («Failed to fetch») non parla di CSP. Si
  // decodifica il base64 a mano in un `Uint8Array` — nessuna richiesta di rete,
  // quindi nessuna direttiva da rispettare.
  const carica = async (b64) => {
    const bin = atob(b64);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) buf[i] = bin.charCodeAt(i);
    const bmp = await createImageBitmap(new Blob([buf], { type: "image/png" }));
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(bmp, 0, 0);
    return x.getImageData(0, 0, bmp.width, bmp.height);
  };
  const A = await carica(b64a);
  const B = await carica(b64b);
  const C = await carica(b64c);
  if (A.width !== B.width || A.height !== B.height) return null;
  if (A.width !== C.width || A.height !== C.height) return null;

  // Il primo e il terzo scatto sono lo STESSO stato: se non coincidono, fra i
  // tre la pagina si è mossa da sola e il confronto col secondo non vuol dire
  // niente. Si tollera il rumore di codifica (2 livelli su 255 per canale),
  // non un fondo che cammina.
  let mosso = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d =
      Math.abs(A.data[i] - C.data[i]) +
      Math.abs(A.data[i + 1] - C.data[i + 1]) +
      Math.abs(A.data[i + 2] - C.data[i + 2]);
    if (d > mosso) mosso = d;
  }
  if (mosso > 6) return { mosso };

  // Il pixel che cambia di più fra «col testo» e «senza testo» è il cuore
  // della lettera: lì la copertura è massima, e il colore letto è l'inchiostro
  // composto. Nella seconda foto, lo stesso pixel è il fondo composto — con
  // dentro il gradiente, la velina e l'`opacity` che la catena non sa dipingere.
  let miglior = -1;
  let indice = -1;
  for (let i = 0; i < A.data.length; i += 4) {
    const d =
      Math.abs(A.data[i] - B.data[i]) +
      Math.abs(A.data[i + 1] - B.data[i + 1]) +
      Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d > miglior) {
      miglior = d;
      indice = i;
    }
  }
  // Meno di 12 su 765 vuol dire che il testo non è cambiato: o non c'era, o la
  // fotografia ha preso un altro pezzo di pagina. Non si inventa un numero.
  if (miglior < 12) return { differenza: miglior };
  const testo = [A.data[indice], A.data[indice + 1], A.data[indice + 2]];
  const fondo = [B.data[indice], B.data[indice + 1], B.data[indice + 2]];
  const esa = (p) => "#" + p.map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("");
  return {
    differenza: miglior,
    coloreTesto: esa(testo),
    coloreFondo: esa(fondo),
    rapporto: window.__sondaRapporto(testo, fondo),
  };
};

/**
 * Il francobollo di controllo: un quadrato di colore noto in un punto noto
 * della FINESTRA. Serve a sapere se il ritaglio delle fotografie parla in
 * coordinate della finestra o del documento — una differenza che, su una
 * pagina scorsa, produce numeri inventati senza dare nessun errore.
 */
const CONTROLLO_FOTO = "#123456";
const metti = () => {
  const d = document.createElement("div");
  d.id = "sonda-francobollo";
  d.setAttribute(
    "style",
    `position:fixed;left:0;top:0;width:24px;height:24px;background:${"#123456"};z-index:2147483647;pointer-events:none`,
  );
  document.body.appendChild(d);
};
const togli = () => document.getElementById("sonda-francobollo")?.remove();

/** Fotografa un ritaglio e ne restituisce il base64. */
const foto = async (pagina, clip) => {
  const b = await pagina.screenshot({ clip, type: "png" });
  return b.toString("base64");
};

/**
 * Un lavoro sulla pagina che NON può far cadere il processo.
 *
 * ⚠️ SERVE ESATTAMENTE DOVE STA IL SOCCORSO. Ripulire dopo un guasto vuol dire,
 * per definizione, lavorare su una pagina che si è appena comportata male: può
 * essere navigata, chiusa, o non esistere più perché è morto il browser. Un
 * `evaluate` nudo lì dentro trasforma «una pagina è saltata» in «la corsa è
 * finita» — che è il modo in cui il 22/8 sono andate perse 4.836 misure.
 */
const pulisci = async (pagina, lavoro) => {
  try {
    await pagina.evaluate(lavoro);
  } catch {
    // La pagina non c'è più: non c'era niente da ripulire, e chi ci ha provato
    // non deve pagarlo. Il motivo vero lo riferisce chi ha catturato il guasto.
  }
};

/**
 * ⚠️ QUANDO IL BUCO NON SI FA, I PUNTI CIECHI TORNANO NELL'ELENCO. La prima
 * versione, se la taratura del ritaglio falliva, usciva senza scriverli da
 * nessuna parte: la riga finale diceva «punti ciechi rimasti: 0» proprio sulla
 * pagina dove non se n'era misurato nemmeno uno. È il difetto che questa sonda
 * esiste per cercare, commesso dalla sonda: un «non ho guardato» travestito da
 * «non c'è niente».
 */
const rinuncia = (cieche, etichetta, motivo) => {
  for (const c of cieche) {
    restano.push(`${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (non bucato: ${motivo})`);
  }
  return { letti: [], saltati: cieche.length, motivoStop: `${motivo} — ${cieche.length} punti ciechi non bucati` };
};

/**
 * Buca i punti ciechi di una pagina con i pixel veri.
 * Restituisce `{ letti, saltati, motivoStop }`.
 */
const bucaCieche = async (pagina, cieche, etichetta) => {
  const letti = [];
  if (!cieche.length) return { letti, saltati: 0, motivoStop: null };

  // ── IL CONTROLLO POSITIVO DEL RITAGLIO ──────────────────────────────────
  // Si scorre la pagina APPOSTA: a scroll zero le due convenzioni di coordinate
  // coincidono, quindi un controllo fatto lì non proverebbe niente.
  //
  // ⚠️ E LO SCORRIMENTO SI ASPETTA, PERCHÉ QUI È ANIMATO (23/8, misurato).
  // `immaginia-landing.css:57` dichiara `html { scroll-behavior: smooth }`, e
  // quel foglio arriva su tutte le pagine col guscio di marketing. Con lo
  // scorrimento morbido `window.scrollTo(0, 200)` non scorre: AVVIA
  // un'animazione, e `window.scrollY` letto nella stessa riga risponde ancora
  // **0**. Il francobollo veniva poi appeso e fotografato mentre la pagina era
  // ancora in movimento, la fotografia non lo prendeva, e la taratura falliva
  // dicendo «scorso di 0px, il francobollo #123456 è stato letto #FAF8F5».
  // Quel messaggio era la verità completa e nessuno l'ha letto: il «0px» era il
  // difetto, non un dettaglio. Sono stati buttati **venti punti ciechi** su
  // `/modelli/post-instagram` e sulle pagine col `backdrop-filter` in testata —
  // cioè, ancora una volta, un «non ho guardato» travestito da prudenza.
  //
  // `behavior: "instant"` salta l'animazione, e il giro sotto aspetta comunque
  // che `scrollY` si fermi: se un giorno qualcuno riportasse il morbido con un
  // altro meccanismo, questa taratura continuerebbe a valere.
  const scorso = await pagina.evaluate(async () => {
    // ⚠️ `document.body.scrollHeight` non basta: su alcune pagine chi scorre è
    // l'elemento radice, e leggendo solo il body si otteneva 0 — cioè una
    // taratura fatta a pagina ferma, che è esattamente quella che non prova
    // niente (a scorrimento zero le due convenzioni di coordinate coincidono).
    const alto = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    window.scrollTo({ top: Math.min(200, Math.max(0, alto - innerHeight)), left: 0, behavior: "instant" });
    let ultimo = -1;
    for (let i = 0; i < 60 && ultimo !== window.scrollY; i += 1) {
      ultimo = window.scrollY;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    return window.scrollY;
  });
  await pagina.evaluate(metti);
  // ⚠️ E POI SI ASPETTA CHE VENGA DIPINTO. Alla prima versione la fotografia
  // partiva nello stesso fotogramma in cui il francobollo era stato appeso al
  // documento: veniva letto il colore della pagina (#FAF8F5) invece del suo, la
  // taratura falliva, e **venti punti ciechi sono stati buttati** per un difetto
  // della sonda travestito da prudenza della sonda. Due fotogrammi bastano.
  await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  let convenzioneOk = false;
  try {
    const b64 = await foto(pagina, { x: 0, y: 0, width: 24, height: 24 });
    const letto = await pagina.evaluate(async (b) => {
      const bin = atob(b);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) buf[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([buf], { type: "image/png" }));
      const c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(bmp, 0, 0);
      const d = x.getImageData(12, 12, 1, 1).data;
      return "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0").toUpperCase()).join("");
    }, b64);
    convenzioneOk = letto === CONTROLLO_FOTO;
    if (!convenzioneOk) {
      await pulisci(pagina, togli);
      return rinuncia(
        cieche,
        etichetta,
        `il ritaglio delle fotografie non è tarato (scorso di ${scorso}px, il francobollo ${CONTROLLO_FOTO} è stato letto ${letto})`,
      );
    }
  } catch (e) {
    // ⚠️ QUI È MORTA LA CORSA DEL 22/8, E NON PER IL GUASTO CHE STAVA CURANDO.
    // Questa riga era `await pagina.evaluate(togli)` NUDA, dentro il `catch`:
    // quando la pagina se n'era andata davvero — browser chiuso sotto i piedi —
    // il tentativo di ripulirla RILANCIAVA, stavolta fuori da ogni `try`, e
    // l'eccezione usciva dal processo. Il risultato è che il gestore d'errore
    // ha fatto più danno dell'errore: il guasto vero costava una pagina, il suo
    // soccorso è costato l'intera misura. Il codice che ripulisce dopo un
    // guasto non può presumere che il mondo sia ancora in piedi.
    await pulisci(pagina, togli);
    return rinuncia(cieche, etichetta, `taratura del ritaglio fallita: ${e.message.split("\n")[0]}`);
  }
  await pagina.evaluate(togli);
  // Anche il ritorno in cima è istantaneo: con lo scorrimento morbido la pagina
  // resterebbe in movimento mentre si fotografano i punti ciechi, e il terzo
  // scatto di controllo butterebbe misure buone chiamandole «la pagina si muove».
  await pagina.evaluate(async () => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    let ultimo = -1;
    for (let i = 0; i < 60 && ultimo !== window.scrollY; i += 1) {
      ultimo = window.scrollY;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
  });

  const daBucare = cieche.slice(0, MAX_BUCHI);
  const saltati = cieche.length - daBucare.length;

  await pagina.addStyleTag({
    content:
      "[data-sonda-nascosto]{color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:none !important}",
  });

  for (const c of daBucare) {
    try {
      // Il rettangolo si rilegge ADESSO: fra la misura e la fotografia la
      // pagina può essersi mossa (un carattere arrivato, un'animazione finita),
      // e un ritaglio vecchio fotograferebbe il posto sbagliato.
      const clip = await pagina.evaluate((id) => {
        const el = document.querySelector(`[data-sonda-id="${id}"]`);
        if (!el) return null;
        el.scrollIntoView({ block: "center", inline: "nearest" });
        let migliore = null;
        for (const n of el.childNodes) {
          if (n.nodeType !== 3 || !n.textContent.trim()) continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          for (const box of r.getClientRects()) {
            if (box.width < 4 || box.height < 4) continue;
            if (!migliore || box.width * box.height > migliore.width * migliore.height) migliore = box;
          }
        }
        if (!migliore) return null;
        // Dentro la finestra, e con i bordi interi: un ritaglio che sborda
        // fa fallire la fotografia invece di darne una sbagliata, ma tanto
        // vale non chiederla.
        const x = Math.max(0, Math.floor(migliore.x));
        const y = Math.max(0, Math.floor(migliore.y));
        const width = Math.min(Math.ceil(migliore.width) + 1, innerWidth - x);
        const height = Math.min(Math.ceil(migliore.height) + 1, innerHeight - y);
        if (width < 4 || height < 4) return null;
        return { x, y, width, height };
      }, c.id);
      if (!clip) {
        restano.push(`${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (il rettangolo del testo non è più in finestra)`);
        continue;
      }

      const conTesto = await foto(pagina, clip);
      await pagina.evaluate((id) => document.querySelector(`[data-sonda-id="${id}"]`)?.setAttribute("data-sonda-nascosto", "1"), c.id);
      const senzaTesto = await foto(pagina, clip);
      await pagina.evaluate((id) => document.querySelector(`[data-sonda-id="${id}"]`)?.removeAttribute("data-sonda-nascosto"), c.id);
      // Il ritorno allo stato di partenza, fotografato: vedi LEGGI_FOTO.
      const dinuovo = await foto(pagina, clip);

      const esito = await pagina.evaluate(LEGGI_FOTO, [conTesto, senzaTesto, dinuovo]);
      if (esito && esito.mosso !== undefined) {
        restano.push(
          `${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (la pagina si muove fra una foto e l'altra: scarto ${esito.mosso}, misura buttata)`,
        );
        continue;
      }
      if (!esito || esito.rapporto === undefined) {
        restano.push(
          `${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (il testo non cambia fra le due foto: differenza ${esito ? esito.differenza : "?"})`,
        );
        continue;
      }
      letti.push({ ...c, ...esito, daFoto: true });
    } catch (e) {
      restano.push(`${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (fotografia fallita: ${e.message})`);
    }
  }
  for (const c of cieche.slice(MAX_BUCHI)) {
    restano.push(`${etichetta}: ${c.percorso} — ${c.nonMisurabile.join(", ")} (oltre il tetto di ${MAX_BUCHI} per pagina)`);
  }
  return { letti, saltati, motivoStop: null };
};

/**
 * Tutto quello che si fa su UNA pagina, in una funzione sua.
 *
 * ⚠️ ERA IN LINEA DENTRO IL DOPPIO CICLO, ED È PER QUESTO CHE UN GUASTO SU UNA
 * PAGINA COSTAVA TUTTE LE ALTRE (23/8). Con il corpo dentro il ciclo non c'era
 * un posto dove mettere una rete: il `try` avrebbe dovuto abbracciare 150 righe
 * e i cinque `continue` che le attraversano. Estratta, la rete diventa una riga
 * sola nel chiamante, e i `continue` diventano `return` — cioè «questa pagina
 * finisce qui», che è quello che volevano dire fin dall'inizio.
 *
 * Chiudere la pagina NON è compito suo: se ne occupa il chiamante nel `finally`,
 * perché una pagina va chiusa anche — soprattutto — quando la misura è saltata.
 */
const misuraUnaPagina = async (pagina, voce, schermo, tema, etichetta) => {
  try {
    if (voce.apri) await voce.apri(pagina);
    else await pagina.goto(`${BASE_URL}${voce.percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  } catch (e) {
    nonAperte.push(`${etichetta}: non si apre — ${e.message.split("\n")[0]}`);
    console.log(`SALTATA · ${etichetta}: non si apre`);
    return;
  }

  // ⚠️ SI CONTROLLA DOVE SI È ATTERRATI. Il cruscotto vero rimanda al
  // login: una misura fatta lì direbbe «zero difetti sul cruscotto» avendo
  // guardato una pagina d'accesso. È il difetto di stasera con parole nuove.
  const arrivo = new URL(pagina.url()).pathname;
  if (arrivo !== new URL(voce.percorso, BASE_URL).pathname) {
    nonAperte.push(`${etichetta}: reindirizza a ${arrivo} — non è la pagina che credevo di misurare`);
    console.log(`SALTATA · ${etichetta}: reindirizza a ${arrivo}`);
    return;
  }

  if (voce.attendiEditor) {
    try {
      await pagina.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    } catch {
      nonAperte.push(`${etichetta}: l'editor non si è montato entro 45s`);
      console.log(`SALTATA · ${etichetta}: l'editor non si monta`);
      return;
    }
  }

  await pagina.evaluate(() => document.fonts.ready);
  await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // ⚠️ E POI SI ASPETTA CHE I COLORI SI FERMINO. Due fotogrammi bastano ai
  // caratteri, non alle TRANSIZIONI: il selettore del tema nella testata del
  // cruscotto ha una transizione sul fondo, e misurandolo a metà corsa la
  // prima passata leggeva 4,77 e la seconda 5,29 sullo stesso elemento. Una
  // sonda che dà due numeri diversi sulla stessa pagina non ha trovato un
  // difetto: è lei il difetto, e ogni suo verde varrebbe un lancio di dadi.
  // Mezzo secondo copre le transizioni di questo prodotto (150–300 ms).
  await pagina.waitForTimeout(500);
  await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  // ── LA CONTROPROVA DEL TEMA, A DUE BRACCIA ──────────────────────────
  const stato = await pagina.evaluate(STATO_TEMA);
  const chiaveFondo = `${voce.percorso}|${schermo.nome}`;
  const sbagliati = [];
  if (stato.tema !== tema.nome) sbagliati.push(`data-tema=${stato.tema} invece di ${tema.nome}`);
  if (stato.scelta !== tema.nome) sbagliati.push(`data-scelta-tema=${stato.scelta} invece di ${tema.nome}`);
  if (stato.dark !== (tema.nome === "notte")) sbagliati.push(`classe dark=${stato.dark}`);
  if (stato.schema !== tema.schema) sbagliati.push(`color-scheme=${stato.schema} invece di ${tema.schema}`);
  if (!stato.fondoToken) sbagliati.push("il token --background non è risolto: il CSS del tema non c'è");
  if (tema.nome === "giorno") {
    fondoDiGiorno.set(chiaveFondo, stato.fondoToken);
  } else {
    const diGiorno = fondoDiGiorno.get(chiaveFondo);
    if (diGiorno === undefined) sbagliati.push("manca la misura del giorno con cui confrontare");
    else if (diGiorno === stato.fondoToken) {
      sbagliati.push(`--background identico al giorno (${stato.fondoToken}): la tavolozza notturna non è arrivata al CSS`);
    }
  }
  if (sbagliati.length) {
    fallite.push(`${etichetta}: TEMA NON APPLICATO — ${sbagliati.join(" · ")}`);
    console.log(`FAIL · ${etichetta}: il tema ${tema.nome} non è sulla pagina, nessun numero è affidabile`);
    for (const riga of sbagliati) console.log(`         ${riga}`);
    return;
  }

  // ── LE PASSATE, E L'ATTESA CHE LA PAGINA LA SMETTA DI MUOVERSI ───────────
  // ⚠️ DUE PASSATE ATTACCATE NON BASTAVANO, e il 22/8 hanno dichiarato
  // «misura instabile» su DICIASSETTE aperture del cruscotto. I ballerini erano
  // sempre gli stessi tre bottoni — `button.sel-tema-voce`, il selettore del
  // tema in testata — e saltavano da 5,84 a 1,09 e ritorno: è il bottone scelto
  // che perde `bg-primary` tenendosi `text-primary-foreground`, cioè bianco su
  // bianco, per la manciata di fotogrammi in cui React sistema quale voce è
  // quella scelta. Un lampo vero, ma di montaggio, non un difetto di grafica.
  //
  // La cura NON è allargare la tolleranza: quella cancellerebbe anche i
  // ballerini veri, cioè esattamente i difetti che questa sonda cerca. La cura
  // è ASPETTARE che la pagina si fermi e poi misurare. Si rimisura finché due
  // passate consecutive non dicono la stessa cosa, con mezzo secondo in mezzo;
  // se dopo tutti i tentativi ancora si muove, allora sì che la pagina non è
  // ferma e il verdetto «instabile» è meritato.
  //
  // ⚠️ E SI TIENE L'ULTIMA COPPIA, non la prima passata di sempre: la prima è
  // proprio quella scattata sulla pagina che si stava ancora componendo.
  let passate = [];
  let ballerini = [];
  const chiave = (m) => `${m.percorso}|${m.testo}`;
  for (let tentativo = 0; tentativo < TENTATIVI_STABILITA; tentativo += 1) {
    if (tentativo > 0) {
      await pagina.waitForTimeout(500);
      await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    }
    const coppia = [];
    for (let i = 0; i < PASSATE; i += 1) coppia.push(await pagina.evaluate(SONDA));
    passate = coppia;
    const primi = new Map(coppia[0].misure.map((m) => [chiave(m), m]));
    ballerini = [];
    for (let i = 1; i < coppia.length; i += 1) {
      for (const m of coppia[i].misure) {
        const q = primi.get(chiave(m));
        if (!q) continue;
        if (q.rapporto !== undefined && m.rapporto !== undefined && Math.abs(q.rapporto - m.rapporto) > 0.05) {
          ballerini.push(`${m.percorso} «${m.testo}»: ${q.rapporto} poi ${m.rapporto}`);
        }
      }
    }
    if (!ballerini.length) break;
  }

  const taratureRotte = TARATURE.filter(({ nome, min, max }) => {
    const v = passate[0].tarature[nome];
    return v === null || v === undefined || v < min || v > max;
  });
  const vuotiCoerenti =
    passate[0].tarature["strati vuoti in mezzo"] === passate[0].tarature["uno strato al 50%"];
  if (taratureRotte.length || !vuotiCoerenti) {
    const dettaglio = taratureRotte.map(({ nome, min, max }) => `${nome}: ${passate[0].tarature[nome]} (atteso fra ${min} e ${max})`);
    if (!vuotiCoerenti) dettaglio.push("strati vuoti in mezzo ≠ uno strato al 50%");
    fallite.push(`${etichetta}: SONDA NON TARATA — ${dettaglio.join(" · ")}`);
    console.log(`FAIL · ${etichetta}: sonda non tarata, nessun numero di questa pagina è affidabile`);
    return;
  }

  if (ballerini.length) {
    fallite.push(`${etichetta}: misura instabile su ${ballerini.length} elementi dopo ${TENTATIVI_STABILITA} tentativi`);
    for (const riga of [...new Set(ballerini)].slice(0, 3)) console.log(`         ballerino: ${riga}`);
  }

  const misure = passate[0].misure;
  const misurabili = misure.filter((m) => m.rapporto !== undefined && !m.nonMisurabile);
  const cieche = misure.filter((m) => m.nonMisurabile && m.id);
  const ciecheSenzaRettangolo = misure.filter((m) => m.nonMisurabile && !m.id);
  for (const m of ciecheSenzaRettangolo) {
    restano.push(`${etichetta}: ${m.percorso} — ${m.nonMisurabile.join(", ")} (nessun rettangolo di testo proprio da fotografare)`);
  }

  let dalleFoto = [];
  if (BUCA_CIECHE && cieche.length) {
    const esito = await bucaCieche(pagina, cieche, etichetta);
    dalleFoto = esito.letti;
    if (esito.motivoStop) {
      fallite.push(`${etichetta}: ${esito.motivoStop}`);
      console.log(`         ${esito.motivoStop}`);
    }
  } else {
    for (const m of cieche) restano.push(`${etichetta}: ${m.percorso} — ${m.nonMisurabile.join(", ")}`);
  }
  for (const m of dalleFoto) {
    bucati.push(`${etichetta}: ${m.percorso} — ${m.nonMisurabile.join(", ")} → ${m.rapporto} (${m.coloreTesto} su ${m.coloreFondo})`);
  }

  const tutte = [...misurabili, ...dalleFoto];
  elementiMisurati += tutte.length;
  pagineMisurate += 1;
  misuratiPerTema.set(tema.nome, misuratiPerTema.get(tema.nome) + tutte.length);

  const bassi = tutte.filter((m) => m.rapporto < m.minimo);
  for (const m of bassi) {
    trovati.push({
      pagina: voce.percorso,
      che: voce.che,
      schermo: schermo.nome,
      tema: tema.nome,
      etichetta,
      ...m,
    });
  }

  // ⚠️ ZERO ELEMENTI NON È «TUTTO VERDE»: È «NON HO GUARDATO». Una pagina
  // che non offre niente da misurare passerebbe come la più pulita del
  // sito, ed è la stessa bugia della notte a zero elementi che questa sonda
  // esiste per non ripetere. Si scrive, e si conta a parte.
  if (!tutte.length) vuote.push(`${etichetta}: nessun elemento con testo proprio da misurare`);

  console.log(
    `${!tutte.length ? "VUOTA" : bassi.length ? "SOTTO" : "  ok "} · ${etichetta}: ${tutte.length} misurati` +
      `${dalleFoto.length ? ` (${dalleFoto.length} dalle fotografie)` : ""}, ` +
      `${bassi.length} sotto il minimo, ${cieche.length - dalleFoto.length} punti ciechi rimasti`,
  );

  // ── E QUI FINISCE SUL DISCO, PRIMA DI PASSARE ALLA PAGINA DOPO ───────────
  // È l'ultima riga apposta: quello che si scrive qui è già tutto verificato —
  // tema applicato, sonda tarata, misura ferma. Una pagina che non è arrivata
  // fin qui non ha una riga, e va bene così: nel registro non ci sono numeri
  // di cui non si risponde.
  scriviRegistro({
    tipo: "pagina",
    etichetta,
    percorso: voce.percorso,
    che: voce.che,
    schermo: schermo.nome,
    tema: tema.nome,
    misurati: tutte.length,
    dalleFoto: dalleFoto.length,
    ciechiRimasti: cieche.length - dalleFoto.length,
    sotto: bassi.map((m) => ({
      rapporto: m.rapporto,
      minimo: m.minimo,
      elemento: m.percorso,
      testo: m.testo,
      coloreTesto: m.coloreTesto,
      coloreFondo: m.coloreFondo,
      corpo: m.corpo,
      peso: m.peso,
      daFoto: Boolean(m.daFoto),
    })),
  });
};
// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA
// ─────────────────────────────────────────────────────────────────────────────
const registroVivo = apriRegistro();
console.log(`Registro parziale (si riempie man mano): ${REGISTRO}${registroVivo ? "" : " — NON SI APRE"}`);

// ⚠️ `let`, NON `const`: dal 23/8 il browser si può RIAPRIRE a metà corsa.
let browser = await chromium.launch(launchOptions);

/**
 * Il contesto di uno schermo e di un tema, preparato sempre allo stesso modo.
 * Esiste come funzione per una ragione sola: dopo la morte del browser va
 * rifatto identico, e due copie della stessa preparazione divergono sempre.
 */
const preparaContesto = async (schermo, tema) => {
  const c = await browser.newContext({
    viewport: { width: schermo.width, height: schermo.height },
    colorScheme: tema.schema,
  });
  await c.addInitScript(
    ([lang, scelta]) => {
      try {
        localStorage.setItem("immaginia.lang", lang);
        localStorage.setItem("immaginia.tema", scelta);
        // Il velo dell'onboarding coprirebbe mezzo editor dopo ~900ms.
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    },
    ["it", tema.nome],
  );
  await c.addCookies([{ name: "immaginia.tema", value: tema.nome, url: BASE_URL }]);
  await c.route("**/api/analytics/events", (r) =>
    r.fulfill({ status: 202, contentType: "application/json", body: "{}" }),
  );
  // ⚠️ `/dev/spazio-preview` SENZA QUESTA RIGA NON RENDE NIENTE, e il 2/9 e'
  // costata una pubblicazione. La pagina monta `SpazioCard`, che chiede
  // `/api/spazio` e fa `if (!dati) return null`: su questa macchina la rotta
  // vera non risponde (nessuna sessione, nessun database), quindi la scheda non
  // esiste e la pagina e' vuota. Le passate del telefono lo dicevano gia' —
  // «0 misurati» — e la passata del giorno su desktop e' morta con «Execution
  // context was destroyed»; la notte poi falliva per l'unica ragione che
  // restava, «manca la misura del giorno con cui confrontare».
  // ⚠️ IL DIFETTO NON ERA IL TEMA. Il riepilogo della pubblicazione diceva «il
  // tema notte non e' sulla pagina» perche' quello e' il titolo del blocco, ma
  // le sei controprove del tema erano tutte passate: l'unica riga sbagliata
  // parlava della misura mancante del giorno. Una pagina che non rende niente
  // non e' una pagina che sbaglia i colori.
  // La forma del corpo e' quella di `e2e/smoke-spazio.mjs`, che questa scheda
  // la prova davvero: qui serve solo che la scheda ESISTA per essere misurata.
  await c.route("**/api/spazio**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          usato: 100 * 1024 * 1024,
          totale: 500 * 1024 * 1024,
          perc: 20,
          quasiPieno: false,
          pieno: false,
          pro: false,
        },
      }),
    }),
  );
  return c;
};

for (const schermo of SCHERMI) {
  // ⚠️ IL GIORNO PRIMA DELLA NOTTE: la controprova notturna confronta il token
  // `--background` con quello letto di giorno sulla STESSA pagina e sullo
  // STESSO schermo. Se la notte girasse per prima non avrebbe niente con cui
  // confrontarsi.
  for (const tema of TEMI) {
    let contesto = await preparaContesto(schermo, tema);

    for (const voce of PAGINE) {
      if (SOLO && !voce.percorso.includes(SOLO)) continue;
      const etichetta = `${voce.percorso} [${schermo.nome}${tema.nome === "notte" ? " · notte" : ""}]`;

      // ⚠️ SE IL BROWSER È MORTO, SI RIAPRE — non si finisce la corsa a vuoto.
      // Senza questo controllo, dopo una morte le pagine successive fallivano
      // tutte con lo stesso messaggio e l'elenco finale diceva «non si apre» di
      // quaranta pagine sane. Un guasto che si travestiva da quaranta guasti.
      if (!browser.isConnected()) {
        interrotte.push(`${etichetta}: il browser era morto — riaperto e si continua`);
        console.log(`RIAPRO · il browser era morto prima di ${etichetta}`);
        browser = await chromium.launch(launchOptions);
        contesto = await preparaContesto(schermo, tema);
      }

      let pagina = null;
      try {
        pagina = await contesto.newPage();
        await misuraUnaPagina(pagina, voce, schermo, tema, etichetta);
      } catch (e) {
        // ⚠️ QUESTA È LA RETE, ED È TUTTO IL PUNTO DELLA RIPARAZIONE DEL 23/8.
        // Una pagina che salta — il browser che se ne va, un `evaluate` su un
        // contesto distrutto, un tempo scaduto — costa UNA pagina, dichiarata,
        // e la corsa va avanti. Prima costava la corsa intera e tutte le misure
        // già fatte, che è il modo in cui il 22/8 sono sparite 4.836 misure a
        // una pagina dalla fine.
        const perche = e.message.split("\n")[0];
        interrotte.push(`${etichetta}: la misura si è interrotta — ${perche}`);
        console.log(`ROTTA · ${etichetta}: ${perche}`);
        scriviRegistro({ tipo: "interrotta", etichetta, percorso: voce.percorso, schermo: schermo.nome, tema: tema.nome, perche });
      } finally {
        // Anche la chiusura può fallire su un browser morto: non è una notizia.
        if (pagina) await pagina.close().catch(() => {});
      }
    }

    await contesto.close().catch(() => {});
  }
}

await browser.close().catch(() => {});

// ─────────────────────────────────────────────────────────────────────────────
// LA STAMPA
// ─────────────────────────────────────────────────────────────────────────────
const ordinati = [...trovati].sort((a, b) => a.rapporto - b.rapporto);

// ⚠️ SOTTO 1,5 IL TESTO NON È «POCO LEGGIBILE»: È INVISIBILE. Va in cima da solo.
const invisibili = ordinati.filter((m) => m.rapporto < 1.5);
if (invisibili.length) {
  console.log(`\n╔══ INVISIBILI — ${invisibili.length} sotto 1,5 ══════════════════════════════`);
  for (const m of invisibili) {
    console.log(`║ ${m.rapporto}  ${m.etichetta}`);
    console.log(`║       ${m.percorso}`);
    console.log(`║       «${m.testo}» · ${m.corpo}px peso ${m.peso}${m.grande ? " (testo grande)" : ""}`);
    console.log(`║       ${m.coloreTesto} sopra ${m.coloreFondo}${m.daFoto ? " (dalle fotografie)" : ""} — serve ${m.minimo}`);
  }
  console.log("╚═════════════════════════════════════════════════════════════════");
}

console.log(`\nTutto quello che sta sotto il minimo (${ordinati.length}), dal peggiore:`);
for (const m of ordinati) {
  console.log(
    `  ${String(m.rapporto).padStart(5)} (serve ${m.minimo}) · ${m.etichetta} · ${m.percorso} · ` +
      `${m.coloreTesto} su ${m.coloreFondo} · ${m.corpo}px/${m.peso}${m.daFoto ? " · foto" : ""} · «${m.testo}»`,
  );
}

if (bucati.length) {
  console.log(`\nPunti ciechi BUCATI con le fotografie (${bucati.length}):`);
  for (const r of bucati.slice(0, 60)) console.log(`  ${r}`);
  if (bucati.length > 60) console.log(`  … e altri ${bucati.length - 60}`);
}

if (restano.length) {
  const perMotivo = new Map();
  for (const riga of restano) {
    const motivo = riga.split(" — ").at(-1);
    perMotivo.set(motivo, (perMotivo.get(motivo) ?? 0) + 1);
  }
  console.log(`\nPunti ciechi che RESTANO (${restano.length}), da guardare a mano:`);
  for (const [motivo, quanti] of [...perMotivo].sort((a, b) => b[1] - a[1]).slice(0, 25)) {
    console.log(`  ${String(quanti).padStart(4)} × ${motivo}`);
  }
}

if (vuote.length) {
  console.log(`\nPagine aperte ma VUOTE (${vuote.length}) — misurate zero elementi, quindi non dicono niente:`);
  for (const r of vuote) console.log(`  ${r}`);
}

if (nonAperte.length) {
  console.log(`\nPagine che NON si sono aperte (${nonAperte.length}):`);
  for (const r of nonAperte) console.log(`  ${r}`);
}

// ⚠️ UNA PAGINA SALTATA A META' SI DICE, NON SI TACE. Dal 23/8 un guasto costa
// una pagina invece della corsa: il rischio nuovo è che costi una pagina **in
// silenzio**, cioè che la riga finale conti 199 aperture su 200 e nessuno se ne
// accorga. Se ce ne sono, la sonda è rossa: non perché il sito abbia un
// difetto, ma perché la misura è incompleta e dirlo è metà del mestiere.
if (interrotte.length) {
  console.log(`\nPagine su cui la misura si è INTERROTTA (${interrotte.length}):`);
  for (const r of interrotte) console.log(`  ${r}`);
  fallite.push(`${interrotte.length} pagine interrotte a metà misura: la corsa è incompleta`);
}

console.log(`\nRotte che questa sonda non prova nemmeno ad aprire, e perché:`);
for (const [rotta, motivo] of NON_APERTE) console.log(`  · ${rotta} — ${motivo}`);

console.log("\nElementi misurati per tema:");
for (const [nome, quanti] of misuratiPerTema) console.log(`  ${String(quanti).padStart(5)} · tema ${nome}`);
const temiVuoti = [...misuratiPerTema].filter(([, q]) => q === 0);
for (const [nome] of temiVuoti) {
  // Zero elementi su un tema intero non è «tutto verde»: è «non ho guardato».
  fallite.push(`tema ${nome}: ZERO elementi misurati — la sonda non ha guardato questo tema`);
}

console.log(
  `\nContrasto interno: ${elementiMisurati} elementi misurati sui pixel su ${pagineMisurate} aperture ` +
    `(${PAGINE.length} indirizzi × ${SCHERMI.length} schermi × ${TEMI.length} temi), ${PASSATE} passate ciascuna, ` +
    `sonda tarata su ${TARATURE.length + 1} controlli positivi, tema verificato sul documento e sul CSS, ` +
    `ritaglio delle fotografie tarato su un francobollo di colore noto.`,
);
console.log(
  `Sotto il minimo: ${ordinati.length} casi (${invisibili.length} sotto 1,5). ` +
    `Punti ciechi bucati: ${bucati.length}; rimasti: ${restano.length}.`,
);
console.log(`Registro parziale, una riga per pagina appena finita: ${REGISTRO}`);

// ⚠️ QUESTA SONDA NON È ANCORA UN CANCELLO, ED È SCRITTO APPOSTA. L'incarico
// del 22/8 dice «misuri e riferisci»: rendere rosso il ramo su un debito che
// nessuno ha ancora deciso di pagare vorrebbe dire prendere al posto di Marco
// una decisione di grafica. Rosso lo si diventa solo se la SONDA è rotta — tema
// non applicato, taratura fuori posto, misura ballerina, un tema a zero — cioè
// quando i numeri non valgono niente. Il debito, finché non è deciso, si STAMPA.
if (fallite.length) {
  console.error("\nLa sonda non è affidabile su alcune pagine:\n- " + fallite.join("\n- "));
  process.exit(1);
}
if (ordinati.length) {
  console.log(
    `\n⚠️ DA DECIDERE: ${ordinati.length} casi sotto il minimo, nessuno riparato qui dentro (l'incarico dice di misurare). ` +
      `Quando Marco avrà deciso che cosa si ripara, il resto va in DEBITO_NOTO e questa sonda diventa un cancello.`,
  );
}
