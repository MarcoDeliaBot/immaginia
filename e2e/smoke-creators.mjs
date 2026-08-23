// ─────────────────────────────────────────────────────────────────────────────
// LA SEZIONE CREATORS NON PROMETTE COMPENSI (3/8, voce 0c).
//
// ── PERCHE' ESISTE, E PERCHE' NON E' UNA PROVA DI FACCIATA ──
// Questa sezione e' arrivata su `/roadmap` il 2/8 sera da tre commit che non
// hanno toccato nessuna coda, nessun documento e nessuna prova — pur avendo
// messo nel componente un `data-testid` pronto per averne una. Ha pubblicato su
// www.immaginia.com «brief pagati» e «Durante la beta si pagano compensi
// reali», con dietro un documento che stimava 14.000-18.000 euro, e ha lasciato
// `main` rosso dodici ore per una violazione di contrasto.
//
// Marco, il 3/8: «Prima la strada gratuita, comunita' e reputazione; quando ci
// saranno ricavi, riprenderemo questo discorso.» La sezione resta online,
// riscritta senza cifre.
//
// ── LA DIREZIONE CHE CONTA E' QUELLA NEGATIVA ──
// Che la sezione si veda e' il controllo facile. Quello che protegge davvero
// e' il contrario: **che non torni a promettere denaro**. Una promessa di
// compenso su una pagina pubblica non e' un difetto di stile — un creator che
// la legge e scrive ha in mano un impegno, e riaprirla per sbaglio costerebbe
// una trattativa, non un commit. Quindi qui si pretende l'ASSENZA di certe
// frasi, e la presenza dell'unica che dichiara lo stato vero.
//
// ── E IL CONTRASTO, CHE E' DOVE SI E' ROTTO ──
// Il difetto che ha tenuto il ramo rosso era `text-slate-500` (#64748b) sul
// fondo #0f1115: 3,97:1 contro i 4,5 richiesti. L'audit di accessibilita' lo
// prende gia' (`test-accessibility.mjs` guarda `/roadmap`), ma quello e' un
// controllo generico su tutta la pagina: qui si guarda il nodo NOMINATO, cosi'
// che chi tocca questo componente veda il motivo accanto al codice.
//
// ── ⚠️ E FINO AL 23/8 GUARDAVA IL TEMA SBAGLIATO (23/8) ──
// Il #0f1115 del paragrafo qui sopra e' il fondo SCURO. Questa prova e' nata il
// 3/8, quando `/roadmap` era scura a prescindere, coi colori scritti a mano
// nella pagina. Il 13/8 la voce 132 ha portato `/roadmap` dentro il tema unico
// del sito: `roadmap-tema.css` tiene la notte in `:root` e il giorno in
// `[data-tema="giorno"]`. Da quel giorno una prova che apre la pagina senza
// dichiarare niente prende «sistema» -> GIORNO, e misurava la carta chiara
// mentre il suo stesso commento parlava del fondo scuro. Misurato il 23/8:
// 6,09:1, un numero verde preso sul tema in cui il difetto non c'era mai stato.
//
// Adesso si misura in tutti e due i temi, imposti dove li impone il prodotto
// (`localStorage` piu' il cookie `immaginia.tema`), e prima di leggere un numero
// si controlla che il tema sia arrivato — sul documento e sul CSS. Le due
// braccia sono spiegate in `e2e/tema-sonda.mjs`.
//
// ⚠️ E IL CONTRASTO SI MISURA DIPINGENDO SU UNA TELA. La prima stesura leggeva
// `getComputedStyle(el).color` e ne cavava i numeri con `match(/\d+/g)`: su un
// colore scritto in `oklch(…)` — e su questo sito lo sono quasi tutti — quella
// riga estrae le cifre della stringa e inventa un rapporto. E' lo stesso
// difetto che l'8/8 dichiaro' 1,00 fra un testo e il suo fondo. Ogni misura
// porta il suo CONTROLLO POSITIVO: bianco su nero 21,00 e `#767676` su bianco
// 4,54. Se non tornano, nessun altro numero di questo file vale niente.
//
// ── I PUNTI CIECHI CHE RESTANO, DICHIARATI ──
// · si guarda **un nodo solo**, l'ultimo paragrafo della sezione: il resto della
//   pagina lo copre `test-accessibility.mjs`;
// · si guarda **una sola larghezza** (1200px);
// · il fondo si prende dal primo antenato con un colore, quindi gradienti e
//   immagini sotto il testo non vengono composti.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { TEMI, preparaTema, controllaTema } from "./tema-sonda.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

