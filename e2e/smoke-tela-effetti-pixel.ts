// ─────────────────────────────────────────────────────────────────────────────
// LA TELA VERA DIPINGE DAVVERO DEI PIXEL (22/8).
//
// ── PERCHE' ESISTE, ACCANTO A `smoke-trame-pixel.ts` E NON AL SUO POSTO ──
// La prova sorella conta i pixel dei RIQUADRI D'ANTEPRIMA del pannello: le
// tessere «Aa» che si vedono scegliendo un effetto. Sono CSS, e stamattina
// quattro di loro dipingevano **zero pixel su 7.200** senza che nessuno se ne
// accorgesse.
//
// Ma un'anteprima sbagliata e' un fastidio: la si guarda, si sceglie
// dell'altro. Quello che finisce nel file del cliente e' un'ALTRA cosa — la
// lettera disegnata da **Fabric** sul foglio, con l'effetto e la trama
// addosso. Li' non misurava nessuno, ed e' il posto dove un difetto costa di
// piu': si esporta, si stampa, si consegna.
//
// Questa e' la stessa lente, puntata sulla tela.
//
// ── LE TRE IDEE COPIATE DALLA SORELLA, CHE SONO QUELLE CHE LA RENDONO ONESTA ─
// 1. **i controlli positivi** — due numeri noti che devono tornare, se no e'
//    rotta la sonda e lo dice, invece di dare per buono cio' che misura;
// 2. **i controlli negativi** — il difetto RICOSTRUITO dalla regola vera, che
//    deve dare zero: e' la prova che questa lente saprebbe vederlo tornare;
// 3. **gli elenchi letti dal modulo vero** — `TEXT_EFFECTS`, `TEXT_SHAPES`,
//    `TEXT_TEXTURES`, `TEXT_MESHES` sono importati, mai ricopiati. Un elenco
//    scritto a mano il 22/8 aveva gia' dimenticato una voce, e una voce
//    dimenticata non e' una prova che manca: e' una prova che nessuno sa che
//    manca.
//
// ── NIENTE SERVER, NIENTE PORTE ──
// Non si costruisce l'applicazione e non si occupa nessuna porta: il modulo
// vero (`text-effects.ts` piu' `text-texture-motivi.ts`) e Fabric vengono
// impacchettati in memoria da esbuild e iniettati in una pagina vuota con
// `setContent`. Su questa macchina lavorano piu' agenti insieme e le porte
// sono contese: una prova che monta un server produce rossi che non c'entrano
// col codice.
//
// ⚠️ esbuild non e' una dipendenza in piu': e' il traduttore che **tsx** usa
// per eseguire questo stesso file. Se mancasse lui, questa prova non partirebbe
// affatto. Il controllo in cima lo dice a voce alta invece di lasciar leggere
// un errore di risoluzione dei moduli.
//
// ── E PERCHE' SI IMPACCHETTA IL MODULO INVECE DI RIFARE IL DISEGNO QUI ──
// Perche' meta' degli effetti non sta in `applyTextEffect`: sta nella patch di
// `fabric.Textbox.prototype._render` che il modulo installa da solo al
// caricamento (eco, glitch, blocco, rilievo, e la deformazione delle mesh).
// Caricare il modulo VERO nella pagina e' l'unico modo di misurare quel
// disegno; ricostruirlo qui proverebbe la mia copia, non il prodotto.
//
// ── CHE COSA PRETENDE ──
// 1. ognuna delle 23 voci vere — 12 effetti, 5 forme, 4 trame, 2 mesh —
//    dipinge qualcosa sulla tela, di giorno E di notte;
// 2. l'insieme e' esattamente quello che il pannello mostra in anteprima:
//    nessun effetto senza tessera, nessuna tessera senza effetto sulla tela;
// 3. la trama dentro le lettere si **stacca** dal colore del testo su ogni
//    tinta provata, **nero compreso**.
//
// ⚠️ Il numero che decide sulla trama e' lo STACCO, non il conteggio dei
// pixel, e la ragione si vede nei numeri: di giorno le quattro trame dipingono
// **1.236 pixel tutte e quattro, identici**. Ed e' giusto — il conteggio
// misura l'area della lettera, e la lettera e' la stessa; quello che cambia e'
// il colore DENTRO. Una trama nera su testo nero riempie esattamente gli
// stessi 1.236 pixel di una trama che funziona. Il conteggio da' verde, e
// l'utente vede una lettera piatta.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

