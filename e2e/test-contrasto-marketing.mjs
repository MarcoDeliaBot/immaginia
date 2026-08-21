// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRASTO DELLE PAGINE PUBBLICHE, MISURATO SUI PIXEL (10/8).
//
// ── PERCHÉ ESISTE, VISTO CHE C'È GIÀ axe ──
// `test-accessibility.mjs` fa girare axe su queste stesse pagine, e axe ha una
// regola sul contrasto. Questa suite non la duplica: copre i **tre punti ciechi**
// di quella regola, ognuno dei quali ha già lasciato passare un difetto vero.
//
//   1. axe salta ciò che è `aria-hidden`. È giusto per chi ascolta e sbagliato
//      per chi guarda: un separatore, una freccia, un `+` di un accordion si
//      vedono comunque. Il 10/8 il separatore «/» delle briciole di /prezzi
//      stava a **2,95** — sotto il minimo preteso perfino sulle icone — ed era
//      passato sotto un audit verde lo stesso giorno.
//   2. axe rinuncia (esito «incomplete», che non è una violazione e quindi non
//      compare fra i rossi) quando non sa calcolare il fondo: e su questo sito
//      i colori sono scritti in `color-mix(in oklab, …)` e `oklch(…)`, cioè
//      quasi ovunque.
//   3. `getComputedStyle` restituisce quelle funzioni **come stringhe**: una
//      sonda che le legge come RGB inventa i numeri. L'8/8 una sonda così
//      dichiarò 1,00 fra un testo e il suo fondo. Qui i colori si DIPINGONO su
//      una tela e si leggono i pixel, che è l'unico modo per farsi dire dal
//      browser il colore vero.
//
// ── LA SONDA SI VALIDA PRIMA DI MISURARE ──
// Sei controlli positivi su un frammento costruito apposta, rieseguiti su ogni
// schermo. Se non tornano, la suite si ferma e **non stampa nessun numero**:
// «zero difetti» da una sonda rotta è peggio di nessuna misura, perché sembra
// una buona notizia. Fra i sei ce ne sono tre che riguardano proprio la
// composizione degli sfondi translucidi — il passaggio che la prima versione di
// questa sonda sbagliava, dichiarando 1,03 su un testo che ne ha 15.
//
// ⚠️ I CONFRONTI NON SONO SUI VALORI RGB ESATTI. Il nero al 50% sopra il bianco
// dà 127 o 128 a seconda di come il browser arrotonda 127,5 — e una prova che
// pretende 128 diventa rossa il giorno in cui cambia il motore, su un codice
// sano. Si confrontano rapporti dentro una fascia, e dove serve una certezza si
// confrontano **due misure fra loro** invece che con una costante.
//
// ── COSA NON PUÒ VEDERE, E LO DICHIARA ──
// Il modello «dipingo la catena degli sfondi» non vale quando in mezzo c'è un
// gradiente, un'immagine, un `opacity` o uno pseudo-elemento sovrapposto. Quei
// casi NON diventano verdi in silenzio: finiscono in un elenco stampato a ogni
// corsa, con il motivo. Un punto cieco dichiarato è una cosa che si può andare
// a guardare; un punto cieco silenzioso è un verde falso.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

/** Le pagine pubbliche di marketing: tutte quelle che non chiedono parametri. */
const PAGINE = [
  { percorso: "/", rimando: true }, // riconosce la lingua e porta a /it_it o /en_us
  "/prezzi",
  "/immaginia-vs-canva",
  "/modelli",
  "/blog",
  "/changelog",
  // Voce 183 (19/8): /roadmap -> /percorso quando la lingua e' italiana.
  // Si dichiara il rimando e si misura dove si atterra.
  { percorso: "/roadmap", rimando: true },
  "/beta",
  "/prova",
  "/collage",
  "/diagrammi",
  "/genera-immagini",
  "/rimuovi-sfondo",
  "/sottotitoli",
];

/**
 * ⚠️ DUE SCHERMI, E NON È UN DOPPIONE. Il minimo che WCAG pretende dipende dal
 * CORPO del testo — 3,0 sopra i 24px, 4,5 sotto — e su questo sito i corpi sono
 * scritti con `clamp()`, quindi cambiano con la larghezza. Una riga da 20px su
 * desktop che diventa 17px su telefono resta «testo normale» in tutti e due i
 * casi, ma un titolo da 26px che scende a 22 **cambia soglia**: verde di là,
 * rosso di qua. Misurare un solo schermo vorrebbe dire non saperlo.
 */
