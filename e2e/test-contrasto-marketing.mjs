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
// ── I DUE TEMI, E PERCHÉ È STATO UN PUNTO CIECO SILENZIOSO (22/8) ──
// Fino al 22/8 questa sonda misurava **solo di giorno**: nessuna riga accendeva
// il tema notte, quindi centinaia di elementi venivano letti alla luce e zero
// al buio. Non era dichiarato da nessuna parte — ed è la differenza che conta:
// i punti ciechi qui sotto sono scritti, questo taceva. Tre difetti notturni
// sono passati verdi per questo, uno a **1,08** di contrasto, cioè invisibile,
// e li ha trovati una persona a mano.
// Adesso ogni pagina si misura due volte, `giorno` e `notte`, e la scelta si
// impone come la impone una persona vera: il ricordo in `localStorage` più il
// cookie `immaginia.tema` (i due posti che legge `src/lib/tema/nucleo.ts`).
//
// ⚠️ E SI CONTROLLA CHE SIA ARRIVATA, prima di misurare. Chiedere il buio e
// leggere una pagina chiara sarebbe il difetto di oggi con parole nuove: un
// «zero casi di notte» guadagnato non guardando la notte. La controprova è
// doppia perché i due segnali possono rompersi separatamente:
//   · sul DOCUMENTO — `data-tema`, la classe `dark`, `color-scheme`;
//   · sul CSS — il token `--background` risolto deve essere DIVERSO da quello
//     letto di giorno sulla stessa pagina. È la direzione negativa: se il
//     blocco `.dark` di `globals.css` smettesse di essere applicato, il primo
//     controllo resterebbe verde (la classe c'è) e i colori sarebbero quelli
//     del giorno. Due misure confrontate fra loro, non con una costante.
// Se una delle due non torna, la pagina si dichiara FALLITA e non si stampa
// nessun numero suo.
//
// ⚠️ E LA CONTROPROVA NON PRETENDE CHE LA PAGINA SIA SCURA, di proposito. Il
// 22/8 si e' misurato che `immaginia-landing.css` tiene la carta chiara anche
// in tema notte (`body{background:var(--bg)}` fuori da `@layer`, senza
// corrispettivo scuro): sulle pagine di marketing il tema arriva ai TESTI e non
// al FONDO, ed e' proprio da li' che nascono i casi peggiori — testo notturno
// su carta diurna. Una controprova che pretendesse un fondo scuro fallirebbe
// esattamente sulle pagine piu' rotte e ne nasconderebbe le misure. Quindi si
// verifica che il SEGNALE del tema sia arrivato; che cosa il prodotto ne faccia
// e' il difetto da misurare, non un guasto della sonda.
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
  // Voce 294 (lettera 229): la pagina dell'onestà, per lingua come la roadmap.
  { percorso: "/onesta", rimando: true },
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

/**
 * ⚠️ DUE TEMI, E NON È UN DOPPIONE (22/8). Le due tavolozze sono due CSS
 * diversi: `globals.css` ha un blocco `.dark` con altri valori per ogni token.
 * Un colore verde di giorno non dice niente sul suo gemello notturno — e il
 * 22/8 tre difetti notturni erano vivi mentre questa sonda stampava PASS.
 *
 * La scelta si scrive dove la scriverebbe una persona: `localStorage` (che lo
 * script d'avvio legge per primo) e il cookie omonimo (l'unica copia che vede
 * il SERVER, così la pagina esce già del colore giusto e non c'è un fotogramma
 * chiaro da cui la sonda potrebbe leggere).
 */