import { build } from "esbuild";
import { chromium, type Page } from "playwright";

import { ANTEPRIME_EFFETTI } from "../src/features/editor/catalogs/anteprime-effetti";
import {
  TEXT_EFFECTS,
  TEXT_MESHES,
  TEXT_SHAPES,
  TEXT_TEXTURES,
  inchiostroDelMotivo,
} from "../src/features/editor/utils/text-effects";
import { launchOptions } from "./e2e-base.mjs";

const fallite: string[] = [];
let totale = 0;
const check = (condizione: boolean, messaggio: string) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// ── IL FOGLIO ───────────────────────────────────────────────────────────────
// 320x200 = 64.000 pixel, corpo 48. Piu' largo del riquadro d'anteprima
// perche' qui gli effetti escono dalla lettera: l'alone del neon, le copie
// dell'eco, l'estrusione del 3D e soprattutto le forme su tracciato — un
// cerchio a intensita' 60 esce dal riquadro del testo. Un foglio stretto
// taglierebbe proprio la parte che si vuole misurare.
const LARG = 320;
const ALT = 200;
const CORPO = 48;
/** L'intensita' con cui si prova ogni forma: 0 la toglierebbe. */
const INTENSITA = 60;

/** I pixel misurati il 22/8 sui due riquadri di controllo. */
const ATTESO_NONE = 1137;
const ATTESO_SFONDO = 11200;
/** ±15%: la banda assorbe l'antialiasing, non un foglio che si svuota. */
const TOLLERANZA = 0.15;

/**
 * Sotto questo numero la tela e' vuota. La voce piu' magra che funziona e'
 * «cerchio» con 998 pixel: 200 sta lontano da lei e lontanissimo da zero.
 */
const SOGLIA_VUOTO = 200;

/**
 * Lo stacco preteso fra il motivo e il colore del testo, su 255.
 *
 * ⚠️ RICOPIATO di proposito, come nella prova sorella e in
 * `tests/forme-testo.test.ts`: importare `STACCO_MINIMO` vorrebbe dire che
 * abbassandolo nel sorgente per far passare un caso scomodo scenderebbe anche
 * il metro, e la prova resterebbe verde. Questo 16 e' il patto.
 */
const STACCO_PRETESO = 16;

/**
 * Quanti pixel a opacita' piena servono perche' la misura dello stacco valga
 * qualcosa. Senza questo controllo un conteggio rotto ne darebbe **zero**, e
 * lo stacco di zero pixel e' zero: cioe' «lettera piatta» — un rosso finto
 * sulle trame — e «un colore solo dentro» — un VERDE finto sul testo normale.
 * Lo stesso guasto mente in due direzioni opposte, quindi va contato.
 * Misurati: 658 sul testo normale a corpo 48, 544 con una trama addosso.
 * Cento sta lontano da tutti e due i modi di sbagliare.
 */
const SOGLIA_INTERNI = 100;

/**
 * I due temi, come nella prova sorella: le trame si disegnano col colore del
 * testo proprio per reggerli tutti e due, quindi guardarne uno solo coprirebbe
 * meta' del prodotto. I colori sono i token di `globals.css`; il fondo in RGB
 * perche' il confronto col pixel dell'angolo dev'essere esatto.
 */
const TEMI = [
  { nome: "giorno", fondo: "rgb(250, 248, 245)", testo: "#1A1533" },
  { nome: "notte", fondo: "rgb(25, 18, 40)", testo: "#F3F1F8" },
] as const;

