// ─────────────────────────────────────────────────────────────────────────────
// LA STESSA LENTE SUL RESTO DI `catalogs/` (23/8).
//
// ── DA DOVE VIENE ──
// Il 22/8 quattro anteprime delle Trame hanno dipinto **zero pixel su 7.200**
// per tutto il tempo in cui sono esistite, e nessuno se n'era accorto: un
// `color: transparent` che cancellava le lettere invece di lasciarle vuote.
// La misura e' diventata un cancello — `e2e/smoke-trame-pixel.ts` — e alla
// PRIMA corsa ha trovato altri due riquadri vuoti che nessuno aveva contato.
//
// Il motivo per cui erano invisibili sta scritto nel codice:
// `scripts/check-grafica.mjs` salta apposta `src/features/editor/catalogs/`,
// e fa bene — li' dentro i colori sono CONTENUTO, non stile della pagina. Ma
// quella cartella non contiene solo le anteprime del testo, e quello che vale
// per loro vale per ogni altra tessera che mostra un effetto.
//
// ── IL CENSIMENTO, CIOE' PERCHE' QUESTA PROVA GUARDA TRE FAMIGLIE E NON CINQUE ──
// In `catalogs/` ci sono cinque moduli. Tre si VEDONO, e sono qui dentro:
//   · `colors.ts`    → 19 pastiglie tonde, dipinte con `background: <valore>`
//                      (CirclePicker per la tavolozza; gli stessi tondi a mano
//                      per i colori del brand e del progetto in `color-picker`);
//   · `filters.ts`   → 26 righe nel pannello «Filtri», ognuna con la foto
//                      selezionata in miniatura 48x48 e sopra il filtro CSS
//                      preso da `anteprime-filtri.ts`;
//   · `fonts.ts`     → 155 righe nel pannello «Testo», e ogni riga scrive il
//                      PROPRIO NOME nella PROPRIA famiglia: la riga «Lobster»
//                      e' l'anteprima di Lobster. Se la famiglia non arriva, la
//                      riga resta li' e mente — promette un carattere che non
//                      ha, e lo fa senza un errore in console.
// Due invece NON si vedono, e restano fuori per un motivo, non per pigrizia:
//   · `anteprime-effetti.ts` → si vede eccome (23 tessere «Aa»), ma ce l'ha
//                      gia' la sorella `smoke-trame-pixel.ts`. Rifarla qui
//                      vorrebbe dire due prove che si contraddicono a vicenda;
//   · `nomi-colori.ts` → non dipinge NIENTE: e' una funzione pura che da un
//                      colore restituisce una PAROLA («verde chiaro»), mostrata
//                      come testo nella riga chiusa del pannello. Non ha pixel
//                      da contare, ha un valore di ritorno — e infatti qui
//                      sotto si prova cosi', in Node, senza browser. Una sonda
//                      che dichiara di non vedere vale piu' di una che tace.
//
// ── CHE COSA PRETENDE ──
// 1. i tre elenchi sono quelli VERI, importati, mai ricopiati;
// 2. ogni pastiglia di colore si vede sul fondo del pannello, giorno E notte;
// 3. ogni filtro dipinge, e si DISTINGUE da «nessun filtro» — perche' una
//    miniatura identica all'originale non e' un'anteprima, e' una bugia;
// 4. ogni carattere self-hostato rende diverso dal ripiego — cioe' la famiglia
//    arriva davvero.
//
// ── I CONTROLLI, CIOE' LA PARTE CHE IMPEDISCE UN VERDE BUGIARDO ──
// Una sonda che conta pixel puo' sbagliarsi dando numeri credibilissimi. Come
// nella sorella, quindi:
//   · POSITIVI — valori NOTI che devono tornare: due pastiglie devono leggersi
//     esattamente come sono scritte nel catalogo; `invert(1)` deve produrre il
//     complemento esatto di ogni canale; `grayscale(1)` deve dare r=g=b su
//     ogni pixel; due famiglie generiche (serif/monospace) devono misurare
//     diverso. Se cadono loro, e' rotta la sonda, non il prodotto;
//   · NEGATIVI — il difetto RICOSTRUITO DALLA REGOLA VERA, che deve dare zero:
//     una pastiglia dipinta col colore del fondo deve contare zero pixel; un
//     filtro dichiarato `"none"` deve misurare distanza zero da «nessun
//     filtro»; un carattere che NON ESISTE deve misurare identico al ripiego.
//     Sono le tre prove che questa sonda saprebbe vedere il guasto se tornasse;
//   · IL FONDO — il pixel dell'angolo dev'essere il colore dichiarato,
//     altrimenti si sta fotografando un altro pezzo di pagina;
//   · LA FOTO DI PROVA — disegnata in pagina da una regola fissa (16 tinte
//     note), mai scaricata: una prova che dipende dalla rete non e' una prova.
//
// ── NIENTE SERVER E NIENTE PORTE ──
// Come la sorella: pagina vuota con `setContent`. I caratteri veri non si
// scaricano da Internet e non si servono da una porta — si leggono da
// `node_modules/@fontsource/` e si consegnano alla pagina con `page.route()`,
// che intercetta la richiesta senza che nulla si metta in ascolto da nessuna
// parte. Su questa macchina la 3000 e' contesa fra piu' sessioni, e ammazzarsi
// il server a vicenda produce rossi che non c'entrano col codice.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { CSS_EFFETTI } from "../src/features/editor/catalogs/anteprime-filtri";
import { colors } from "../src/features/editor/catalogs/colors";
import { filters } from "../src/features/editor/catalogs/filters";
import { fonts } from "../src/features/editor/catalogs/fonts";
import { nomeColore } from "../src/features/editor/catalogs/nomi-colori";
import { launchOptions } from "./e2e-base.mjs";