const SCHERMI = [
  { nome: "desktop", width: 1280, height: 900 },
  { nome: "telefono", width: 390, height: 844 },
];

/** Quante volte si rimisura la stessa pagina per escludere una misura ballerina. */
const PASSATE = 3;

// ─────────────────────────────────────────────────────────────────────────────
// IL DEBITO GIÀ IN PAGINA IL 10/8, MISURATO E SCRITTO QUI.
//
// ⚠️ QUESTO ELENCO NON È UN PERDONO: È UN CRICCHETTO. Accendendo la sonda per la
// prima volta sono usciti **20 casi distinti su sei pagine**, tutti preesistenti
// e nessuno introdotto da questa suite. Correggerli tutti qui dentro sarebbe
// stato il modo sbagliato di consegnarli: sono sei pagine diverse, e uno di essi
// è su `/prezzi`, che Marco ha esplicitamente chiuso alle modifiche.
// L'alternativa — non far girare la sonda finché non è tutto verde — è quella
// che lascia il difetto vivo: una prova che arriva «quando avremo tempo» non
// arriva. Quindi la sonda entra adesso, il debito è scritto con nome, colori e
// rapporto, e da oggi **non può crescere**.
//
// LE REGOLE, e il perché di ognuna:
//  · una firma NUOVA → rosso. È il lavoro vero di questo cancello.
//  · una firma nota che PEGGIORA → rosso. Senza, «è già in elenco» diventerebbe
//    il permesso di scurirlo ancora.
//  · una firma nota che SPARISCE → si stampa «toglila», ma NON è rosso. Un rosso
//    su `main` significa «il difetto è ONLINE» (regola 6 di CLAUDE.md), e chi
//    corregge un contrasto non deve trovarsi la CI rossa per il disturbo: si
//    svaluterebbe il colore che conta.
//
// I quattro casi a **4,49** meritano una parola: mancano 0,01 al minimo. Non
// sono un errore di misura — 4,49 vuol dire che il rapporto vero sta sotto
// 4,495, quindi sotto 4,5 — ma sono i più facili da chiudere di tutto l'elenco.
// ─────────────────────────────────────────────────────────────────────────────
const DEBITO_NOTO = [
  // Il grigio `--faint` (#9A96AE) usato come colore di TESTO. È calibrato per
  // le cornici, non per le parole: dovunque finisca su carta sta sotto 2,9.
  { pagina: "/", elemento: "span.ep-lbl", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "etichette «Prima/Dopo» del finto editor in vetrina, 10px" },
  { pagina: "/immaginia-vs-canva", elemento: "caption.vs-caption", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "didascalia della tabella" },
  { pagina: "/immaginia-vs-canva", elemento: "caption.vs-caption", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "didascalia della tabella, sull'altro fondo" },
  { pagina: "/immaginia-vs-canva", elemento: "p.vs-nota", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "note sotto le tabelle" },
  { pagina: "/immaginia-vs-canva", elemento: "span.vs-segno.vs-segno--pari", colori: "#9A96AE su #F5F2FB", rapporto: 2.58, cosa: "il segno «=» delle righe in pareggio" },
  { pagina: "/immaginia-vs-canva", elemento: "td.vs-esito.vs-esito--pari", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "la parola «Pari» — è testo vero, non un ornamento" },
  { pagina: "/modelli", elemento: "span.sep", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "separatore delle briciole" },
  { pagina: "/rimuovi-sfondo", elemento: "div.dz-foot", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "«l'immagine non lascia il tuo computer», 11,5px" },
  { pagina: "/rimuovi-sfondo", elemento: "span.crumb", colori: "#9A96AE su #FBF8F6", rapporto: 2.7, cosa: "briciola della pagina-strumento" },

  // Il grigio-ardesia di Tailwind (#64748B) sulla carta calda: 4,49 contro 4,5.
  // Le due voci con `text-nota` si chiamavano `text-[14.5px]` fino al 21/8:
  // la firma del debito e' il tag piu' le sue PRIME DUE classi, quindi
  // ricondurre il mezzo pixel alla scala cambia anche la firma. Cambiata
  // qui insieme al sorgente: se no il debito noto sparisce dall'elenco e
  // torna a segnalarsi come una novita'.
  { pagina: "/beta", elemento: "a", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "collegamenti delle briciole" },
  { pagina: "/beta", elemento: "span", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "ultima briciola" },
  { pagina: "/beta", elemento: "span.sep", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "separatore delle briciole" },
  { pagina: "/beta", elemento: "p.mt-8.text-nota", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "nota sui mesi guadagnati" },
  { pagina: "/prova", elemento: "p.mt-3.text-nota", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "«nessuna carta, nessuna prova a tempo»" },
  { pagina: "/rimuovi-sfondo", elemento: "a", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "collegamenti delle briciole" },
  { pagina: "/rimuovi-sfondo", elemento: "span", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "ultima briciola" },
  { pagina: "/rimuovi-sfondo", elemento: "span.sep", colori: "#64748B su #FAF8F5", rapporto: 4.49, cosa: "separatore delle briciole" },

  // Il trattino «non incluso» di `/prezzi` è stato corretto col redesign del
  // 10/8: resta qui la storia, non l'eccezione. Il debito scende quindi a 19.
  { pagina: "/prova", elemento: "span.mt-0.5.text-emerald-600", colori: "#059669 su #FAF8F5", rapporto: 3.55, cosa: "le spunte verdi dell'elenco" },
  { pagina: "/roadmap", elemento: "span.text-slate-500", colori: "#64748B su #1B1D20", rapporto: 3.55, cosa: "il puntino separatore sulla striscia scura" },
];

