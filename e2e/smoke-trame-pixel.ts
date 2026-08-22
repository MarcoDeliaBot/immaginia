// ─────────────────────────────────────────────────────────────────────────────
// LE ANTEPRIME «Aa» DIPINGONO DAVVERO DEI PIXEL (22/8).
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER IMPEDIRE ──
// Le quattro trame — righe, puntini, quadretti, grana — hanno dipinto **zero
// pixel su 7.200** per tutto il tempo in cui sono esistite. La regola scriveva
// `color: transparent` copiandola da «gradiente», dove funziona perche' li' le
// due tinte sono scritte a mano; nelle trame invece il disegno e' fatto con
// `currentColor`, che E' il valore calcolato di `color` sullo stesso elemento.
// Cioe': un gradiente trasparente ritagliato dentro lettere trasparenti.
// Nessun errore in console, nessuna prova rossa, `tsc` pulito — solo quattro
// riquadri vuoti che sembravano «effetti che non fanno niente».
//
// La cura c'e' (si svuota `-webkit-text-fill-color`, non `color`), ma la misura
// che l'ha provata era stata fatta **una volta, a mano**: niente impediva al
// difetto di tornare domani in silenzio. `scripts/check-grafica.mjs` salta
// apposta la cartella `catalogs/` — e fa bene, li' dentro i colori sono
// contenuto — e nessun'altra prova guarda quei riquadri. Questa e' quella
// misura, resa permanente.
//
// ⚠️ E ALLA PRIMA CORSA HA GIA' TROVATO ALTRO: «contorno» dipingeva **zero**
// pixel esattamente come le trame, e «splice» mostrava la sola ombra magenta
// perche' il bordo — anche lui in `currentColor` — era annullato dallo stesso
// `color: transparent`. Due riquadri vuoti che nessuno aveva contato, curati
// nello stesso commit di questa prova. E' il motivo per cui il punto 1 qui
// sotto pretende TUTTE le voci e non le quattro di cui si parlava.
//
// ── PERCHE' NON SERVE IL SERVER, E PERCHE' E' UN BENE ──
// Le anteprime sono CSS statico in `catalogs/anteprime-effetti.ts`: si rendono
// in una pagina vuota con `setContent`, senza costruire l'applicazione e senza
// occupare la porta 3000 — che su questa macchina e' contesa fra piu' sessioni,
// e ammazzarsi il server a vicenda produce rossi che non c'entrano col codice.
// La prova dura secondi e non puo' cadere per un server morto.
//
// ── CHE COSA PRETENDE ──
// 1. ogni voce di `ANTEPRIME_EFFETTI` dipinge qualcosa, di giorno E di notte;
// 2. le voci sono esattamente quelle dei quattro elenchi veri degli effetti —
//    nessun effetto senza anteprima, nessuna anteprima senza effetto;
// 3. il motivo dentro le lettere si vede su ogni colore, **nero compreso**.
//
// ── I CONTROLLI, CIOE' LA PARTE CHE IMPEDISCE UN VERDE BUGIARDO ──
// Una sonda che conta pixel puo' sbagliarsi in due modi, e tutti e due danno
// numeri credibili: puo' fotografare il riquadro sbagliato (allora conta zero
// per tutti, ma il difetto non c'entra), o puo' contare come «dipinto» anche
// il fondo (allora nessuno dipinge mai zero e la prova non serve piu'). Quindi:
//   · POSITIVI — «gradiente» e il testo normale devono dipingere quello che
//     hanno misurato il 22/8: 501 e 568 pixel. Sono i due riquadri che non
//     hanno mai avuto il difetto; se cambiano loro e' cambiata la sonda o il
//     carattere, non l'effetto. La banda e' ±15%, non un numero esatto: fra
//     due versioni di Chromium l'antialiasing sposta qualche pixel di bordo,
//     e un controllo che diventa rosso da solo si finisce per disattivarlo;
//   · NEGATIVO — la regola VERA di «righe» con `color: transparent` rimesso al
//     posto di `-webkit-text-fill-color`, cioe' il difetto ricostruito a
//     partire dal sorgente di oggi, deve dipingere **zero**. E' la prova che
//     questa sonda saprebbe vedere il difetto se tornasse;
//   · IL FONDO — il pixel dell'angolo dev'essere esattamente il colore
//     dichiarato, altrimenti si sta fotografando un altro pezzo di pagina;
//   · IL CARATTERE — Inter arriva dal disco del progetto, non dal sistema: su
//     due macchine con caratteri diversi i conteggi sarebbero diversi, e un
//     controllo positivo che si sposta da solo non e' un controllo;
//   · IL QUADRATINO — il motivo disegnato con l'inchiostro uguale al testo
//     deve risultare **piatto**: un solo colore, stacco zero. E' il difetto
//     del nero di stamattina ricostruito, e senza di lui lo stacco 115 del
//     nero curato non proverebbe niente.
//
// ── E LE VOCI SI LEGGONO DAL MODULO VERO ──
// `ANTEPRIME_EFFETTI` e i quattro elenchi degli effetti sono importati, mai
// ricopiati: un elenco scritto a mano il 22/8 aveva gia' dimenticato una voce,
// e una voce dimenticata non e' una prova che manca — e' una prova che nessuno
// sa che manca.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