// ─────────────────────────────────────────────────────────────────────────────
// IL DEBITO DEL CONTRASTO, PER TEMA (23/8).
//
// ⚠️ CRICCHETTO, NON PERDONO. Il tema notte non era mai stato misurato qui: cio'
// che esce alla prima accensione e' preesistente e non si corregge dentro una
// prova — la grafica la decide Marco. Ma una firma nuova e' rossa, e una firma
// nota che peggiora e' rossa uguale.
// ⚠️ La voce del GIORNO non prende suffisso: il perche' sta in `tema-sonda.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
const DEBITO_CONTRASTO = [];
const TOLLERANZA = 0.05;
const firmaContrasto = (tema) => `${tema === "notte" ? "[notte] " : ""}ultimo paragrafo della sezione Creators`;
const DEBITO_PER_FIRMA = new Map(DEBITO_CONTRASTO.map((d) => [firmaContrasto(d.tema), d]));
const debitoVisto = new Set();

/** Il token `--background` di giorno: il metro con cui la notte prova di essere un'altra tavolozza. */
const fondiDiGiorno = new Map();
/** Quanti nodi ha misurato ogni tema. Prima del 23/8 la notte era zero. */
const misuratiPerTema = new Map(TEMI.map((t) => [t.nome, 0]));

/**
 * La sonda: dipinge i colori su una tela e legge i pixel, perche' `oklch(…)`
 * letto come stringa da' numeri inventati. Porta con se' i due controlli
 * positivi, cosi' una sonda scalibrata si denuncia da sola.
 */
const SONDA_CONTRASTO = (selettore) => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 4;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const px = (c) => {
    ctx.clearRect(0, 0, 4, 4);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 4, 4);
    const d = ctx.getImageData(2, 2, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const rat = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  };
  const nodi = document.querySelectorAll(selettore);
  const el = nodi[nodi.length - 1];
  if (!el) return { controllo: null, rapporto: null };
  // Lo sfondo del paragrafo e' trasparente: quello vero e' della sezione.
  let sfondo = el;
  let coloreSfondo = getComputedStyle(sfondo).backgroundColor;
  while (coloreSfondo === "rgba(0, 0, 0, 0)" && sfondo.parentElement) {
    sfondo = sfondo.parentElement;
    coloreSfondo = getComputedStyle(sfondo).backgroundColor;
  }
  return {
    controllo: { bianco: rat(px("#ffffff"), px("#000000")), grigio: rat(px("#767676"), px("#ffffff")) },
    rapporto: rat(px(getComputedStyle(el).color), px(coloreSfondo)),
    colori: `${getComputedStyle(el).color} su ${coloreSfondo}`,
  };
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.goto(`${BASE_URL}/roadmap`, { waitUntil: "domcontentloaded", timeout: 60_000 });

const sezione = page.locator('[data-testid="roadmap-creators-program"]');
check(await sezione.count() === 1, "la sezione Creators e' sulla pagina, una volta sola");

const testo = (await sezione.textContent()) ?? "";

// ── 1. NESSUNA PROMESSA DI COMPENSO ────────────────────────────────────────
// Le prime due sono le frasi esatte che erano live. Le altre due sono le forme
// in cui la promessa potrebbe rientrare senza ricopiare le stesse parole.
for (const [frase, perche] of [
  ["brief pagati", "era la promessa in cima alla sezione, nel titolo"],
  ["compensi reali", "«Durante la beta si pagano compensi reali» era un'offerta, non un'ipotesi"],
  ["pagamenti di prova", "prometteva un pagamento come passo di programma"],
  ["compenso garantito", "e' la forma piu' impegnativa di tutte"],
]) {
  check(!testo.toLowerCase().includes(frase), `non promette «${frase}» — ${perche}`);
}

// Nessuna cifra in euro: il documento interno ne ha (250/mese, 30-100 a
// template, 14-18k di totale) e nessuna di quelle e' stata approvata.
check(
  !/\d\s*(€|euro)/i.test(testo),
  "nessuna cifra in euro: niente e' stato deciso, quindi niente e' scritto",
);

// ── 2. DICHIARA LO STATO VERO ──────────────────────────────────────────────
check(
  testo.includes("non un programma aperto"),
  "porta il contrassegno «una direzione, non un programma aperto»",
);
// 19/8, Marco: al pubblico si racconta la FILOSOFIA, non il denaro — il
// denaro e' privato e vive nella roadmap interna. Quindi il controllo non
// chiede piu' la frase «nessun compenso oggi»: chiede che NESSUNA parola
// di denaro compaia. E' piu' forte di prima, non piu' debole.
check(
  !/compenso|compensi|retribuit|ricavi|incassa|percentuale|pagament|denaro|guadagn/i.test(testo),
  "nemmeno una parola di denaro nella sezione pubblica (compenso, ricavi, percentuale…)",
);