/** Quanto può scendere un rapporto noto prima di essere «peggiorato». */
const TOLLERANZA = 0.05;

const firmaDi = (pagina, m) =>
  `${pagina} · ${m.percorso.split(" > ").at(-1)} · ${m.coloreTesto} su ${m.coloreFondo}`;
const DEBITO_PER_FIRMA = new Map(
  DEBITO_NOTO.map((d) => [`${d.pagina} · ${d.elemento} · ${d.colori}`, d]),
);
const debitoVisto = new Set();

const fallite = [];
const daGuardare = [];
let elementiMisurati = 0;

/**
 * Tutto il lavoro vive dentro il browser: la tela, la catena degli sfondi e il
 * calcolo. Fuori resta solo il confronto con le soglie e la stampa.
 */
const SONDA = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 8;
  const ctx = cv.getContext("2d", { willReadFrequently: true });

  /** Dipinge `colore` (eventualmente translucido) sopra `sotto` e legge il pixel. */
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

  const TRASPARENTE = (c) => !c || c === "transparent" || /rgba\(0,\s*0,\s*0,\s*0\)/.test(c);
  /** `rgba(r, g, b, a)` con `a < 1`. Serve a sapere se uno strato copre o no. */
  const opaco = (c) => {
    if (TRASPARENTE(c)) return false;
    const m = /^rgba?\([^)]*?,\s*([\d.]+)\s*\)$/.exec(c);
    return !m || Number(m[1]) >= 1;
  };

  /**
   * Il fondo vero sotto un elemento.
   *
   * ⚠️ SI DIPINGE TUTTA LA CATENA, DALL'ALTO IN GIÙ. La prima versione si
   * fermava al primo sfondo «non trasparente» e lo dipingeva su una tela vuota:
   * con `color-mix(… 4%, transparent)` leggeva l'inchiostro al 4% come se fosse
   * pieno, e dichiarava 1,03 di contrasto su un testo che ne ha 15. Un falso
   * rosso manda a «correggere» un colore giusto, che è un modo di peggiorare il
   * prodotto partendo da una prova.
   * L'alfa lo compone la tela: è l'unica che sa farlo senza sbagliare.
   */
  const fondoDi = (elemento) => {
    const catena = [];
    for (let n = elemento; n && n.nodeType === 1; n = n.parentElement) catena.unshift(n);

    // Sotto l'ultimo strato PIENO, quello che c'è sopra non si vede: si parte da
    // lì, così un gradiente in cima alla pagina non rende «non misurabile» mezzo
    // sito per niente.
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
      for (const pseudo of ["::before", "::after"]) {
        const p = getComputedStyle(n, pseudo);
        // Uno pseudo-elemento posizionato con uno sfondo è una velina stesa
        // sopra il testo: il pixel vero non è più quello della catena.
        if (p.content !== "none" && p.position === "absolute" && (p.backgroundImage !== "none" || !TRASPARENTE(p.backgroundColor))) {
          motivi.push(`velina ${pseudo} su ${nome}`);
        }
      }
    }

    ctx.clearRect(0, 0, 8, 8);
    ctx.fillStyle = "#FFFFFF"; // la carta sotto a tutto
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

  /** Un nome leggibile per ritrovare l'elemento nella pagina. */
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

  const misuraElemento = (elemento) => {
    if (IGNORA_TAG.has(elemento.tagName)) return null;
    // Solo chi ha testo PROPRIO: altrimenti un `<div>` che contiene un
    // paragrafo verrebbe misurato col colore ereditato, che non si vede.
    const testo = [...elemento.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join("")
      .trim();
    if (!testo) return null;

    const s = getComputedStyle(elemento);
    if (s.display === "none" || s.visibility === "hidden") return null;
    const r = elemento.getBoundingClientRect();
    // `sr-only` e compagnia: ritagliati a un pixel, li legge solo chi ascolta.
    if (r.width <= 1 || r.height <= 1) return null;
    // Testo reso invisibile a posta (titoli a gradiente): il colore che si vede
    // non è `color`, è la sfumatura sotto. Non è misurabile da qui.
    if (s.webkitTextFillColor && /rgba\(0,\s*0,\s*0,\s*0\)/.test(s.webkitTextFillColor)) {
      return { percorso: percorso(elemento), testo, nonMisurabile: ["testo a gradiente (-webkit-text-fill-color trasparente)"] };
    }
    if (/rgba\([^)]*,\s*0\s*\)$/.test(s.color)) return null; // testo invisibile

    const fondo = fondoDi(elemento);
    const colore = dipingi(s.color, esa(fondo.rgb));
    const corpo = parseFloat(s.fontSize);
    const peso = Number(s.fontWeight) || (s.fontWeight === "bold" ? 700 : 400);
    // La soglia di WCAG per il «testo grande»: 24px, oppure 18,66px se è in
    // grassetto. Applicarla è obbligatorio, non generoso — senza, ogni titolo
    // del sito risulterebbe bocciato a torto.
    const grande = corpo >= 24 || (corpo >= 18.66 && peso >= 700);
    return {
      percorso: percorso(elemento),
      testo: testo.replace(/\s+/g, " ").slice(0, 40),
      corpo,
      peso,
      grande,
      minimo: grande ? 3 : 4.5,
      coloreTesto: esa(colore),
      coloreFondo: esa(fondo.rgb),
      rapporto: rapporto(colore, fondo.rgb),
      nonMisurabile: fondo.motivi.length ? [...new Set(fondo.motivi)] : null,
    };
  };

  // ── I CONTROLLI POSITIVI ──────────────────────────────────────────────────
  // Un frammento costruito apposta, misurato dallo STESSO codice che misura la
  // pagina. Se questi non tornano, ogni altro numero è inventato.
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
  for (const elemento of document.body.querySelectorAll("*")) {
    const m = misuraElemento(elemento);
    if (m) misure.push(m);
  }
  return { tarature, misure };
};