import { chromium, type Page } from "playwright";

import {
  ANTEPRIME_EFFETTI,
  type AnteprimaEffetto,
} from "../src/features/editor/catalogs/anteprime-effetti";
import {
  TEXT_EFFECTS,
  TEXT_MESHES,
  TEXT_SHAPES,
  TEXT_TEXTURES,
  inchiostroDelMotivo,
  type TextTexture,
} from "../src/features/editor/utils/text-effects";
import { creaMotivo } from "../src/features/editor/utils/text-texture-motivi";
import { launchOptions } from "./e2e-base.mjs";

const fallite: string[] = [];
let totale = 0;
const check = (condizione: boolean, messaggio: string) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// ── IL RIQUADRO ─────────────────────────────────────────────────────────────
// 120x60 = 7.200 pixel, corpo 32: la stessa misura della verifica a mano del
// 22/8, cosi' i numeri di quel giorno e quelli di domani si confrontano. Nel
// pannello vero la tessera e' piu' piccola (18px in un riquadro alto 28) — qui
// e' una lente: stesse regole, piu' pixel da contare, quindi piu' sensibile.
const LARG = 120;
const ALT = 60;
const CORPO = 32;

/** I pixel misurati a mano il 22/8 sui due riquadri sani. */
const ATTESO_TESTO_NORMALE = 568;
const ATTESO_GRADIENTE = 501;
/** ±15%: la banda assorbe l'antialiasing, non un riquadro che si svuota. */
const TOLLERANZA = 0.15;

/**
 * Sotto questo numero un riquadro e' vuoto. Non e' «> 0» per un motivo: un
 * pugno di pixel di bordo puo' comparire anche da un effetto rotto, mentre la
 * voce piu' magra che funziona — «puntini» — ne dipinge 132. Quaranta sta
 * lontano da tutte e due.
 */
const SOGLIA_VUOTO = 40;

/**
 * I due temi. Le trame si disegnano con `currentColor` proprio per reggere
 * tutti e due — una tinta fissa dipingerebbe scuro su scuro di notte — quindi
 * la prova guarda tutti e due, altrimenti coprirebbe meta' del prodotto.
 * I colori sono i token di `globals.css` in RGB, perche' il confronto col
 * pixel dell'angolo dev'essere esatto.
 */
const TEMI = [
  { nome: "giorno", fondo: "rgb(250, 248, 245)", testo: "rgb(26, 21, 51)" },
  { nome: "notte", fondo: "rgb(25, 18, 40)", testo: "rgb(243, 241, 248)" },
] as const;

const FONT = "node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2";