const TEMI = [
  // ⚠️ IL GIORNO RESTA LA CHIAVE NUDA. La firma del debito è
  // `pagina · elemento · colori`: aggiungere « [giorno]» qui staccherebbe di
  // colpo tutte e 19 le voci già registrate, che tornerebbero a segnalarsi
  // come novità. La notte prende un suffisso suo, il giorno non ne prende.
  { nome: "giorno", suffisso: "", schema: "light" },
  { nome: "notte", suffisso: " [notte]", schema: "dark" },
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
// I casi a **4,49** che stavano qui erano i più facili da chiudere di tutto
// l'elenco — e infatti sono stati chiusi tutti (23/8: la storia è più sotto,
// nel blocco delle nove voci tolte). Non erano un errore di misura: 4,49 vuol
// dire che il rapporto vero sta sotto 4,495, quindi sotto 4,5.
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

  // ────────────────────────────────────────────────────────────────────────────
  // ⚠️ QUI C'ERANO LE NOVE VOCI DIURNE DEL 10/8 CHE OGGI NON SONO PIU' IN
  // PAGINA. Tolte il 23/8, dopo averle verificate una per una nel browser.
  //
  // Erano il grigio-ardesia di Tailwind (#64748B) sulla carta calda: otto casi
  // a 4,49 contro 4,5 — le briciole di `/beta` e `/rimuovi-sfondo` (`a`, `span`,
  // `span.sep`) e le due note `text-nota` di `/beta` e `/prova` — piu' il
  // puntino separatore di `/roadmap`, 3,55 sulla striscia scura.
  //
  // Non le ha chiuse una correzione di contrasto: le ha chiuse il passaggio
  // alle tinte del tema. Le briciole e le note prendono ora
  // `text-muted-foreground`, che di giorno vale **#66627A** e sulla carta
  // #FAF8F5 misura **5,51** (il minimo e' 4,5). Il puntino di `/roadmap` e'
  // diventato `span.text-rm-muted-2`, #66627D su #F1EFED, **5,07**.
  //
  // ⚠️ SPARITA E CAMBIATA SONO DUE COSE DIVERSE, e la differenza e' stata
  // MISURATA invece di essere data per buona. Per ognuna delle nove si e'
  // cercato in pagina **l'elemento**, non la firma — le briciole dentro
  // `nav[data-testid="briciole"]`, le note dal loro testo, il puntino dal suo
  // carattere. Ci sono tutti e nove, con un colore nuovo e sopra soglia: e'
  // una riparazione, non una sparizione. Una firma cambiata rimasta SOTTO
  // soglia sarebbe uscita come NUOVA, cioe' rossa — e non e' uscita.
  //
  // ⚠️ E LE PAGINE SONO STATE RAGGIUNTE DAVVERO: 200 tutte e quattro, e la
  // sonda misura 51 elementi su /beta, 13 su /prova, 40 su /rimuovi-sfondo,
  // 108 su /roadmap. Nessuna di queste voci e' «sparita» perche' la sonda non
  // ci arrivava piu' — che sarebbe un buco, non un lavoro fatto.
  //
  // Il conteggio dei difetti veri non si e' mosso: 86 occorrenze di debito
  // noto viste in pagina prima e dopo, zero casi nuovi e zero peggiorati.
  // ────────────────────────────────────────────────────────────────────────────

  // Il trattino «non incluso» di `/prezzi` è stato corretto col redesign del
  // 10/8: resta qui la storia, non l'eccezione.
  { pagina: "/prova", elemento: "span.mt-0.5.text-emerald-600", colori: "#059669 su #FAF8F5", rapporto: 3.55, cosa: "le spunte verdi dell'elenco" },
  // ───────────────────────────────────────────────────────────────────────────
  // IL DEBITO DELLA NOTTE, MISURATO IL 22/8 ALLA PRIMA ACCENSIONE.
  //
  // Stesso cricchetto, stessa regola, e la stessa ragione di allora: la sonda
  // entra ADESSO e il debito e' scritto, invece di aspettare che qualcuno
  // ripari sei pagine — perche' una prova che arriva «quando avremo tempo» non
  // arriva, e nel frattempo il buio resta senza nessuno che lo guardi.
  // ⚠️ ALLA MISURA NON NE ERA STATO RIPARATO NESSUNO, ed era voluto: quella
  // consegna doveva MISURARE. **Uno e' stato riparato la notte stessa**, il
  // titolo «Conta» di /beta (vedi piu' sotto): era l'unico che non dipendesse
  // da una decisione di grafica, perche' bastava dare a un colore Tailwind
  // scritto a mano la variante `dark:` che gli mancava. Gli altri dodici no —
  // vivono tutti sulla carta chiara di `immaginia-landing.css`, e cambiarla e'
  // una scelta di prodotto che Marco non ha ancora fatto.
  //
  // ── LA CAUSA COMUNE DI NOVE VOCI SU TREDICI ──
  // `src/app/(marketing)/immaginia-landing.css` dichiara `body { background:
  // var(--bg) }` con `--bg: #FAF8F5` su `:root` e NESSUN corrispettivo nel
  // blocco scuro. E' una regola fuori da `@layer`, quindi batte il
  // `body { @apply bg-background }` di `globals.css`: sulle pagine di
  // marketing la CARTA RESTA CHIARA anche in tema notte, mentre i testi che
  // usano i token (`text-muted-foreground` e compagnia) passano alla tavolozza
  // scura. Le tre voci di `/rimuovi-sfondo` a 2,42 sono esattamente questo:
  // #94A3B8 (lo slate-400 della notte) sopra #FAF8F5 (la carta del giorno).
  // Gli altri sei casi sono colori scritti a mano nello stesso foglio
  // (`--faint: #9A96AE`), che non cambiano affatto: sono gli stessi difetti del
  // giorno, contati a parte perche' hanno una firma propria e perche' il giorno
  // che la carta diventera' scura quei numeri cambieranno tutti.
  //
  // ── LA VOCE CHE ESISTEVA SOLO DI NOTTE, ED E' GIA' CHIUSA ──
  // `/beta` a 3,20 era il caso pulito: `text-emerald-700` scritto a mano dentro
  // una scheda `bg-card`, che di giorno e' bianca (5,48 — verde) e di notte
  // diventa #1A1532. Nessuno l'aveva mai visto, perche' nessuno guardava — e
  // una volta guardato e' bastata una variante `dark:` per chiuderlo.
  // ───────────────────────────────────────────────────────────────────────────

  // ⚠️ QUI C'ERA IL TITOLO «Conta» DI /beta a 3,20, ED E' STATO RIPARATO (22/8,
  // notte): `text-emerald-700` scritto a mano dentro una scheda `bg-card` che
  // di notte diventa #1A1532. Adesso ha la variante che gli mancava,
  // `dark:text-emerald-400`, e misura **9,12** — lo smeraldo e' rimasto
  // smeraldo, e' cambiata la tonalita'. Di giorno la carta e' bianca e il 700
  // fa 5,48: non e' stato toccato, e le righe PASS diurne sono identiche.
  // La riga resta come storia, non come eccezione — come il trattino di
  // /prezzi qui sopra. Il debito notturno scende quindi da 13 a 12.

  // Le briciole passano alla tavolozza notturna, la carta sotto no.
  { pagina: "/rimuovi-sfondo", tema: "notte", elemento: "a", colori: "#94A3B8 su #FAF8F5", rapporto: 2.42, cosa: "collegamenti delle briciole: testo di notte, carta di giorno" },
  { pagina: "/rimuovi-sfondo", tema: "notte", elemento: "span", colori: "#94A3B8 su #FAF8F5", rapporto: 2.42, cosa: "ultima briciola, stessa causa" },
  { pagina: "/rimuovi-sfondo", tema: "notte", elemento: "span.sep", colori: "#94A3B8 su #FAF8F5", rapporto: 2.42, cosa: "separatore delle briciole, stessa causa" },

  // Il grigio `--faint` (#9A96AE) del foglio di marketing: fisso, quindi
  // identico al giorno. Sono le stesse parole, su una pagina che di notte
  // nessuno aveva mai misurato.
  { pagina: "/", tema: "notte", elemento: "span.ep-lbl", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "etichette «Prima/Dopo» del finto editor in vetrina, 10px" },
  { pagina: "/immaginia-vs-canva", tema: "notte", elemento: "caption.vs-caption", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "didascalia della tabella (telefono)" },
  { pagina: "/immaginia-vs-canva", tema: "notte", elemento: "caption.vs-caption", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "didascalia della tabella, sull'altro fondo (desktop)" },
  { pagina: "/immaginia-vs-canva", tema: "notte", elemento: "p.vs-nota", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "note sotto le tabelle" },
  { pagina: "/immaginia-vs-canva", tema: "notte", elemento: "span.vs-segno.vs-segno--pari", colori: "#9A96AE su #F5F2FB", rapporto: 2.58, cosa: "il segno «=» delle righe in pareggio" },
  { pagina: "/immaginia-vs-canva", tema: "notte", elemento: "td.vs-esito.vs-esito--pari", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "la parola «Pari» — e' testo vero, non un ornamento" },
  { pagina: "/modelli", tema: "notte", elemento: "span.sep", colori: "#9A96AE su #FAF8F5", rapporto: 2.7, cosa: "separatore delle briciole" },
  { pagina: "/rimuovi-sfondo", tema: "notte", elemento: "div.dz-foot", colori: "#9A96AE su #FFFFFF", rapporto: 2.86, cosa: "«l'immagine non lascia il tuo computer», 11,5px" },
  { pagina: "/rimuovi-sfondo", tema: "notte", elemento: "span.crumb", colori: "#9A96AE su #FBF8F6", rapporto: 2.7, cosa: "briciola della pagina-strumento" },
];