// ── 3. IL CONTRASTO DEL NODO CHE HA ROTTO IL RAMO, NEI DUE TEMI ────────────
// Si misura il colore reso, non la classe: un giorno le classi possono cambiare
// nome, il rapporto di contrasto no. La soglia e' 4,5 per un testo sotto i 18px.
//
// ⚠️ IL GIORNO GIRA PER PRIMO, e non e' un ordine estetico: la controprova della
// notte confronta il token `--background` con quello letto di giorno sulla
// stessa pagina. Se la notte girasse prima non avrebbe niente con cui
// confrontarsi, e `controllaTema` lo direbbe invece di lasciar correre.
const SELETTORE_PARAGRAFO = '[data-testid="roadmap-creators-program"] p';
for (const tema of TEMI) {
  // ⚠️ SI SCRIVE DOVE LEGGE IL PRODOTTO, e PRIMA della navigazione: lo script in
  // cima al `<body>` legge `localStorage` e poi il cookie, e il cookie e' anche
  // l'unica copia che vede il SERVER — cosi' l'HTML esce gia' del colore giusto
  // e non c'e' nessun fotogramma chiaro da cui sbagliare la misura. Scrivere
  // l'attributo a mano a pagina aperta sarebbe invece una corsa contro
  // l'idratazione, e il 23/8 si e' misurato che si perde sotto carico.
  const contesto = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    colorScheme: tema.schema,
  });
  await preparaTema(contesto, tema.nome, BASE_URL);
  const pagina = await contesto.newPage();
  await pagina.goto(`${BASE_URL}/roadmap`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pagina.waitForSelector(SELETTORE_PARAGRAFO, { timeout: 30_000 });
  await pagina.evaluate(() => document.fonts?.ready);

  const { sbagliati } = await controllaTema(pagina, tema.nome, fondiDiGiorno, "/roadmap");
  if (sbagliati.length) {
    // Nessun numero e' affidabile: si dice, e non si misura. Un «verde di notte»
    // preso su una pagina chiara e' la peggiore delle bugie.
    check(false, `tema ${tema.nome}: NON APPLICATO — ${sbagliati.join(" · ")}`);
    await contesto.close();
    continue;
  }

  const m = await pagina.evaluate(SONDA_CONTRASTO, SELETTORE_PARAGRAFO);
  check(
    m.controllo?.bianco === 21 && m.controllo?.grigio === 4.54,
    `[${tema.nome}] la sonda del contrasto e' tarata (${m.controllo?.bianco} / ${m.controllo?.grigio})`,
  );
  if (m.rapporto === null) {
    check(false, `[${tema.nome}] il paragrafo da misurare non c'e': niente da leggere`);
    await contesto.close();
    continue;
  }
  misuratiPerTema.set(tema.nome, 1);

  // ── IL CRICCHETTO ──
  const firma = firmaContrasto(tema.nome);
  const noto = DEBITO_PER_FIRMA.get(firma);
  if (m.rapporto >= 4.5) {
    check(
      true,
      `[${tema.nome}] l'ultimo paragrafo sta sopra la soglia di contrasto (${m.rapporto}:1, serve 4,5) — era 3,97 e ha tenuto main rosso dodici ore`,
    );
  } else if (noto) {
    debitoVisto.add(firma);
    check(
      m.rapporto >= noto.rapporto - TOLLERANZA,
      m.rapporto >= noto.rapporto - TOLLERANZA
        ? `[${tema.nome}] a debito noto dal 23/8 e non peggiorato (${m.rapporto}:1, era ${noto.rapporto}) — ${m.colori}`
        : `[${tema.nome}] PEGGIORATO: era ${noto.rapporto} il 23/8, adesso ${m.rapporto} — ${m.colori}`,
    );
  } else {
    check(false, `[${tema.nome}] NUOVO: l'ultimo paragrafo sta a ${m.rapporto}:1, serve 4,5 — ${m.colori}`);
  }

  await contesto.close();
}

// ⚠️ QUANTI NODI PER TEMA, SCRITTO A OGNI CORSA. Prima del 23/8 la riga della
// notte avrebbe detto «0», e nessuno se ne era accorto perche' il numero non
// c'era. Zero su un tema non e' «tutto verde»: e' «non ho guardato».
console.log("\nNodi misurati per tema:");
for (const [nome, quanti] of misuratiPerTema) {
  console.log(`  ${String(quanti).padStart(2)} · tema ${nome}`);
  if (!quanti) check(false, `tema ${nome}: ZERO nodi misurati — la sonda non ha guardato questo tema`);
}

// ⚠️ IL DEBITO SI STAMPA PER INTERO A OGNI CORSA, anche a tutto verde.
const spariti = DEBITO_CONTRASTO.filter((d) => !debitoVisto.has(firmaContrasto(d.tema)));
console.log(
  DEBITO_CONTRASTO.length === 0
    ? "\nDebito noto del contrasto: nessuno — il cricchetto e' a zero, di notte come di giorno."
    : `\nDebito noto del contrasto: ${DEBITO_CONTRASTO.length} voci, ${DEBITO_CONTRASTO.length - spariti.length} ancora in pagina.`,
);
if (spariti.length) {
  console.log(`\n${spariti.length} voci non si vedono piu' — CORRETTE: vanno tolte da DEBITO_CONTRASTO in questo file:`);
  for (const d of spariti) console.log(`  · [${d.tema}] ${d.cosa}`);
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exitCode = 1;
}
await browser.close();