/**
 * Le tinte su cui si prova lo stacco della trama. `#000000` e' la ragione per
 * cui questo elenco esiste: fino a stamattina l'inchiostro si otteneva
 * scurendo, e `0 x 0,55 = 0` — sul nero, il colore di testo piu' comune che
 * esista, la trama disegnava nero su nero.
 *
 * ⚠️ Si provano tutte sul fondo di GIORNO, e non e' pigrizia: la misura dello
 * stacco vive dentro la lettera, e per trovare «dentro» serve che il fondo sia
 * diverso sia dal testo sia dal suo inchiostro. Il fondo chiaro (250, 248,
 * 245) sta lontano da tutte e cinque le tinte e da tutti e cinque gli
 * inchiostri — il piu' vicino e' l'inchiostro del bianco, #8C8C8C, a 110 di
 * distanza. Se un giorno si aggiungesse qui un beige chiarissimo, questa
 * riga e' il posto da rileggere.
 */
const TINTE = ["#000000", "#1A1533", "#7C3AED", "#FFB13D", "#FFFFFF"] as const;

const FONT = "node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2";

/**
 * Il modulo VERO, impacchettato per il browser. `platform: "browser"` fa
 * scegliere a esbuild la build di Fabric giusta (quella del disco e' gia'
 * `5.3.0-browser`), e `tsconfig` gli fa risolvere gli alias `@/…` esattamente
 * come li risolve Next.
 */