/** Quanto può scendere un rapporto noto prima di essere «peggiorato». */
const TOLLERANZA = 0.05;

// ⚠️ IL TEMA ENTRA NELLA FIRMA, MA SOLO DI NOTTE. Una voce senza `tema` è una
// voce del giorno e conserva la chiave che aveva prima del 22/8: è la sola
// forma che non stacca le 19 registrazioni del 10/8. Le voci notturne portano
// `tema: "notte"` e finiscono su una chiave separata, perché lo stesso
// elemento ha due colori diversi nei due temi e sono due difetti diversi.
const suffissoTema = (tema) => (tema === "notte" ? " [notte]" : "");
const firmaDi = (pagina, tema, m) =>
  `${pagina}${suffissoTema(tema)} · ${m.percorso.split(" > ").at(-1)} · ${m.coloreTesto} su ${m.coloreFondo}`;
const chiaveDebito = (d) => `${d.pagina}${suffissoTema(d.tema)} · ${d.elemento} · ${d.colori}`;
const DEBITO_PER_FIRMA = new Map(DEBITO_NOTO.map((d) => [chiaveDebito(d), d]));
const debitoVisto = new Set();

const fallite = [];
const daGuardare = [];
let elementiMisurati = 0;
/** Quanti elementi ha misurato ogni tema: prima del 22/8 la notte era zero. */
const misuratiPerTema = new Map(TEMI.map((t) => [t.nome, 0]));
/**
 * Il token `--background` letto di giorno, pagina per pagina e schermo per
 * schermo. Serve alla controprova della notte: due misure confrontate fra
 * loro, non con una costante scritta a mano.
 */