// ── LE SOGLIE DEI CONTROLLI ───────────────────────────────────────────────────
// ⚠️ FASCE, NON UGUAGLIANZE. Il nero al 50% sopra il bianco vale 127 o 128 a
// seconda di come il browser arrotonda 127,5, e il rapporto che ne esce cambia
// di conseguenza (5,25 o 5,32). Una prova che pretende un valore esatto
// diventerebbe rossa al primo cambio di motore, su un codice sano — ed è già
// successo a questa stessa sonda mentre la scrivevo, con un `128` atteso e un
// `127` misurato.
const TARATURE = [
  { nome: "bianco su nero", min: 20.95, max: 21.05 },
  { nome: "grigio su bianco", min: 4.49, max: 4.59 },
  { nome: "uno strato al 50%", min: 5.15, max: 5.45 },
  { nome: "due strati al 50%", min: 10.15, max: 10.75 },
  { nome: "testo translucido", min: 3.85, max: 4.05 },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

for (const schermo of SCHERMI) {
  const contesto = await browser.newContext({
    viewport: { width: schermo.width, height: schermo.height },
  });
  await contesto.addInitScript(() => localStorage.setItem("immaginia.lang", "it"));
  await contesto.route("**/api/analytics/events", (r) =>
    r.fulfill({ status: 202, contentType: "application/json", body: "{}" }),
  );

  for (const voce of PAGINE) {
    const percorso = typeof voce === "string" ? voce : voce.percorso;
    const rimandoAtteso = typeof voce === "string" ? false : !!voce.rimando;
    const pagina = await contesto.newPage();
    await pagina.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });

    let etichetta = `${percorso} [${schermo.nome}]`;
    const arrivo = new URL(pagina.url()).pathname;
    if (arrivo !== new URL(percorso, BASE_URL).pathname) {
      if (!rimandoAtteso) {
        // La lezione del 28/7: un verde guadagnato su una pagina mai vista vale
        // meno di un rosso. Se reindirizza senza che sia dichiarato, si dice.
        fallite.push(`${etichetta}: reindirizza a ${arrivo} — non è la pagina che credevo di misurare`);
        console.log(`FAIL · ${etichetta}: reindirizza a ${arrivo}`);
        await pagina.close();
        continue;
      }
      etichetta = `${percorso} → ${arrivo} [${schermo.nome}]`;
    }

    // I caratteri cambiano la METRICA del testo, quindi la soglia «testo
    // grande»: misurare prima che siano pronti vuol dire misurare un'altra
    // pagina. Il fotogramma in più lascia finire le transizioni d'ingresso.
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    // ⚠️ TRE PASSATE, E DEVONO COINCIDERE. Una sonda che dà due numeri diversi
    // sulla stessa pagina non ha trovato un difetto: è lei il difetto, e ogni
    // suo verde varrebbe quanto un lancio di dadi.
    const passate = [];
    for (let i = 0; i < PASSATE; i += 1) passate.push(await pagina.evaluate(SONDA));

    const taratureRotte = TARATURE.filter(({ nome, min, max }) => {
      const v = passate[0].tarature[nome];
      return v === null || v === undefined || v < min || v > max;
    });
    // Il controllo che non ha una costante: due misure che DEVONO coincidere.
    // Strati vuoti in mezzo alla catena non possono cambiare il fondo — e se lo
    // cambiano, la composizione è sbagliata proprio dove serve di più.
    const vuotiCoerenti =
      passate[0].tarature["strati vuoti in mezzo"] === passate[0].tarature["uno strato al 50%"];

    if (taratureRotte.length || !vuotiCoerenti) {
      const dettaglio = [
        ...taratureRotte.map(
          ({ nome, min, max }) => `${nome}: ${passate[0].tarature[nome]} (atteso fra ${min} e ${max})`,
        ),
        ...(vuotiCoerenti
          ? []
          : [
              `strati vuoti in mezzo: ${passate[0].tarature["strati vuoti in mezzo"]} ≠ uno strato al 50%: ${passate[0].tarature["uno strato al 50%"]}`,
            ]),
      ];
      fallite.push(`${etichetta}: SONDA NON TARATA — ${dettaglio.join(" · ")}`);
      console.log(`FAIL · ${etichetta}: sonda non tarata, nessun numero di questa pagina è affidabile`);
      for (const riga of dettaglio) console.log(`         ${riga}`);
      await pagina.close();
      continue;
    }

    // Le passate si confrontano una per una, sullo stesso elemento.
    const chiave = (m) => `${m.percorso}|${m.testo}`;
    const primaMappa = new Map(passate[0].misure.map((m) => [chiave(m), m]));
    const ballerini = [];
    for (let i = 1; i < passate.length; i += 1) {
      for (const m of passate[i].misure) {
        const p = primaMappa.get(chiave(m));
        if (!p) continue;
        if (p.rapporto !== undefined && m.rapporto !== undefined && Math.abs(p.rapporto - m.rapporto) > 0.05) {
          ballerini.push(`${m.percorso} «${m.testo}»: ${p.rapporto} alla 1ª passata, ${m.rapporto} alla ${i + 1}ª`);
        }
      }
    }
    if (ballerini.length) {
      fallite.push(`${etichetta}: misura instabile su ${ballerini.length} elementi`);
      console.log(`FAIL · ${etichetta}: la misura non si ripete uguale`);
      for (const riga of [...new Set(ballerini)].slice(0, 5)) console.log(`         ${riga}`);
    }

    const misure = passate[0].misure;
    const misurabili = misure.filter((m) => m.rapporto !== undefined && !m.nonMisurabile);
    const cieche = misure.filter((m) => m.nonMisurabile);
    elementiMisurati += misurabili.length;

    const bassi = misurabili.filter((m) => m.rapporto < m.minimo);
    let noti = 0;
    const daSegnalare = [];
    for (const m of bassi) {
      const firma = firmaDi(percorso, m);
      const noto = DEBITO_PER_FIRMA.get(firma);
      if (noto) {
        debitoVisto.add(firma);
        // ⚠️ «È in elenco» non vuol dire «fate quello che volete»: se scende
        // ancora, è un peggioramento e va fermato come una novità.
        if (m.rapporto >= noto.rapporto - TOLLERANZA) {
          noti += 1;
          continue;
        }
        daSegnalare.push({ m, motivo: `PEGGIORATO: era ${noto.rapporto} il 10/8, adesso ${m.rapporto}` });
        continue;
      }
      daSegnalare.push({ m, motivo: "NUOVO: non era in pagina il 10/8" });
    }

    for (const { m, motivo } of daSegnalare) {
      // ⚠️ IL RAPPORTO DA SOLO NON SI SA CORREGGERE. Chi legge questa riga deve
      // poter aprire il file giusto senza rimisurare niente: quale elemento,
      // che testo c'è dentro, quale colore è finito sopra quale fondo DOPO la
      // composizione, quanto è venuto e quanto serviva — e perché serviva
      // quello, cioè il corpo e il peso che decidono la soglia.
      fallite.push(`${etichetta}: ${m.percorso} — ${m.rapporto} (serve ${m.minimo}) · ${motivo}`);
      console.log(`  ${motivo}`);
      console.log(`     ${m.percorso}`);
      console.log(`     testo «${m.testo}» · ${m.corpo}px peso ${m.peso}${m.grande ? " (testo grande)" : ""}`);
      console.log(`     ${m.coloreTesto} sopra il fondo composto ${m.coloreFondo}`);
      console.log(`     rapporto ${m.rapporto} — il minimo è ${m.minimo}`);
    }

    for (const m of cieche) {
      daGuardare.push(`${etichetta}: ${m.percorso} — ${m.nonMisurabile.join(", ")}`);
    }

    console.log(
      `${daSegnalare.length ? "FAIL" : "PASS"} · ${etichetta}: ${misurabili.length} misurati, ` +
        `${daSegnalare.length} da correggere, ${noti} debito noto, ${cieche.length} non misurabili`,
    );
    await pagina.close();
  }

  await contesto.close();
}