const paginaHtml = (fontBase64: string) => `<!doctype html><html><head><style>
@font-face {
  font-family: 'ProvaInter';
  src: url(data:font/woff2;base64,${fontBase64}) format('woff2');
  font-weight: 600;
  font-style: normal;
}
html, body { margin: 0; padding: 0; }
#riquadro {
  width: ${LARG}px; height: ${ALT}px;
  display: flex; align-items: center; justify-content: center;
  overflow: hidden;
  font-family: 'ProvaInter'; font-weight: 600; font-size: ${CORPO}px; line-height: 1;
}
</style></head><body><div id="riquadro"></div></body></html>`;

type Stile = Record<string, string>;
type Conteggio = { dipinti: number; totale: number; angolo: string };

/** Le due parti di una voce, pronte per il browser. */
const parti = (a: AnteprimaEffetto) => ({
  testo: (a.testo ?? {}) as Stile,
  seconda: (a.seconda ?? null) as Stile | null,
});

// ─────────────────────────────────────────────────────────────────────────────
// IL QUADRATINO DEL MOTIVO — e perche' si registra invece di importarlo.
//
// `creaMotivo` vuole un `document`, quindi va eseguito in un browser; ma il
// modulo non si puo' iniettare in una pagina cosi' com'e' (compilato da `tsx`
// nomina il suo import per nome interno, e in pagina quel nome non esiste).
// Ricopiarne il disegno qui dentro sarebbe la cosa peggiore: proverebbe la mia
// copia, non il prodotto.
//
// Allora si esegue la funzione VERA in Node dando a `document.createElement`
// un canvas finto che **registra** ogni proprieta' scritta e ogni metodo
// chiamato, nell'ordine; poi le stesse chiamate si rieseguono su un canvas
// vero, in Chromium. Quello che finisce sui pixel e' cio' che il prodotto ha
// chiesto di disegnare.
//
// ⚠️ Se un giorno `creaMotivo` LEGGESSE una proprieta' del contesto invece di
// scriverla, la registrazione non la saprebbe restituire. Il guasto pero'
// uscirebbe rosso e non verde: il quadratino resterebbe piatto e i controlli
// qui sotto — che pretendono uno stacco visibile su ogni colore — cadrebbero.
// Verificato rimettendo il difetto: senza la cura del nero questa prova esce
// rossa con «stacco 0» su tutte e quattro le trame.
// ─────────────────────────────────────────────────────────────────────────────
type Mossa = { tipo: "assegna" | "chiama"; nome: string; args: unknown[] };

const registraMotivo = (
  tipo: TextTexture,
  base: string,
  inchiostro: string,
  scala: number,
) => {
  const mosse: Mossa[] = [];
  const contesto = new Proxy(
    {},
    {
      get:
        (_b, nome) =>
        (...args: unknown[]) => {
          mosse.push({ tipo: "chiama", nome: String(nome), args });
        },
      set: (_b, nome, valore) => {
        mosse.push({ tipo: "assegna", nome: String(nome), args: [valore] });
        return true;
      },
    },
  );
  const tela = { width: 0, height: 0, getContext: () => contesto };
  const globale = globalThis as { document?: unknown };
  const prima = globale.document;
  globale.document = { createElement: () => tela };
  try {
    creaMotivo(tipo, base, inchiostro, scala);
  } finally {
    if (prima === undefined) delete globale.document;
    else globale.document = prima;
  }
  return { lato: tela.width, mosse };
};

/**
 * Riesegue le mosse su un canvas vero e misura il quadratino: quanti colori
 * distinti contiene, e quanto il piu' lontano si stacca dal colore del testo.
 *
 * ⚠️ IL NUMERO CHE DECIDE E' LO STACCO, non il conteggio dei colori. I colori
 * distinti dipendono dalla FORMA del motivo — «righe» e «puntini» hanno bordi
 * obliqui e tondi, quindi l'antialiasing ne produce dieci o quindici; i
 * «quadretti» sono rettangoli dritti e ne producono cinque, sempre, anche
 * quando funzionano benissimo. Una soglia sul conteggio boccerebbe i quadretti
 * sani e prometterebbe qualcosa che non sa mantenere. Lo stacco invece dice
 * proprio la cosa che serve: dentro il quadratino c'e' un colore che si
 * DISTINGUE dal testo.
 */