const fondoDiGiorno = new Map();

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

/**
 * I segnali del tema come li vede il documento, più il token `--background`
 * risolto dal CSS. I primi dicono che lo script d'avvio ha fatto il suo lavoro;
 * l'ultimo dice che il blocco `.dark` di `globals.css` è arrivato davvero ai
 * colori — e sono due cose che si rompono separatamente.
 */
const STATO_TEMA = () => ({
  tema: document.documentElement.dataset.tema,
  scelta: document.documentElement.dataset.sceltaTema,
  dark: document.documentElement.classList.contains("dark"),
  schema: document.documentElement.style.colorScheme,
  fondoToken: getComputedStyle(document.documentElement)
    .getPropertyValue("--background")
    .trim(),
});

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

// ⚠️ IL GIORNO PRIMA DELLA NOTTE, e l'ordine non è estetico: la controprova
// notturna confronta il token `--background` con quello letto di giorno sulla
// STESSA pagina e sullo STESSO schermo. Se la notte girasse per prima non
// avrebbe niente con cui confrontarsi.
for (const schermo of SCHERMI) {
  for (const tema of TEMI) {
    const contesto = await browser.newContext({
      viewport: { width: schermo.width, height: schermo.height },
      // Il sistema operativo finto va d'accordo con la scelta: una scelta
      // esplicita comanda comunque (`risolviTema` in `lib/tema/nucleo.ts`), ma
      // se un giorno il cookie non arrivasse, con questo la pagina finirebbe
      // lo stesso nel tema atteso invece di scivolare nell'altro in silenzio.
      colorScheme: tema.schema,
    });
    // ⚠️ SI SCRIVE DOVE LEGGE IL PRODOTTO, non si simula. Lo script in cima al
    // `<body>` legge PRIMA `localStorage`, poi il cookie; il cookie è anche
    // l'unica copia che vede il server, quindi l'HTML esce già del colore
    // giusto e non esiste un fotogramma chiaro da cui sbagliare la misura.
    await contesto.addInitScript(
      ([lang, scelta]) => {
        localStorage.setItem("immaginia.lang", lang);
        localStorage.setItem("immaginia.tema", scelta);
      },
      ["it", tema.nome],
    );
    await contesto.addCookies([
      { name: "immaginia.tema", value: tema.nome, url: BASE_URL },
    ]);
    await contesto.route("**/api/analytics/events", (r) =>
      r.fulfill({ status: 202, contentType: "application/json", body: "{}" }),
    );

    for (const voce of PAGINE) {
      const percorso = typeof voce === "string" ? voce : voce.percorso;
      const rimandoAtteso = typeof voce === "string" ? false : !!voce.rimando;
      const pagina = await contesto.newPage();
      await pagina.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });

      // ⚠️ L'etichetta del giorno resta LETTERALMENTE quella di prima del 22/8:
      // è quella che compare nei rapporti e nei registri, e cambiarla per
      // simmetria vorrebbe dire rendere illeggibile ogni confronto con ieri.
      let etichetta = `${percorso} [${schermo.nome}${tema.nome === "notte" ? " · notte" : ""}]`;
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
        etichetta = `${percorso} → ${arrivo} [${schermo.nome}${tema.nome === "notte" ? " · notte" : ""}]`;
      }

      // I caratteri cambiano la METRICA del testo, quindi la soglia «testo
      // grande»: misurare prima che siano pronti vuol dire misurare un'altra
      // pagina. Il fotogramma in più lascia finire le transizioni d'ingresso.
      await pagina.evaluate(() => document.fonts.ready);
      await pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

      // ── LA CONTROPROVA DEL TEMA ─────────────────────────────────────────────
      // ⚠️ Prima di leggere un solo pixel: il tema chiesto è ARRIVATO? Misurare
      // una pagina chiara credendo di misurarla al buio sarebbe esattamente il
      // difetto che questa aggiunta esiste per chiudere, con parole nuove — e
      // stamperebbe «di notte è tutto verde», che è la peggiore delle bugie
      // perché somiglia a una buona notizia.
      const stato = await pagina.evaluate(STATO_TEMA);
      const chiaveFondo = `${percorso}|${schermo.nome}`;
      const sbagliati = [];
      if (stato.tema !== tema.nome) sbagliati.push(`data-tema=${stato.tema} invece di ${tema.nome}`);
      if (stato.scelta !== tema.nome) sbagliati.push(`data-scelta-tema=${stato.scelta} invece di ${tema.nome}`);
      if (stato.dark !== (tema.nome === "notte")) {
        sbagliati.push(`classe dark=${stato.dark} (di ${tema.nome} deve essere ${tema.nome === "notte"})`);
      }
      if (stato.schema !== tema.schema) sbagliati.push(`color-scheme=${stato.schema} invece di ${tema.schema}`);
      if (!stato.fondoToken) sbagliati.push("il token --background non è risolto: il CSS del tema non c'è");
      // La direzione negativa, e serve: i quattro segnali qui sopra possono
      // essere tutti verdi mentre `globals.css` dipinge la tavolozza del giorno
      // — basta che il blocco `.dark` smetta di essere applicato. In quel caso i
      // due token coincidono, ed è l'unico modo per accorgersene da qui.
      if (tema.nome === "giorno") {
        fondoDiGiorno.set(chiaveFondo, stato.fondoToken);
      } else {
        const diGiorno = fondoDiGiorno.get(chiaveFondo);
        if (diGiorno === undefined) {
          sbagliati.push("manca la misura del giorno con cui confrontare (la pagina di giorno è fallita?)");
        } else if (diGiorno === stato.fondoToken) {
          sbagliati.push(
            `--background identico al giorno (${stato.fondoToken}): la classe c'è ma la tavolozza notturna non è arrivata al CSS`,
          );
        }
      }
      if (sbagliati.length) {
        fallite.push(`${etichetta}: TEMA NON APPLICATO — ${sbagliati.join(" · ")}`);
        console.log(`FAIL · ${etichetta}: il tema ${tema.nome} non è sulla pagina, nessun numero è affidabile`);
        for (const riga of sbagliati) console.log(`         ${riga}`);
        await pagina.close();
        continue;
      }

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
      misuratiPerTema.set(tema.nome, misuratiPerTema.get(tema.nome) + misurabili.length);

      const bassi = misurabili.filter((m) => m.rapporto < m.minimo);
      let noti = 0;
      const daSegnalare = [];
      for (const m of bassi) {
        const firma = firmaDi(percorso, tema.nome, m);
        const noto = DEBITO_PER_FIRMA.get(firma);
        if (noto) {
          debitoVisto.add(firma);
          // ⚠️ «È in elenco» non vuol dire «fate quello che volete»: se scende
          // ancora, è un peggioramento e va fermato come una novità.
          if (m.rapporto >= noto.rapporto - TOLLERANZA) {
            noti += 1;
            continue;
          }
          daSegnalare.push({
            m,
            motivo: `PEGGIORATO: era ${noto.rapporto} il ${noto.tema === "notte" ? "22/8" : "10/8"}, adesso ${m.rapporto}`,
          });
          continue;
        }
        daSegnalare.push({
          m,
          motivo: `NUOVO: non era in pagina il ${tema.nome === "notte" ? "22/8" : "10/8"} (tema ${tema.nome})`,
        });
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
// ⚠️ QUANTO SI MISURA PER TEMA, SCRITTO A OGNI CORSA. Prima del 22/8 la riga
// della notte avrebbe detto «0», e nessuno se ne era accorto perché il numero
// non c'era. Un conteggio per tema è la difesa contro il ritorno dello stesso
// punto cieco: se un giorno la notte torna a zero, si legge qui.
console.log("\nElementi misurati per tema:");
for (const [nome, quanti] of misuratiPerTema) {
  console.log(`  ${String(quanti).padStart(5)} · tema ${nome}`);
}
const temiVuoti = [...misuratiPerTema].filter(([, q]) => q === 0);
if (temiVuoti.length) {
  // Zero elementi su un tema intero non è «tutto verde»: è «non ho guardato».
  for (const [nome] of temiVuoti) {
    fallite.push(`tema ${nome}: ZERO elementi misurati — la sonda non ha guardato questo tema`);
  }
}

const spariti = DEBITO_NOTO.filter((d) => !debitoVisto.has(chiaveDebito(d)));
const debitoDiNotte = DEBITO_NOTO.filter((d) => d.tema === "notte").length;
console.log(
  `\nDebito noto: ${DEBITO_NOTO.length} casi (${DEBITO_NOTO.length - debitoDiNotte} del 10/8 di giorno, ` +
    `${debitoDiNotte} del 22/8 di notte), ${DEBITO_NOTO.length - spariti.length} ancora in pagina.`,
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
  `\nContrasto: ${elementiMisurati} elementi misurati sui pixel su ${PAGINE.length} pagine × ${SCHERMI.length} schermi ` +
    `× ${TEMI.length} temi (${TEMI.map((t) => t.nome).join(" e ")}), ${PASSATE} passate ciascuna, ` +
    `sonda tarata su ${TARATURE.length + 1} controlli positivi e tema verificato sul documento e sul CSS. ` +
    `Nessun caso nuovo e nessun peggioramento.`,
);