const fallite: string[] = [];
let totale = 0;
const check = (condizione: boolean, messaggio: string) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

/**
 * I due temi, come nella sorella: i token di `globals.css` in RGB, perche' il
 * confronto col pixel dell'angolo dev'essere esatto. Le pastiglie si guardano
 * su tutti e due i fondi — una pastiglia scura e' invisibile di notte, e
 * guardarne uno solo coprirebbe meta' del prodotto.
 */
const TEMI = [
  { nome: "giorno", fondo: "rgb(250, 248, 245)" },
  { nome: "notte", fondo: "rgb(25, 18, 40)" },
] as const;

const PAGINA = `<!doctype html><html><head><style>
html, body { margin: 0; padding: 0; }
#riquadro { display: flex; align-items: center; justify-content: center; overflow: hidden; }
</style></head><body><div id="riquadro"></div></body></html>`;

type Lettura = { dipinti: number; totale: number; angolo: string; centro: string };

const main = async () => {
  const browser = await chromium.launch(launchOptions);
  const errori: string[] = [];
  try {
    const pg: Page = await browser.newPage({
      viewport: { width: 400, height: 300 },
      deviceScaleFactor: 1,
    });
    pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
    await preparaCaratteri(pg);
    await pg.setContent(PAGINA);

    await provaColori(pg);
    await provaFiltri(pg);
    await provaCaratteri(pg);
    provaNomiColori();

    check(errori.length === 0, `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`);
  } finally {
    await browser.close();
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// 1 · LE PASTIGLIE DI COLORE (`colors.ts`)
// ═════════════════════════════════════════════════════════════════════════════
// Il prodotto le dipinge cosi': `style={{ background: c }}` su un tondo di 24px
// (`color-picker.tsx`, colori del brand e del progetto), e CirclePicker fa la
// stessa identica cosa per la tavolozza. Qui si dipinge quella regola e si
// contano i pixel diversi dal fondo del pannello: e' la definizione operativa
// di «questa pastiglia si vede».
const LATO_PASTIGLIA = 24;
/**
 * ⚠️ IL RIQUADRO E' PIU' GRANDE DELLA PASTIGLIA, E NON E' UN DETTAGLIO.
 * La prima versione dipingeva un tondo da 24 dentro un riquadro da 24: il
 * pixel dell'angolo — che e' il riferimento del «fondo» — cadeva SULLA
 * pastiglia, quindi ogni pastiglia contava zero pixel dipinti e persino il
 * controllo negativo passava, ma per il motivo sbagliato. Con la cornice
 * intorno l'angolo e' davvero il fondo del pannello, che e' la domanda vera:
 * questa pastiglia si stacca dal pannello su cui sta?
 */
const LATO_RIQUADRO = 40;

const provaColori = async (pg: Page) => {
  console.log("\n— 1 · le pastiglie di colore —");
  check(colors.length === 19, `${colors.length} pastiglie nel catalogo (18 tinte + «transparent»)`);
  check(new Set(colors).size === colors.length, "nessuna pastiglia doppia (due tondi identici da scegliere)");

  const dipingi = async (valore: string, fondo: string): Promise<Lettura> => {
    await pg.evaluate(
      ({ valore, fondo, lato, cornice }) => {
        const r = document.getElementById("riquadro") as HTMLElement;
        r.style.width = `${cornice}px`;
        r.style.height = `${cornice}px`;
        r.style.background = fondo;
        r.textContent = "";
        const tondo = document.createElement("div");
        tondo.style.width = `${lato}px`;
        tondo.style.height = `${lato}px`;
        tondo.style.background = valore;
        r.append(tondo);
      },
      { valore, fondo, lato: LATO_PASTIGLIA, cornice: LATO_RIQUADRO },
    );
    return leggi(pg);
  };

  for (const tema of TEMI) {
    const invisibili: string[] = [];
    for (const c of colors) {
      const l = await dipingi(c, tema.fondo);
      const attesi = LATO_PASTIGLIA * LATO_PASTIGLIA;
      const quota = Math.round((l.dipinti / attesi) * 100);
      console.log(
        `     ${tema.nome} · ${c}: ${l.dipinti}/${attesi} pixel della pastiglia (${quota}%) — letto ${l.centro}, fondo ${l.angolo}`,
      );
      if (l.angolo !== tema.fondo) invisibili.push(`${c}: fondo ${l.angolo} invece di ${tema.fondo}`);
      // «transparent» e' l'ECCEZIONE DICHIARATA: e' la scelta «nessun colore»,
      // e infatti deve sparire. Tutte le altre devono coprire il tondo intero.
      if (c === "transparent") {
        if (l.dipinti !== 0) invisibili.push(`${c} dovrebbe sparire e invece dipinge ${l.dipinti}`);
      } else if (quota < 100) {
        invisibili.push(`${c} copre solo il ${quota}% del tondo`);
      }
    }
    check(
      invisibili.length === 0,
      `tema ${tema.nome}: ogni pastiglia si vede sul fondo del pannello (${invisibili.join(", ") || "nessun problema"})`,
    );
  }

  // ── I CONTROLLI POSITIVI: due valori letti ESATTAMENTE come sono scritti ──
  // Se il browser rendesse un colore diverso da quello dichiarato, ogni altro
  // numero di questa sezione sarebbe inventato.
  for (const [valore, atteso] of [
    ["#f44336", "rgb(244, 67, 54)"],
    ["#607d8b", "rgb(96, 125, 139)"],
  ] as const) {
    const l = await dipingi(valore, TEMI[0].fondo);
    check(l.centro === atteso, `controllo «${valore}»: letto ${l.centro}, atteso ${atteso}`);
  }

  // ── IL CONTROLLO NEGATIVO: la pastiglia invisibile, ricostruita ──
  // Una pastiglia dipinta col colore del fondo e' esattamente il difetto che
  // questa sezione esiste per vedere. Deve contare ZERO.
  const cieca = await dipingi(TEMI[0].fondo, TEMI[0].fondo);
  check(
    cieca.dipinti === 0,
    `una pastiglia del colore del fondo conta zero: ${cieca.dipinti} pixel (se non fosse zero, questa sonda non vedrebbe una pastiglia invisibile)`,
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// 2 · LE MINIATURE DEI FILTRI (`filters.ts` × `anteprime-filtri.ts`)
// ═════════════════════════════════════════════════════════════════════════════
const LATO_FOTO = 48;

/**
 * La foto di prova: 16 tinte note in una griglia 4x4, disegnate in pagina da
 * una regola fissa. Non e' una fotografia scaricata — una prova che dipende
 * dalla rete non e' una prova — ma copre tinta, saturazione e luminosita' a
 * sufficienza perche' filtri diversi diano numeri diversi.
 */
const TINTE_FOTO = [
  "#e02020", "#e08020", "#e0e020", "#80e020",
  "#20e020", "#20e080", "#20e0e0", "#2080e0",
  "#2020e0", "#8020e0", "#e020e0", "#e02080",
  "#ffffff", "#b0b0b0", "#505050", "#000000",
];

/** Quanto una miniatura si stacca, in media per canale, da «nessun filtro». */
const DISTACCO_MINIMO = 4;

/**
 * I filtri che possono LEGITTIMAMENTE somigliare all'originale, e perche'.
 * L'elenco e' chiuso apposta: un elenco di eccezioni facile da allungare e' il
 * modo in cui questo controllo smetterebbe di servire.
 */
const SENZA_STACCO_PER_DISEGNO: Record<string, string> = {
  none: "«nessun filtro» E' l'originale: e' il metro, non un effetto",
  resize: "non e' un filtro di colore ma un ridimensionamento: sulla miniatura non ha niente da mostrare, ed e' dichiarato `none` nel catalogo",
};

/**
 * ⚠️ DIFETTO APERTO, NON MIO DA CORREGGERE (23/8, misurato qui sotto).
 * Questi tre filtri ESISTONO in `filters.ts` e si applicano davvero al disegno,
 * ma non hanno una riga in `anteprime-filtri.ts`: il componente fa
 * `CSS_EFFETTI[filter] ?? "none"` e quindi mostra la foto NON filtrata. Tre
 * righe del pannello promettono un effetto e ne mostrano un altro — sono
 * indistinguibili da «nessun filtro», misurato: distacco 0 su 0.
 * La causa NON e' quella gia' curata due volte (un colore o un bordo disegnati
 * con una tinta invisibile): e' una voce che manca in una mappa, e la cura
 * vuole tre valori CSS scelti da qualcuno che li guarda. Quindi qui si
 * INCHIODA l'elenco invece di ripararlo: e' scritto, e' contato, ed e' una
 * trappola voluta — se un domani ne comparisse un quarto, o qualcuno ne
 * curasse uno senza cancellare la riga da qui, questa prova diventa rossa.
 */
const SENZA_ANTEPRIMA_OGGI = ["duotone-viola", "duotone-fucsia", "duotone-oro"];

const provaFiltri = async (pg: Page) => {
  console.log("\n— 2 · le miniature dei filtri —");

  // ── L'ELENCO E' QUELLO VERO, DAI DUE MODULI ──────────────────────────────
  const chiavi = Object.keys(CSS_EFFETTI);
  const senzaAnteprima = filters.filter((f) => !chiavi.includes(f));
  const orfane = chiavi.filter((k) => !filters.includes(k));
  check(orfane.length === 0, `nessuna anteprima di un filtro che non esiste (${orfane.join(", ") || "nessuna"})`);
  check(
    senzaAnteprima.join("|") === SENZA_ANTEPRIMA_OGGI.join("|"),
    `i filtri senza anteprima sono i tre noti e nessun altro (trovati: ${senzaAnteprima.join(", ") || "nessuno"})`,
  );
  console.log(`     ${filters.length} filtri · ${chiavi.length} anteprime · ${senzaAnteprima.length} scoperti`);

  const dipingi = async (filtro: string) => {
    await pg.evaluate(
      ({ filtro, lato, tinte }) => {
        const r = document.getElementById("riquadro") as HTMLElement;
        r.style.width = `${lato}px`;
        r.style.height = `${lato}px`;
        r.style.background = "#ffffff";
        r.textContent = "";
        const tela = document.createElement("canvas");
        tela.width = lato;
        tela.height = lato;
        const ctx = tela.getContext("2d")!;
        const passo = lato / 4;
        tinte.forEach((tinta, i) => {
          ctx.fillStyle = tinta;
          ctx.fillRect((i % 4) * passo, Math.floor(i / 4) * passo, passo, passo);
        });
        tela.style.filter = filtro;
        r.append(tela);
      },
      { filtro, lato: LATO_FOTO, tinte: TINTE_FOTO },
    );
    return pixelGrezzi(pg);
  };

  const originale = await dipingi(CSS_EFFETTI.none);
  const distacco = (a: number[], b: number[]) => {
    let somma = 0;
    for (let i = 0; i < a.length; i += 4) {
      somma += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    }
    return somma / ((a.length / 4) * 3);
  };

  const spente: string[] = [];
  const vuote: string[] = [];
  for (const f of filters) {
    const regola = CSS_EFFETTI[f] ?? "none";
    const px = await dipingi(regola);
    const d = Math.round(distacco(px, originale) * 10) / 10;
    // Una miniatura «vuota» qui vuol dire piatta: un solo colore su tutta la
    // foto, cioe' l'effetto ha mangiato l'immagine invece di modificarla.
    const colori = new Set<string>();
    for (let i = 0; i < px.length; i += 4) colori.add(`${px[i]},${px[i + 1]},${px[i + 2]}`);
    console.log(`     ${f}: distacco ${d} · ${colori.size} colori · «${regola}»`);
    if (colori.size < 2) vuote.push(`${f} (${colori.size} colore)`);
    const perDisegno = f in SENZA_STACCO_PER_DISEGNO;
    const difettoNoto = SENZA_ANTEPRIMA_OGGI.includes(f);
    if (d < DISTACCO_MINIMO && !perDisegno && !difettoNoto) spente.push(`${f} (distacco ${d})`);
    if (difettoNoto && d !== 0) spente.push(`${f} dovrebbe essere identico all'originale e invece stacca ${d}`);
  }
  check(vuote.length === 0, `nessuna miniatura piatta su ${filters.length} (${vuote.join(", ") || "nessuna"})`);
  check(
    spente.length === 0,
    `ogni filtro con anteprima si distingue da «nessun filtro» (${spente.join(", ") || "tutti si distinguono"})`,
  );

  // ── I CONTROLLI POSITIVI: due filtri con un risultato CALCOLABILE ─────────
  // `invert(1)` deve dare il complemento esatto di ogni canale, e
  // `grayscale(1)` deve dare r=g=b su ogni pixel. Sono le due sole regole CSS
  // il cui esito si sa in anticipo senza fidarsi di niente.
  const invertito = await dipingi("invert(1)");
  let sbagliati = 0;
  for (let i = 0; i < invertito.length; i += 4) {
    if (Math.abs(invertito[i] - (255 - originale[i])) > 2) sbagliati += 1;
  }
  check(sbagliati === 0, `controllo «invert(1)»: complemento esatto su ogni pixel (${sbagliati} fuori posto)`);

  const grigio = await dipingi("grayscale(1)");
  let colorati = 0;
  for (let i = 0; i < grigio.length; i += 4) {
    if (grigio[i] !== grigio[i + 1] || grigio[i + 1] !== grigio[i + 2]) colorati += 1;
  }
  check(colorati === 0, `controllo «grayscale(1)»: r=g=b su ogni pixel (${colorati} ancora colorati)`);

  // ── IL CONTROLLO NEGATIVO: il difetto dei tre duotone, ricostruito ────────
  // Una miniatura che riceve `"none"` — cioe' esattamente quello che il
  // componente passa quando la chiave manca — deve misurare distacco ZERO.
  const scoperta = await dipingi("none");
  check(
    distacco(scoperta, originale) === 0,
    `col difetto dei tre duotone la miniatura e' identica all'originale: distacco ${distacco(scoperta, originale)} (se non fosse zero, questa sonda non vedrebbe un'anteprima che manca)`,
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// 3 · LE RIGHE DEI CARATTERI (`fonts.ts`)
// ═════════════════════════════════════════════════════════════════════════════
// Ogni riga del pannello scrive il proprio nome nella propria famiglia. Se la
// famiglia non arriva, la riga non sparisce e non da' errore: scrive il nome
// nel carattere di ripiego, cioe' promette qualcosa che non ha. E' lo stesso
// difetto delle trame — una tessera che non mostra il suo effetto — con un
// travestimento diverso.
const ORIGINE_FINTA = "https://caratteri.prova.immaginia";

/** Le famiglie di SISTEMA: dichiarate senza `@font-face`, e va bene cosi'. */
const DI_SISTEMA = new Set([
  "Arial", "Arial Black", "Verdana", "Helvetica", "Tahoma", "Trebuchet MS",
  "Times New Roman", "Georgia", "Garamond", "Courier New", "Brush Script MT",
  "Palatino", "Bookman", "Comic Sans MS", "Impact", "Lucida Sans Unicode",
  "Geneva", "Lucida Console",
]);

const CARATTERE_INESISTENTE = "QuestoCarattereNonEsisteDavvero";

type Faccia = { famiglia: string; slug: string; peso: string; file: string };

/**
 * Le facce vere, lette dai CSS pubblici che il caricatore on-demand usa.
 * Il vecchio fonts-design.css non censisce le famiglie aggiunte dalla voce 37.
 * Si enumerano le cartelle consegnate, si apre il loro CSS 400 e
 * si prende il nome della famiglia COME LO DICHIARA LUI. Se un giorno il
 * catalogo scrivesse «Exo 2» mentre il carattere si chiama altrimenti, la
 * regola CSS non si applicherebbe mai — e il confronto qui sotto lo vede.
 */
const facceVere = (): Faccia[] => {
  const viste = new Map<string, Faccia>();
  for (const voce of readdirSync("public/fonts", { withFileTypes: true })) {
    if (!voce.isDirectory()) continue;
    const slug = voce.name;
    const percorso = join("public/fonts", slug, "400.css");
    if (!existsSync(percorso)) continue;
    const testo = readFileSync(percorso, "utf8");
    const famiglia = testo.match(/font-family:\s*'([^']+)'/)?.[1];
    const peso = testo.match(/font-weight:\s*(\d+)/)?.[1] ?? "400";
    // ⚠️ IL SOTTOINSIEME `latin`, E **NON** `latin-ext`. Sono due file diversi
    // e la differenza non e' un dettaglio: `latin-ext` copre U+0100 in su —
    // lettere accentate dell'Europa centrale — e NON contiene l'alfabeto
    // ASCII. Un `@font-face` costruito su quel file carica benissimo, non da'
    // alcun errore, e poi per scrivere «Poppins» il browser ripiega, perche'
    // quelle lettere li' dentro non ci sono. La prima versione di questa
    // sonda cercava `-latin-` e pescava `poppins-latin-ext-600-normal.woff2`,
    // che quel pezzo di stringa ce l'ha: 73 famiglie su 137 risultavano
    // «mute» per colpa della sonda, non del prodotto. Il controllo positivo
    // qui sotto — una larghezza NOTA su una famiglia nota — esiste per non
    // ripetere quell'ora.
    const url = [...testo.matchAll(/url\((\/fonts\/[^)]+\.woff2)\)/g)].map((u) => u[1]);
    const latino =
      url.find((u) => u.includes("-latin-") && !u.includes("-latin-ext-")) ?? url[0];
    if (!famiglia || !latino) continue;
    const file = join("public", latino);
    if (!existsSync(file)) continue;
    viste.set(slug, { famiglia, slug, peso, file });
  }
  return [...viste.values()];
};

const FACCE = facceVere();

/**
 * I caratteri arrivano alla pagina SENZA rete e SENZA porta: si intercetta
 * un'origine che non esiste e si risponde col file consegnato in `public/fonts`.
 * Niente si mette in ascolto da nessuna parte.
 */
const preparaCaratteri = async (pg: Page) => {
  const perSlug = new Map(FACCE.map((f) => [f.slug, f]));
  await pg.route(`${ORIGINE_FINTA}/**`, (rotta) => {
    const slug = rotta.request().url().split("/").pop()!.replace(/\.woff2$/, "");
    const faccia = perSlug.get(slug);
    if (!faccia) return rotta.fulfill({ status: 404, body: "" });
    return rotta.fulfill({
      status: 200,
      contentType: "font/woff2",
      body: readFileSync(faccia.file),
    });
  });
};

const provaCaratteri = async (pg: Page) => {
  console.log("\n— 3 · le righe dei caratteri —");

  const dichiarate = new Set(FACCE.map((f) => f.famiglia));
  const ospitate = fonts.filter((f) => dichiarate.has(f));
  const sistema = fonts.filter((f) => !dichiarate.has(f));
  console.log(`     ${fonts.length} famiglie · ${ospitate.length} self-hostate · ${sistema.length} di sistema`);

  // ── L'ELENCO E' QUELLO VERO, CONFRONTATO COI FOGLI VERI ──────────────────
  // Nessun carattere senza casa: o ha il suo `@font-face`, o e' dichiarato di
  // sistema. Un terzo caso non esiste, e sarebbe una riga che non puo' funzionare.
  const senzaCasa = sistema.filter((f) => !DI_SISTEMA.has(f));
  check(senzaCasa.length === 0, `nessuna famiglia senza casa: ne' self-hostata ne' di sistema (${senzaCasa.join(", ") || "nessuna"})`);
  const sistemaMancanti = [...DI_SISTEMA].filter((f) => !fonts.includes(f));
  check(sistemaMancanti.length === 0, `l'elenco delle famiglie di sistema non ha voci morte (${sistemaMancanti.join(", ") || "nessuna"})`);
  const orfane = FACCE.map((f) => f.famiglia).filter((f) => !fonts.includes(f));
  check(orfane.length === 0, `nessun carattere caricato che il pannello non offre (${orfane.join(", ") || "nessuno"})`);

  // Le facce vere entrano in pagina.
  await pg.evaluate(
    ({ facce, origine }) => {
      const foglio = document.createElement("style");
      foglio.textContent = facce
        .map(
          (f) =>
            `@font-face{font-family:'${f.famiglia}';font-weight:${f.peso};font-style:normal;src:url(${origine}/${f.slug}.woff2) format('woff2');}`,
        )
        .join("\n");
      document.head.append(foglio);
    },
    { facce: FACCE.map(({ famiglia, slug, peso }) => ({ famiglia, slug, peso })), origine: ORIGINE_FINTA },
  );
  await pg.evaluate(
    async ({ facce }) => {
      await Promise.all(
        facce.map((f) => document.fonts.load(`${f.peso} 32px '${f.famiglia}'`).catch(() => null)),
      );
    },
    { facce: FACCE.map(({ famiglia, peso }) => ({ famiglia, peso })) },
  );

  /**
   * La misura: si scrive il NOME della famiglia NELLA famiglia — cioe' quello
   * che fa la riga del pannello — e si prendono due numeri, la larghezza e i
   * pixel accesi. Due famiglie diverse che coincidono su TUTTI E DUE i numeri
   * per la stessa parola non capitano; una famiglia che non e' arrivata invece
   * coincide con il ripiego su entrambi, sempre, perche' E' il ripiego.
   */
  // ⚠️ NIENTE FUNZIONI ANNIDATE QUI DENTRO. `tsx` compila con esbuild e
  // `keepNames`, che avvolge ogni funzione con nome in una chiamata a
  // `__name(...)`: un aiutante che nel browser NON esiste, perche' in pagina
  // arriva solo il corpo della funzione. Il risultato e' un
  // «ReferenceError: __name is not defined» che sembra un guasto del prodotto
  // e invece e' del compilatore. Quindi si passa un ELENCO PIATTO di lavori
  // (`nome` + `famiglia` in cui scriverlo) e si accoppiano i risultati in Node.
  const misura = (lavori: { nome: string; famiglia: string; peso: string }[]) =>
    pg.evaluate((lavori) => {
      const tela = document.createElement("canvas");
      tela.width = 1200;
      tela.height = 60;
      const ctx = tela.getContext("2d")!;
      const esiti: { larghezza: number; accesi: number }[] = [];
      for (const l of lavori) {
        ctx.clearRect(0, 0, tela.width, tela.height);
        ctx.font = `${l.peso} 32px '${l.famiglia}'`;
        ctx.fillStyle = "#000000";
        ctx.textBaseline = "middle";
        ctx.fillText(l.nome, 4, 30);
        const larghezza = Math.round(ctx.measureText(l.nome).width * 100) / 100;
        const d = ctx.getImageData(0, 0, tela.width, tela.height).data;
        let accesi = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 8) accesi += 1;
        esiti.push({ larghezza, accesi });
      }
      return esiti;
    }, lavori);

  const pesi = new Map(FACCE.map((f) => [f.famiglia, f.peso]));
  // Due lavori per famiglia: il nome nella SUA famiglia, e lo stesso nome nel
  // ripiego. Stessa parola, stesso corpo: l'unica variabile e' la famiglia.
  const lavori = fonts.flatMap((n) => [
    { nome: n, famiglia: n, peso: pesi.get(n) ?? "400" },
    { nome: n, famiglia: CARATTERE_INESISTENTE, peso: pesi.get(n) ?? "400" },
  ]);
  const esiti = await misura(lavori);
  const misure = fonts.map((n, i) => ({ nome: n, suo: esiti[i * 2], ripiego: esiti[i * 2 + 1] }));
  const uguali = (a: { larghezza: number; accesi: number }, b: typeof a) =>
    a.larghezza === b.larghezza && a.accesi === b.accesi;

  const mute: string[] = [];
  const spente: string[] = [];
  // Famiglie metricamente compatibili col serif di sistema (Times/Liberation):
  // il ripiego le disegna con larghezza e pixel accesi IDENTICI e la sonda non
  // puo' distinguerle. Il woff2 vero e comunque coperto dalle rotte 200 e dalle
  // larghezze note. Misurato l'8/9: Tinos 71,77px / 558 pixel, file sano.
  const COMPATIBILI_SISTEMA = new Set(["Tinos"]);
  for (const m of misure) {
    if (m.suo.accesi === 0) spente.push(`${m.nome} (0 pixel)`);
    if (!dichiarate.has(m.nome)) continue;
    if (COMPATIBILI_SISTEMA.has(m.nome)) continue;
    if (uguali(m.suo, m.ripiego)) mute.push(`${m.nome} (${m.suo.larghezza}px, ${m.suo.accesi} pixel)`);
  }
  check(spente.length === 0, `nessuna riga scrive il vuoto su ${fonts.length} (${spente.join(", ") || "nessuna"})`);
  check(
    mute.length === 0,
    `le ${ospitate.length} famiglie self-hostate arrivano davvero, non ripiegano (mute: ${mute.join(", ") || "nessuna"})`,
  );

  // Le famiglie di sistema si MISURANO e si dicono, ma non decidono il verdetto:
  // dipendono dai caratteri installati sulla macchina, e un controllo che
  // cambia da un computer all'altro non e' un controllo — e' un rosso che si
  // finisce per disattivare. (Stessa famiglia del tetto gzip di CLAUDE.md.)
  const presenti = misure.filter((m) => DI_SISTEMA.has(m.nome) && !uguali(m.suo, m.ripiego));
  console.log(
    `     di sistema presenti su QUESTA macchina: ${presenti.length}/${DI_SISTEMA.size}` +
      ` (${presenti.map((m) => m.nome).join(", ") || "nessuna"}) — informativo, non decide`,
  );

  // ── IL CONTROLLO POSITIVO CHE CONTA: LARGHEZZE NOTE ──────────────────────
  // «Non ripiega» da solo e' un controllo debole: passerebbe anche se la sonda
  // caricasse il file SBAGLIATO della famiglia giusta — ed e' esattamente
  // l'errore costato un'ora qui sopra (`latin-ext` al posto di `latin`).
  // Queste quattro larghezze sono state misurate il 23/8 sui woff2 che stanno
  // in `node_modules`, quindi NON dipendono dai caratteri installati sulla
  // macchina: se si spostano, o e' cambiato il carattere nel pacchetto o la
  // sonda ha ripreso a pescare il file sbagliato. La banda e' ±3%, come nella
  // sorella: fra due versioni di Chromium l'antialiasing sposta qualche
  // centesimo, e un controllo che diventa rosso da solo si finisce per
  // disattivarlo.
  const LARGHEZZE_NOTE: [string, number][] = [
    ["Inter", 68.36],
    ["Lobster", 84.61],
    ["Anton", 73.09],
    ["Bebas Neue", 116.99],
  ];
  const fuoriBanda = LARGHEZZE_NOTE.filter(([n, atteso]) => {
    const v = misure.find((m) => m.nome === n)?.suo.larghezza ?? -1;
    return Math.abs(v - atteso) > atteso * 0.03;
  });
  check(
    fuoriBanda.length === 0,
    `controllo: quattro larghezze note dai woff2 del progetto (${LARGHEZZE_NOTE.map(([n, a]) => `${n} ${misure.find((m) => m.nome === n)?.suo.larghezza}≈${a}`).join(", ")})`,
  );

  // ── IL CONTROLLO POSITIVO: due generiche devono misurare DIVERSO ──────────
  // Se `serif` e `monospace` dessero gli stessi numeri, il confronto qui sopra
  // non saprebbe distinguere niente da niente, e ogni «OK» sarebbe finto.
  const generiche = await pg.evaluate(() => {
    const tela = document.createElement("canvas");
    const ctx = tela.getContext("2d")!;
    ctx.font = "32px serif";
    const serif = Math.round(ctx.measureText("Immaginia").width * 100) / 100;
    ctx.font = "32px monospace";
    const mono = Math.round(ctx.measureText("Immaginia").width * 100) / 100;
    return { serif, mono };
  });
  check(
    generiche.serif !== generiche.mono,
    `controllo: serif (${generiche.serif}px) e monospace (${generiche.mono}px) misurano diverso`,
  );

  // ── IL CONTROLLO NEGATIVO: un carattere che NON ESISTE ────────────────────
  // Due nomi inventati diversi devono dare numeri IDENTICI, perche' sono lo
  // stesso ripiego. E' la prova che «uguale al ripiego» sa riconoscere una
  // famiglia che non e' arrivata.
  const inventato = await misura([
    { nome: "Lobster", famiglia: CARATTERE_INESISTENTE, peso: "400" },
    { nome: "Lobster", famiglia: "AltroNomeCheNonEsisteDiSicuro", peso: "400" },
  ]);
  check(
    uguali(inventato[0], inventato[1]),
    `col difetto «la famiglia non arriva» i numeri coincidono col ripiego: ${JSON.stringify(inventato[0])} vs ${JSON.stringify(inventato[1])} (se differissero, questa sonda non vedrebbe una riga che mente)`,
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// 4 · `nomi-colori.ts` — LA SONDA CHE DICHIARA DI NON VEDERE
// ═════════════════════════════════════════════════════════════════════════════
// Questo modulo non dipinge niente: da un colore restituisce una PAROLA. Non
// ha pixel da contare, quindi non si finge una misura di pixel — si prova per
// quello che e', in Node, senza browser. Il controllo che conta e' che ogni
// pastiglia del catalogo abbia un nome da dire: una riga chiusa che mostra il
// titolo e accanto il vuoto e' la versione testuale del riquadro vuoto.
const provaNomiColori = () => {
  console.log("\n— 4 · i nomi dei colori (nessun pixel: e' una funzione pura) —");
  const senzaNome = colors.filter((c) => c !== "transparent" && nomeColore(c) === "");
  check(senzaNome.length === 0, `ogni pastiglia del catalogo sa dire il proprio nome (mute: ${senzaNome.join(", ") || "nessuna"})`);
  // Positivi: due nomi scelti a mano e due calcolati dalla tinta.
  for (const [css, atteso] of [
    ["#ffffff", "bianco"],
    ["#7c3aed", "viola"],
    ["#f44336", "rosso"],
    ["rgb(0, 0, 0)", "nero"],
  ] as const) {
    check(nomeColore(css) === atteso, `«${css}» si dice «${nomeColore(css)}» (atteso «${atteso}»)`);
  }
  // Negativo: un valore illeggibile deve tacere, non inventare una parola.
  check(nomeColore("non-un-colore") === "", `un valore illeggibile tace invece di inventare: «${nomeColore("non-un-colore")}»`);
};

// ── GLI ATTREZZI DI LETTURA ──────────────────────────────────────────────────
/**
 * Fotografa il riquadro e lo rilegge DENTRO la pagina. Il PNG non tocca il
 * disco: due file dimenticati il 22/8 hanno gia' fatto fallire una pubblicazione.
 */
const leggi = async (pg: Page): Promise<Lettura> => {
  const png = (await pg.locator("#riquadro").screenshot({ type: "png" })).toString("base64");
  return pg.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const tela = document.createElement("canvas");
    tela.width = img.width;
    tela.height = img.height;
    const ctx = tela.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, tela.width, tela.height).data;
    const fondo = [d[0], d[1], d[2]];
    let dipinti = 0;
    for (let i = 0; i < d.length; i += 4) {
      const scarto = Math.max(
        Math.abs(d[i] - fondo[0]),
        Math.abs(d[i + 1] - fondo[1]),
        Math.abs(d[i + 2] - fondo[2]),
      );
      if (scarto >= 1) dipinti += 1;
    }
    const c = (Math.floor(tela.height / 2) * tela.width + Math.floor(tela.width / 2)) * 4;
    return {
      dipinti,
      totale: tela.width * tela.height,
      angolo: `rgb(${fondo[0]}, ${fondo[1]}, ${fondo[2]})`,
      centro: `rgb(${d[c]}, ${d[c + 1]}, ${d[c + 2]})`,
    };
  }, png);
};

/** I pixel grezzi del riquadro, per confrontare due miniature fra loro. */
const pixelGrezzi = async (pg: Page): Promise<number[]> => {
  const png = (await pg.locator("#riquadro").screenshot({ type: "png" })).toString("base64");
  return pg.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const tela = document.createElement("canvas");
    tela.width = img.width;
    tela.height = img.height;
    const ctx = tela.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(0, 0, tela.width, tela.height).data];
  }, png);
};

main().then(() => {
  console.log(`\n${fallite.length ? "✗" : "✓"} i cataloghi che si vedono: ${totale - fallite.length}/${totale}`);
  if (fallite.length) {
    console.error(fallite.map((f) => `- ${f}`).join("\n"));
    process.exit(1);
  }
});