await browser.close();

// ⚠️ L'ELENCO DEI PUNTI CIECHI SI STAMPA SEMPRE, anche quando è tutto verde.
// Un punto cieco che nessuno vede cresce: fra sei mesi metà pagina può essere
// «non misurabile» e la suite continuerebbe a dire PASS con orgoglio.
if (daGuardare.length) {
  const perMotivo = new Map();
  for (const riga of daGuardare) {
    const motivo = riga.split(" — ").at(-1);
    perMotivo.set(motivo, (perMotivo.get(motivo) ?? 0) + 1);
  }
  console.log(`\nNon misurabili da questo metodo (${daGuardare.length}), da guardare a mano:`);
  for (const [motivo, quanti] of [...perMotivo].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(quanti).padStart(4)} × ${motivo}`);
  }
}

// ⚠️ IL DEBITO SI STAMPA PER INTERO A OGNI CORSA, anche quando è tutto verde.
// Un elenco di eccezioni che nessuno rilegge diventa il posto dove i difetti
// vanno a vivere: scritto in fondo a ogni esecuzione, invece, è la prima cosa
// che vede chi passa di qui.
const spariti = DEBITO_NOTO.filter((d) => !debitoVisto.has(`${d.pagina} · ${d.elemento} · ${d.colori}`));
console.log(
  `\nDebito noto del 10/8: ${DEBITO_NOTO.length} casi, ${DEBITO_NOTO.length - spariti.length} ancora in pagina.`,
);
if (spariti.length) {
  // Non è rosso, ed è una scelta: chi corregge un contrasto non deve trovarsi
  // la CI rossa per il disturbo. Ma la riga va tolta, o l'elenco marcisce.
  console.log(`\n${spariti.length} voci non si vedono più — CORRETTE: vanno tolte da DEBITO_NOTO in questo file:`);
  for (const d of spariti) console.log(`  · ${d.pagina} — ${d.elemento} (${d.cosa})`);
}

if (fallite.length) {
  console.error("\nContrasto: casi nuovi o peggiorati\n- " + fallite.join("\n- "));
  process.exit(1);
}
console.log(
  `\nContrasto: ${elementiMisurati} elementi misurati sui pixel su ${PAGINE.length} pagine × ${SCHERMI.length} schermi, ` +
    `${PASSATE} passate ciascuna, sonda tarata su ${TARATURE.length + 1} controlli positivi. ` +
    `Nessun caso nuovo e nessun peggioramento.`,
);