const misuraMotivo = (
  pg: Page,
  tipo: TextTexture,
  base: string,
  inchiostro: string,
  scala = 1,
) =>
  pg.evaluate(
    ({ lato, mosse, rgbBase }) => {
      const tela = document.createElement("canvas");
      tela.width = lato;
      tela.height = lato;
      const ctx = tela.getContext("2d") as unknown as Record<string, unknown>;
      for (const m of mosse) {
        if (m.tipo === "assegna") ctx[m.nome] = m.args[0];
        else (ctx[m.nome] as (...a: unknown[]) => void)(...m.args);
      }
      const d = (ctx as unknown as CanvasRenderingContext2D).getImageData(
        0,
        0,
        lato,
        lato,
      ).data;
      const visti = new Set<string>();
      let stacco = 0;
      for (let i = 0; i < d.length; i += 4) {
        visti.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
        stacco = Math.max(
          stacco,
          Math.abs(d[i] - rgbBase[0]),
          Math.abs(d[i + 1] - rgbBase[1]),
          Math.abs(d[i + 2] - rgbBase[2]),
        );
      }
      return { colori: visti.size, stacco, lato };
    },
    {
      ...registraMotivo(tipo, base, inchiostro, scala),
      rgbBase: [
        parseInt(base.slice(1, 3), 16),
        parseInt(base.slice(3, 5), 16),
        parseInt(base.slice(5, 7), 16),
      ],
    },
  );