const impacchetta = async () => {
  const esito = await build({
    stdin: {
      contents: `
        import { fabric } from "fabric";
        export * from "@/features/editor/utils/text-effects";
        export { creaMotivo } from "@/features/editor/utils/text-texture-motivi";
        export { fabric };
      `,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    format: "iife",
    globalName: "TELA",
    platform: "browser",
    target: "es2020",
    tsconfig: "tsconfig.json",
    write: false,
    logLevel: "warning",
  });
  return esito.outputFiles[0].text;
};

const paginaHtml = (fontBase64: string) => `<!doctype html><html><head><style>
@font-face {
  font-family: 'ProvaInter';
  src: url(data:font/woff2;base64,${fontBase64}) format('woff2');
  font-weight: 600;
  font-style: normal;
}
html, body { margin: 0; padding: 0; }
</style></head><body><canvas id="tela" width="${LARG}" height="${ALT}"></canvas></body></html>`;

/** Che cosa si mette addosso alla scritta. Una voce sola per volta. */
type Voce = {
  effetto?: string;
  forma?: string;
  trama?: string;
  mesh?: string;
  /** Il colore del testo, quando non e' quello del tema. */
  tinta?: string;
  /**
   * Il difetto del nero ricostruito: l'inchiostro del motivo forzato uguale al
   * colore del testo. Vedi il controllo negativo in fondo.
   */
  motivoPiatto?: boolean;
  /** Il difetto di stamattina ricostruito: il tratto in un colore invisibile. */
  trattoInvisibile?: boolean;
};

type Misura = {
  dipinti: number;
  totale: number;
  angolo: string;
  interni: number;
  stacco: number;
  /** Il tratto che la regola vera aveva messo, prima che lo rendessi invisibile. */
  trattoVero: string | null;
  riempimento: string | null;
  errore: string | null;
};

const main = async () => {
  const fontBase64 = readFileSync(FONT).toString("base64");
  check(
    fontBase64.length > 1000,
    `il carattere della prova viene dal progetto (${FONT})`,
  );

  const codice = await impacchetta();
  check(
    codice.includes("_render") && codice.length > 500_000,
    `il modulo vero e Fabric sono nel pacchetto (${codice.length} byte)`,
  );

  const browser = await chromium.launch(launchOptions);
  const errori: string[] = [];
  try {
    const pg: Page = await browser.newPage({
      viewport: { width: 400, height: 300 },
      deviceScaleFactor: 1,
    });
    pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
    await pg.setContent(paginaHtml(fontBase64));
    await pg.addScriptTag({ content: codice });
    // Il carattere si carica PRIMA di misurare: Fabric misura la scritta con
    // `ctx.measureText`, e su un carattere non ancora arrivato misurerebbe il
    // ripiego di sistema. I conteggi cambierebbero da una macchina all'altra.
    await pg.evaluate(async () => {
      await document.fonts.load("600 48px ProvaInter");
      await document.fonts.ready;
    });

    /**
     * Dipinge una voce sulla tela vera e la misura.
     *
     * ⚠️ Dentro il callback di `evaluate` non si dichiarano funzioni di
     * servizio, e non e' stile: `tsx` compila questo file con `keepNames`, che
     * avvolge ogni funzione interna in un aiutante `__name`. Playwright pero'
     * manda alla pagina solo il TESTO del callback, e quell'aiutante li' non
     * esiste — il sintomo e' «__name is not defined», che sembra un guasto del
     * prodotto e invece e' questo. I cicli qui sotto sono scritti aperti per
     * quel motivo.
     *
     * Il foglio si rilegge DAL CANVAS, non da una fotografia: qui i pixel sono
     * gia' quelli veri, senza passare da un PNG. (La prova sorella deve
     * fotografare perche' li' il disegno e' CSS.) Niente file su disco: due PNG
     * dimenticati il 22/8 hanno gia' fatto fallire una pubblicazione.
     */
    const dipingi = (voce: Voce, tema: (typeof TEMI)[number]): Promise<Misura> =>
      pg.evaluate(
        async ({ v, fondo, colore, corpo, intensita }) => {
          type Modulo = {
            fabric: typeof import("fabric").fabric;
            applyTextEffect: (o: unknown, e: string) => void;
            applyTextShape: (o: unknown, f: string, q: number) => void;
            applyTextMesh: (o: unknown, m: string) => void;
            applyTextTexture: (o: unknown, t: string) => Promise<void>;
            creaMotivo: (
              t: string,
              base: string,
              inchiostro: string,
              scala: number,
            ) => HTMLCanvasElement | null;
            scalaMotivo: (corpo: number) => number;
          };
          const T = (window as unknown as { TELA: Modulo }).TELA;
          const el = document.getElementById("tela") as HTMLCanvasElement;
          const c = new T.fabric.StaticCanvas(el, {
            width: el.width,
            height: el.height,
            // 1 pixel del foglio = 1 pixel misurato: con la scalatura retina
            // i conteggi dipenderebbero dallo schermo di chi lancia la prova.
            enableRetinaScaling: false,
            backgroundColor: fondo,
          });
          const t = new T.fabric.Textbox("Aa", {
            left: el.width / 2,
            top: el.height / 2,
            originX: "center",
            originY: "center",
            width: 200,
            fontSize: corpo,
            fontFamily: "ProvaInter",
            fontWeight: 600,
            textAlign: "center",
            fill: colore,
          });
          c.add(t);

          let errore: string | null = null;
          let trattoVero: string | null = null;
          try {
            if (v.effetto) {
              T.applyTextEffect(t, v.effetto);
              if (v.trattoInvisibile) {
                // ⚠️ IL DIFETTO SI RICOSTRUISCE DALLA REGOLA VERA, non da una
                // copia: si applica «contorno» col codice del prodotto, si
                // LEGGE il tratto che ha messo lui (che dev'essere il colore
                // del testo), e si sostituisce con l'inchiostro invisibile —
                // esattamente il difetto curato stamattina, dove il disegno
                // veniva chiesto con un colore che non dipinge.
                trattoVero = String(t.stroke ?? "");
                t.set({ stroke: "transparent" });
              }
            }
            if (v.mesh) T.applyTextMesh(t, v.mesh);
            if (v.forma) T.applyTextShape(t, v.forma, intensita);
            if (v.trama) {
              await T.applyTextTexture(t, v.trama);
              if (v.motivoPiatto) {
                const piatto = T.creaMotivo(v.trama, colore, colore, T.scalaMotivo(corpo));
                (t.fill as unknown as { source: unknown }).source = piatto;
              }
            }
          } catch (e) {
            errore = String(e).slice(0, 200);
          }
          const base = [
            parseInt(colore.slice(1, 3), 16),
            parseInt(colore.slice(3, 5), 16),
            parseInt(colore.slice(5, 7), 16),
          ];
          c.renderAll();

          const ctx = el.getContext("2d")!;
          const w = el.width;
          const h = el.height;
          const d = ctx.getImageData(0, 0, w, h).data;
          const fondoRgb = [d[0], d[1], d[2]];
          let dipinti = 0;
          for (let i = 0; i < d.length; i += 4) {
            const scarto = Math.max(
              Math.abs(d[i] - fondoRgb[0]),
              Math.abs(d[i + 1] - fondoRgb[1]),
              Math.abs(d[i + 2] - fondoRgb[2]),
            );
            if (scarto >= 1) dipinti += 1;
          }

          // ── LA SECONDA PASSATA, SENZA FONDO: DOVE VIVE LO STACCO ─────────
          // Il colore di un pixel di BORDO e' una mescola fra l'inchiostro e
          // il fondo, quindi dista dal colore del testo quasi quanto ne dista
          // il fondo: su un testo normale, senza nessuna trama addosso,
          // darebbe uno stacco di 198 — cioe' la misura direbbe «il motivo si
          // vede» proprio dove non c'e' nessun motivo. Un verde per il motivo
          // sbagliato, che e' peggio di un rosso.
          //
          // Erodere di un pixel NON basta, ed e' stato misurato: la sfumatura
          // dell'antialiasing e' larga piu' di un pixel, e la frangia piu'
          // esterna sopravvive all'erosione con tutti i vicini «dipinti».
          //
          // Il criterio esatto invece non ha soglie: si ridisegna la stessa
          // scritta su una tela SENZA fondo e si guardano solo i pixel a
          // **opacita' piena**. Un pixel con alfa 255 e' coperto per intero dal
          // glifo, quindi il suo colore viene solo dal riempimento — il colore
          // del testo, o l'inchiostro del motivo. Il fondo li' non entra per
          // definizione, non per approssimazione.
          c.setBackgroundColor("", () => undefined);
          c.renderAll();
          const nudo = ctx.getImageData(0, 0, w, h).data;
          let interni = 0;
          let stacco = 0;
          for (let i = 0; i < nudo.length; i += 4) {
            if (nudo[i + 3] !== 255) continue;
            interni += 1;
            stacco = Math.max(
              stacco,
              Math.abs(nudo[i] - base[0]),
              Math.abs(nudo[i + 1] - base[1]),
              Math.abs(nudo[i + 2] - base[2]),
            );
          }

          const riempimento = typeof t.fill === "string" ? t.fill : null;
          return {
            dipinti,
            totale: w * h,
            angolo: `rgb(${fondoRgb[0]}, ${fondoRgb[1]}, ${fondoRgb[2]})`,
            interni,
            stacco,
            trattoVero,
            riempimento,
            errore,
          };
        },
        {
          v: voce,
          fondo: tema.fondo,
          colore: voce.tinta ?? tema.testo,
          corpo: CORPO,
          intensita: INTENSITA,
        },
      );

    // ── 1 · L'ELENCO E' QUELLO VERO, ED E' LO STESSO DEL PANNELLO ───────────
    console.log("\n— l'elenco —");
    const voci: { nome: string; voce: Voce }[] = [
      ...TEXT_EFFECTS.map((e) => ({ nome: e.value as string, voce: { effetto: e.value } })),
      ...TEXT_SHAPES.map((s) => ({ nome: s.value as string, voce: { forma: s.value } })),
      ...TEXT_TEXTURES.map((t) => ({ nome: t.value as string, voce: { trama: t.value } })),
      ...TEXT_MESHES.map((m) => ({ nome: m.value as string, voce: { mesh: m.value } })),
    ];
    // Le due prove guardano la stessa cosa da due lati: la tessera che si
    // sceglie e la lettera che ne esce. Se un giorno divergessero, una delle
    // due superfici avrebbe una voce che l'altra non conosce — ed e' il modo
    // in cui un effetto nuovo arriva sul foglio senza anteprima, o resta
    // un'anteprima che non fa niente.
    const tessere = Object.keys(ANTEPRIME_EFFETTI);
    const senzaTessera = voci.map((v) => v.nome).filter((n) => !tessere.includes(n));
    const senzaTela = tessere.filter((n) => !voci.some((v) => v.nome === n));
    check(
      senzaTessera.length === 0,
      `ogni voce della tela ha la sua anteprima (fuori: ${senzaTessera.join(", ") || "nessuna"})`,
    );
    check(
      senzaTela.length === 0,
      `ogni anteprima ha la sua voce sulla tela (fuori: ${senzaTela.join(", ") || "nessuna"})`,
    );
    check(
      voci.length === tessere.length,
      `${voci.length} voci sulla tela per ${tessere.length} anteprime`,
    );

    // ── 2 · OGNI VOCE DIPINGE, DI GIORNO E DI NOTTE ─────────────────────────
    const misure = new Map<string, Misura>();
    for (const tema of TEMI) {
      console.log(`\n— le ${voci.length} voci sulla tela, tema ${tema.nome} —`);
      const guasti: string[] = [];
      for (const { nome, voce } of voci) {
        const m = await dipingi(voce, tema);
        misure.set(`${tema.nome}/${nome}`, m);
        console.log(`     ${nome}: ${m.dipinti} pixel su ${m.totale}`);
        if (m.errore) guasti.push(`${nome}: ${m.errore}`);
        if (m.dipinti < SOGLIA_VUOTO) guasti.push(`${nome} (${m.dipinti} pixel)`);
        if (m.angolo !== tema.fondo)
          guasti.push(`${nome}: fondo ${m.angolo} invece di ${tema.fondo}`);
        if (m.totale !== LARG * ALT)
          guasti.push(`${nome}: ${m.totale} pixel invece di ${LARG * ALT}`);
      }
      check(
        guasti.length === 0,
        `tema ${tema.nome}: nessuna voce vuota su ${voci.length} (${guasti.join(", ") || "nessuna"})`,
      );
    }

    // ── 3 · I CONTROLLI POSITIVI ────────────────────────────────────────────
    // Due numeri noti che sbagliano in due modi DIVERSI, ed e' il punto: «none»
    // e' la lettera rasterizzata (si muove se cambia il carattere, il corpo o
    // la scalatura del foglio), «sfondo» e' un rettangolo pieno grande quanto
    // il riquadro del testo (si muove se cambia la geometria). Se si spostano
    // tutti e due e' cambiata la sonda; se si sposta uno solo, si sa gia' dove
    // guardare.
    console.log("\n— i controlli positivi —");
    const dentroBanda = (v: number, atteso: number) =>
      Math.abs(v - atteso) <= atteso * TOLLERANZA;
    for (const [nome, atteso] of [
      ["none", ATTESO_NONE],
      ["sfondo", ATTESO_SFONDO],
    ] as const) {
      const v = misure.get(`giorno/${nome}`)?.dipinti ?? -1;
      check(
        dentroBanda(v, atteso),
        `controllo «${nome}»: ${v} pixel, atteso ${atteso} ±${Math.round(atteso * TOLLERANZA)}`,
      );
    }

    // Il terzo controllo positivo riguarda il MODO in cui si misura lo stacco,
    // non il conteggio dei pixel: il testo normale, dentro, e' di un colore
    // solo. Se la seconda passata pescasse anche i bordi qui uscirebbe uno
    // stacco di 198 (misurato, era il primo tentativo); se non pescasse
    // niente uscirebbero zero pixel e lo stacco sarebbe vuoto. Servono tutte e
    // due le meta', ed e' per questo che sono due controlli e non uno.
    const normale = misure.get("giorno/none")!;
    check(
      normale.interni >= SOGLIA_INTERNI,
      `il testo normale ha un dentro da misurare: ${normale.interni} pixel interni (soglia ${SOGLIA_INTERNI})`,
    );
    check(
      normale.stacco === 0,
      `il testo normale e' di un colore solo dentro: stacco ${normale.stacco} (se non fosse 0, la seconda passata pescherebbe i bordi e ogni trama sembrerebbe visibile)`,
    );

    // ── 4 · IL CONTROLLO NEGATIVO DEL CONTEGGIO ─────────────────────────────
    // Il difetto curato stamattina, ricostruito sulla tela: «contorno» disegna
    // il testo VUOTO e la lettera e' tutta nel tratto. Se il tratto arriva in
    // un colore che non dipinge, sul foglio non resta niente — ed e'
    // esattamente cio' che succedeva nelle anteprime.
    console.log("\n— i controlli negativi —");
    const rotto = await dipingi({ effetto: "contorno", trattoInvisibile: true }, TEMI[0]);
    check(
      rotto.trattoVero === TEMI[0].testo,
      `il difetto si ricostruisce dalla regola vera: «contorno» aveva messo il tratto ${rotto.trattoVero}, non una copia scritta qui`,
    );
    check(
      rotto.riempimento === "transparent",
      `«contorno» lascia il riempimento invisibile (${rotto.riempimento}): e' per questo che il tratto e' tutta la lettera`,
    );
    check(
      rotto.dipinti === 0,
      `col tratto invisibile «contorno» torna a zero: ${rotto.dipinti} pixel (se non e' zero, questa lente non vedrebbe il difetto)`,
    );

    // ── 5 · LA TRAMA SI STACCA DAL TESTO, NERO COMPRESO ────────────────────
    // Qui la lente guarda quello che nessuno guardava: il motivo **dentro la
    // lettera disegnata da Fabric**, non dentro un quadratino di servizio.
    console.log("\n— la trama dentro le lettere —");
    const trame = TEXT_TEXTURES.map((t) => t.value);
    for (const tinta of TINTE) {
      const inchiostro = inchiostroDelMotivo(tinta);
      const piatte: string[] = [];
      for (const trama of trame) {
        const m = await dipingi({ trama, tinta }, TEMI[0]);
        console.log(
          `     ${tinta} · ${trama}: ${m.dipinti} pixel, ${m.interni} interni, stacco ${m.stacco}`,
        );
        if (m.errore) piatte.push(`${trama} (${m.errore})`);
        if (m.interni < SOGLIA_INTERNI) piatte.push(`${trama} (${m.interni} pixel interni)`);
        if (m.stacco < STACCO_PRETESO) piatte.push(`${trama} (stacco ${m.stacco})`);
      }
      check(
        piatte.length === 0,
        `la trama si stacca dal testo ${tinta} → inchiostro ${inchiostro} (piatte: ${piatte.join(", ") || "nessuna"})`,
      );
    }

    // ── 6 · IL CONTROLLO NEGATIVO DELLA TRAMA ───────────────────────────────
    // Il difetto del nero ricostruito, e ricostruito **dal prodotto**: si
    // applica la trama col codice vero, poi si rifa' il quadratino con la
    // funzione vera (`creaMotivo`) chiedendole l'inchiostro uguale al colore
    // del testo. Non e' un caso di scuola: e' *precisamente* cio' che l'ex
    // `scurisci` restituiva sul nero, perche' `0 x 0,55 = 0`.
    for (const tinta of ["#000000", "#1A1533"] as const) {
      const piatto = await dipingi({ trama: "righe", tinta, motivoPiatto: true }, TEMI[0]);
      console.log(
        `     ${tinta} · righe con l'inchiostro del testo: ${piatto.interni} interni, stacco ${piatto.stacco}`,
      );
      // ⚠️ «Piatta» qui vuol dire `<= 1`, non `=== 0`, e la differenza e'
      // misurata: sul NERO — cioe' sul difetto che e' davvero successo — lo
      // stacco esce **zero esatto**; su `#1A1533` esce **1**, che e'
      // l'arrotondamento del motivo ricampionato da Fabric mentre lo ripete
      // dentro il glifo. Un'unita' su 255 non e' un motivo che si vede: la
      // soglia che decide e' 16, sedici volte tanto. Pretendere lo zero
      // esatto renderebbe questo controllo rosso da solo alla prima versione
      // di Chromium che arrotonda diversamente — e un controllo che diventa
      // rosso da solo si finisce per disattivarlo.
      check(
        piatto.interni >= SOGLIA_INTERNI && piatto.stacco <= 1,
        `col difetto del nero la lettera e' piatta su ${tinta}: ${piatto.interni} interni, stacco ${piatto.stacco} (la soglia che decide e' ${STACCO_PRETESO}: se un motivo invisibile arrivasse li', questa misura non saprebbe vederlo)`,
      );
    }

    check(
      errori.length === 0,
      `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`,
    );
  } finally {
    await browser.close();
  }
};

main().then(() => {
  console.log(
    `\n${fallite.length ? "✗" : "✓"} effetti sulla tela vera: ${totale - fallite.length}/${totale}`,
  );
  if (fallite.length) {
    console.error(fallite.map((f) => `- ${f}`).join("\n"));
    process.exit(1);
  }
});