const main = async () => {
  const fontBase64 = readFileSync(FONT).toString("base64");
  check(fontBase64.length > 1000, `il carattere della prova viene dal progetto (${FONT})`);

  const browser = await chromium.launch(launchOptions);
  const errori: string[] = [];
  try {
    const pg: Page = await browser.newPage({
      viewport: { width: 300, height: 200 },
      deviceScaleFactor: 1,
    });
    pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
    await pg.setContent(paginaHtml(fontBase64));
    await pg.evaluate(() => document.fonts.ready);

    /**
     * Dipinge una voce e conta i pixel diversi dal fondo.
     *
     * ⚠️ La fotografia si rilegge DENTRO la pagina: il PNG torna a essere
     * un'immagine su una tela e si guardano i pixel veri. Salvarlo su disco
     * per guardarlo dopo lascerebbe file nel repository — e due PNG dimenticati
     * il 22/8 hanno gia' fatto fallire una pubblicazione.
     */
    const dipingi = async (
      stile: { testo: Stile; seconda: Stile | null },
      tema: (typeof TEMI)[number],
    ): Promise<Conteggio> => {
      await pg.evaluate(
        ({ testo, seconda, fondo, colore }) => {
          const riquadro = document.getElementById("riquadro") as HTMLElement;
          riquadro.style.background = fondo;
          riquadro.style.color = colore;
          riquadro.textContent = "";
          // Le stesse due forme del componente vero (`TesseraEffetto`): «Aa»
          // insieme, oppure «A» piu' una seconda lettera con un suo stile.
          const fuori = document.createElement("span");
          fuori.style.display = "inline-block";
          if (seconda) {
            const dentro = document.createElement("span");
            dentro.style.display = "inline-block";
            dentro.textContent = "a";
            Object.assign(dentro.style, seconda);
            fuori.append("A", dentro);
          } else {
            fuori.textContent = "Aa";
          }
          Object.assign(fuori.style, testo);
          riquadro.append(fuori);
        },
        { ...stile, fondo: tema.fondo, colore: tema.testo },
      );
      const png = (await pg.locator("#riquadro").screenshot({ type: "png" })).toString(
        "base64",
      );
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
        // Il fondo e' il pixel dell'angolo: dichiararlo a mano vorrebbe dire
        // fidarsi di quello che credo di aver disegnato.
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
        return {
          dipinti,
          totale: tela.width * tela.height,
          angolo: `rgb(${fondo[0]}, ${fondo[1]}, ${fondo[2]})`,
        };
      }, png);
    };

    // ── 1 · L'ELENCO E' QUELLO VERO ──────────────────────────────────────────
    console.log("\n— l'elenco —");
    const voci = Object.keys(ANTEPRIME_EFFETTI);
    const effettiVeri = [
      ...TEXT_EFFECTS,
      ...TEXT_SHAPES,
      ...TEXT_TEXTURES,
      ...TEXT_MESHES,
    ].map((e) => e.value as string);
    const senzaAnteprima = effettiVeri.filter((v) => !voci.includes(v));
    const senzaEffetto = voci.filter((v) => !effettiVeri.includes(v));
    check(
      senzaAnteprima.length === 0,
      `ogni effetto ha la sua anteprima (fuori: ${senzaAnteprima.join(", ") || "nessuno"})`,
    );
    check(
      senzaEffetto.length === 0,
      `nessuna anteprima di un effetto che non esiste (${senzaEffetto.join(", ") || "nessuna"})`,
    );
    check(voci.length === effettiVeri.length, `${voci.length} anteprime per ${effettiVeri.length} effetti`);

    // ── 2 · OGNI VOCE DIPINGE, DI GIORNO E DI NOTTE ──────────────────────────
    const misure = new Map<string, number>();
    for (const tema of TEMI) {
      console.log(`\n— le ${voci.length} anteprime, tema ${tema.nome} —`);
      const vuote: string[] = [];
      for (const voce of voci) {
        const c = await dipingi(parti(ANTEPRIME_EFFETTI[voce]), tema);
        misure.set(`${tema.nome}/${voce}`, c.dipinti);
        console.log(`     ${voce}: ${c.dipinti} pixel su ${c.totale}`);
        if (c.dipinti < SOGLIA_VUOTO) vuote.push(`${voce} (${c.dipinti})`);
        if (c.angolo !== tema.fondo) vuote.push(`${voce}: fondo ${c.angolo} invece di ${tema.fondo}`);
        if (c.totale !== LARG * ALT) vuote.push(`${voce}: ${c.totale} pixel invece di ${LARG * ALT}`);
      }
      check(
        vuote.length === 0,
        `tema ${tema.nome}: nessun riquadro vuoto su ${voci.length} (${vuote.join(", ") || "nessuno"})`,
      );
    }

    // Le quattro trame, chiamate per nome: sono quelle che erano a zero, e un
    // conteggio appena sopra la soglia non sarebbe una trama, sarebbe un'ombra.
    const trame = TEXT_TEXTURES.map((t) => t.value);
    for (const tema of TEMI) {
      const magre = trame.filter((t) => (misure.get(`${tema.nome}/${t}`) ?? 0) < 100);
      check(
        magre.length === 0,
        `tema ${tema.nome}: le quattro trame si vedono davvero (magre: ${magre.join(", ") || "nessuna"})`,
      );
    }

    // ── 3 · I CONTROLLI POSITIVI ─────────────────────────────────────────────
    console.log("\n— i controlli —");
    const dentroBanda = (v: number, atteso: number) =>
      Math.abs(v - atteso) <= atteso * TOLLERANZA;
    for (const [voce, atteso] of [
      ["none", ATTESO_TESTO_NORMALE],
      ["gradiente", ATTESO_GRADIENTE],
    ] as const) {
      const v = misure.get(`giorno/${voce}`) ?? -1;
      check(
        dentroBanda(v, atteso),
        `controllo «${voce}»: ${v} pixel, atteso ${atteso} ±${Math.round(atteso * TOLLERANZA)}`,
      );
    }

    // ── 4 · IL CONTROLLO NEGATIVO ────────────────────────────────────────────
    // Il difetto di stamattina ricostruito dalla regola VERA di «righe»: si
    // toglie `-webkit-text-fill-color` e si rimette `color: transparent`.
    const rotta = { ...parti(ANTEPRIME_EFFETTI.righe).testo };
    delete rotta.WebkitTextFillColor;
    rotta.color = "transparent";
    check(
      Object.keys(rotta).length === Object.keys(parti(ANTEPRIME_EFFETTI.righe).testo).length,
      "il difetto si ricostruisce dalla regola vera di «righe», non da una copia",
    );
    const conIlDifetto = await dipingi({ testo: rotta, seconda: null }, TEMI[0]);
    check(
      conIlDifetto.dipinti === 0,
      `col difetto di stamattina «righe» torna a zero: ${conIlDifetto.dipinti} pixel (se non e' zero, questa sonda non vedrebbe il difetto)`,
    );

    // ── 5 · IL MOTIVO DENTRO LE LETTERE, NERO COMPRESO ───────────────────────
    // Sulla tela vera il motivo non e' CSS: e' un quadratino disegnato da
    // `creaMotivo` con l'inchiostro che decide `inchiostroDelMotivo`. Fino a
    // stamattina quella funzione si chiamava `scurisci` e scuriva sempre — e
    // `0 x 0,45 = 0`, quindi sul testo NERO disegnava nero su nero: un solo
    // colore nel quadratino, cioe' una trama accesa che non si distingue da una
    // spenta. Il nero e' il colore di testo piu' comune che esista.
    //
    // ⚠️ La soglia e' RICOPIATA QUI di proposito, come nella prova pura in
    // `tests/forme-testo.test.ts`: importare `STACCO_MINIMO` vorrebbe dire che
    // abbassandolo nel sorgente per far passare un caso scomodo scenderebbe
    // anche il metro, e resterebbe verde. Questo 16 e' il patto.
    //
    // Le due scale sono i due estremi veri di `scalaMotivo`: 1 per il testo
    // piccolo, 2,8 per un titolo a corpo 96. Il quadratino cambia misura, e con
    // essa il numero di colori — quello che non deve cambiare mai e' lo stacco.
    console.log("\n— il quadratino del motivo —");
    const STACCO_PRETESO = 16;
    for (const base of ["#000000", "#1A1533", "#7C3AED", "#FFB13D", "#FFFFFF"]) {
      const inchiostro = inchiostroDelMotivo(base);
      const piatte: string[] = [];
      for (const t of trame) {
        for (const scala of [1, 2.8]) {
          const m = await misuraMotivo(pg, t, base, inchiostro, scala);
          console.log(
            `     ${base} · ${t} · scala ${scala}: ${m.colori} colori nel quadratino da ${m.lato}px, stacco ${m.stacco}`,
          );
          if (m.stacco < STACCO_PRETESO) piatte.push(`${t}@${scala} (stacco ${m.stacco})`);
          if (m.colori < 2) piatte.push(`${t}@${scala} (${m.colori} colore)`);
        }
      }
      check(
        piatte.length === 0,
        `il motivo si stacca dal testo ${base} → inchiostro ${inchiostro} (piatte: ${piatte.join(", ") || "nessuna"})`,
      );
    }
    // Il controllo negativo del contatore: inchiostro uguale al testo — cioe'
    // il difetto del nero — deve dare UN colore solo e stacco zero.
    const piatto = await misuraMotivo(pg, "righe", "#000000", "#000000");
    check(
      piatto.colori === 1 && piatto.stacco === 0,
      `col difetto del nero il quadratino e' piatto: ${piatto.colori} colore, stacco ${piatto.stacco} (se non fosse 1 e 0, questa misura non saprebbe vederlo)`,
    );

    check(errori.length === 0, `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`);
  } finally {
    await browser.close();
  }
};

main().then(() => {
  console.log(`\n${fallite.length ? "✗" : "✓"} anteprime degli effetti: ${totale - fallite.length}/${totale}`);
  if (fallite.length) {
    console.error(fallite.map((f) => `- ${f}`).join("\n"));
    process.exit(1);
  }
});
