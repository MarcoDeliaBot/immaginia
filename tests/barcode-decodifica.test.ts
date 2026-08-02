import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";
import JsBarcode from "jsbarcode";

import { disegnaBarcode } from "@/features/barcode/disegna";
import { estraiGeometria } from "@/features/barcode/geometria";
import type { MascheraCopertura, SorgenteSagoma } from "@/features/barcode/maschera";
import {
  configPredefinita,
  FORMATI_BARCODE,
  ZONA_PROTETTA_MIN,
  type ConfigBarcode,
  type FormatoBarcode,
} from "@/features/barcode/tipi";

// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — SI LEGGE ANCORA? (3/8)
//
// ── PERCHÉ QUESTO FILE ESISTE, ED È SEPARATO DAGLI ALTRI ──
// Le altre prove verificano che il nostro codice faccia quello che dice: che
// non tocchi la `x`, che la fascia protetta ci sia sempre, che la sagoma si
// applichi. Sono affermazioni sul CODICE. Nessuna di loro dice la cosa che
// interessa davvero a chi stampa un'etichetta: **che il codice si legga**.
//
// Qui si prende l'SVG che l'utente si porta via — dopo sagoma, intensità,
// palette e logo — e lo si **decodifica**: si ricostruisce la sequenza di
// moduli (`1` barra, `0` spazio) leggendo i rettangoli che abbiamo emesso, e la
// si confronta con la codifica canonica che JsBarcode calcola da solo con le
// tabelle di CODE 128, EAN, UPC, CODE 39 e ITF.
//
// ── COME SI RICOSTRUISCONO I MODULI ──
// Ogni modulo è largo quanto `width` (3, il valore che usa la pipeline). Si
// campiona il centro di ogni modulo: c'è un rettangolo che lo copre → `1`,
// altrimenti → `0`. L'origine è la `x` della prima barra **canonica**, quella
// che ha prodotto JsBarcode: non si assume il margine, perché su EAN-13 e UPC
// il codice non comincia lì — la cifra fuori dal simbolo occupa spazio a
// sinistra, e dare per scontato `margine` darebbe una stringa sfasata di
// quattro moduli su tutta la famiglia EAN.
//
// ── CHE COSA QUESTA PROVA DICE, E CHE COSA NON DICE ──
// Dice: la sequenza di barre e spazi del file esportato è **identica**, bit per
// bit, a quella che le tabelle dello standard prescrivono per quel valore. Se
// una barra si spostasse, si allargasse, sparisse o ne comparisse una in più,
// la stringa cambierebbe e questa prova diventerebbe rossa.
//
// NON dice che un lettore reale lo legga: contrasto, inchiostro, supporto,
// distanza e ottica del lettore non sono qui dentro, e nessuna prova di
// software può contenerli. Per questo l'interfaccia consiglia comunque di
// provare sul supporto di stampa — è un consiglio onesto, non una formalità.
//
// ── PERCHÉ NON BASTAVA `barcode-render`, MISURATO ──
// Le due prove sono state messe alla prova col guasto apposta, perché «coprono
// cose diverse» detto senza numeri non vuol dire niente. Aggiungendo a ogni
// barra un gemello spostato di un modulo — cioè inchiostro dove lo standard
// vuole uno spazio — `barcode-render` diventa rossa **1 volta su 28**, questa
// **20 su 21**: quella guarda se le barre attese ci sono ancora, questa se c'è
// qualcosa che non dovrebbe esserci.
//
// Al contrario, uno spostamento uniforme di mezzo modulo qui passa: il
// campionamento al centro lo tollera, come lo tollererebbe un lettore. Lo
// prende `barcode-render`, che confronta le `x` esatte. Le due insieme
// coprono; nessuna delle due da sola basta.
// ─────────────────────────────────────────────────────────────────────────────

const LARGHEZZA_MODULO = 3; // `width: 3` in genera.ts
const MARGINE = 14;

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const finestra = dom.window;
const parse = (markup: string): Document =>
  new finestra.DOMParser().parseFromString(markup, "image/svg+xml") as unknown as Document;

/** I valori di prova: uno per formato, tutti validi con la loro cifra di controllo. */
const VALORI: Record<FormatoBarcode, string> = {
  CODE128: "IMMAGINIA-42",
  EAN13: "5901234123457",
  EAN8: "96385074",
  UPC: "036000291452",
  CODE39: "AB-12",
  ITF14: "10012345678902",
};

const geometriaDi = (valore: string, formato: FormatoBarcode) => {
  const svg = finestra.document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svg, valore, {
    format: formato,
    width: LARGHEZZA_MODULO,
    height: 120,
    margin: MARGINE,
    lineColor: "#000000",
    background: "#ffffff",
    displayValue: true,
    font: "Arial",
    fontSize: 24,
    textMargin: 8,
    xmlDocument: finestra.document as never,
  });
  const markup = new finestra.XMLSerializer().serializeToString(svg);
  const g = estraiGeometria(markup, parse);
  assert.ok(g, `estrazione fallita per ${formato}`);
  return g;
};

/**
 * La codifica canonica secondo le tabelle dello standard.
 *
 * ⚠️ È la **seconda** strada verso lo stesso dato, ed è il punto della prova:
 * il confronto vale solo perché questa stringa non passa da niente di nostro.
 * Ricavarla dal nostro disegno e poi confrontarla col nostro disegno sarebbe
 * una tautologia con l'aria di una verifica.
 */
const codificaCanonica = (valore: string, formato: FormatoBarcode): string => {
  const Codificatore = (JsBarcode as unknown as {
    getModule: (nome: string) => new (v: string, o: object) => {
      encode: () => { data: string } | { data: string }[];
    };
  }).getModule(formato);
  const esito = new Codificatore(valore, {}).encode();
  return Array.isArray(esito) ? esito.map((p) => p.data).join("") : esito.data;
};

interface Colonna {
  x: number;
  larghezza: number;
}

/** I rettangoli del NOSTRO SVG, senza il fondo (che copre tutta la larghezza). */
const colonneDisegnate = (markup: string): Colonna[] => {
  const doc = parse(markup);
  const svg = doc.documentElement;
  const larghezza = Number.parseFloat(
    (svg.getAttribute("viewBox") ?? "0 0 0 0").split(/\s+/)[2],
  );
  const colonne: Colonna[] = [];
  for (const rect of Array.from(doc.getElementsByTagName("rect"))) {
    const w = Number.parseFloat(rect.getAttribute("width") ?? "0");
    if (!(w > 0) || w >= larghezza - 0.01) continue;
    colonne.push({ x: Number.parseFloat(rect.getAttribute("x") ?? "0"), larghezza: w });
  }
  return colonne;
};

/**
 * Da rettangoli a stringa di moduli: la decodifica vera e propria.
 *
 * Un modulo è coperto se **un qualsiasi** rettangolo lo attraversa: in modalità
 * artistica una barra è spezzata in più tratti verticali, ma la domanda a cui
 * risponde un lettore è orizzontale — in quella colonna c'è inchiostro o no.
 *
 * ⚠️ L'ORIGINE ARRIVA DALLA GEOMETRIA CANONICA, non dal nostro disegno, e la
 * differenza non è teorica: la prima versione la ricavava dal rettangolo più a
 * sinistra fra quelli che avevamo emesso noi. Così era **invariante per
 * traslazione** — spostando ogni barra della stessa quantità si spostava anche
 * l'origine, la stringa restava identica e la prova restava verde. Trovato
 * mettendo il guasto apposta: senza quella controprova sarebbe rimasta una
 * verifica che passa per il motivo sbagliato.
 */
const moduliLetti = (colonne: Colonna[], quanti: number, origine: number): string => {
  let letto = "";
  for (let i = 0; i < quanti; i += 1) {
    const centro = origine + i * LARGHEZZA_MODULO + LARGHEZZA_MODULO / 2;
    letto += colonne.some(
      (c) => centro >= c.x - 0.001 && centro <= c.x + c.larghezza + 0.001,
    )
      ? "1"
      : "0";
  }
  return letto;
};

// ── LE SORGENTI DI SAGOMA USATE NELLA PROVA ────────────────────────────────
/** Un profilo con un buco netto a metà: se una colonna sparisse, si vedrebbe. */
const profiloMontagna: SorgenteSagoma = {
  tipo: "profilo",
  altezzaA: (u) => (u > 0.45 && u < 0.55 ? 0 : 0.3 + 0.7 * Math.sin(Math.PI * u)),
};

/**
 * Una maschera a righe verticali strette: il caso peggiore per la geometria,
 * perché alterna copertura e vuoto alla frequenza più alta possibile.
 */
const mascheraARighe = (): MascheraCopertura => {
  const larghezza = 128;
  const altezza = 64;
  const celle = new Uint8Array(larghezza * altezza);
  for (let y = 0; y < altezza; y += 1) {
    for (let x = 0; x < larghezza; x += 1) {
      celle[y * larghezza + x] = x % 2 === 0 ? 255 : 0;
    }
  }
  return { larghezza, altezza, celle };
};

const sorgenteMaschera: SorgenteSagoma = {
  tipo: "maschera",
  maschera: mascheraARighe(),
  soglia: 128,
  invert: false,
};

const configArtistica = (
  formato: FormatoBarcode,
  valore: string,
  extra: Partial<ConfigBarcode> = {},
): ConfigBarcode => ({
  ...configPredefinita(formato, valore),
  normalizedValue: valore,
  mode: "artistic",
  ...extra,
});

// ─────────────────────────────────────────────────────────────────────────────

describe("il barcode artistico si decodifica come quello standard", () => {
  for (const formato of FORMATI_BARCODE) {
    const valore = VALORI[formato];

    it(`${formato}: la modalità standard riproduce la codifica canonica`, () => {
      const geometria = geometriaDi(valore, formato);
      const atteso = codificaCanonica(valore, formato);
      const svg = disegnaBarcode({
        geometria,
        config: configPredefinita(formato, valore),
        sorgente: null,
      });
      assert.equal(moduliLetti(colonneDisegnate(svg), atteso.length, geometria.barre[0].x), atteso);
    });

    it(`${formato}: con una sagoma a profilo i moduli non cambiano`, () => {
      const geometria = geometriaDi(valore, formato);
      const atteso = codificaCanonica(valore, formato);
      const svg = disegnaBarcode({
        geometria,
        config: configArtistica(formato, valore, { intensity: 100 }),
        sorgente: profiloMontagna,
      });
      assert.equal(moduliLetti(colonneDisegnate(svg), atteso.length, geometria.barre[0].x), atteso);
    });

    it(`${formato}: con una maschera a righe e la zona protetta al minimo i moduli non cambiano`, () => {
      const geometria = geometriaDi(valore, formato);
      const atteso = codificaCanonica(valore, formato);
      const svg = disegnaBarcode({
        geometria,
        config: configArtistica(formato, valore, {
          intensity: 100,
          protectedZoneRatio: ZONA_PROTETTA_MIN,
          colors: ["#0f172a", "#7c3aed", "#0891b2"],
        }),
        sorgente: sorgenteMaschera,
        modoApplicazione: "silhouette",
      });
      assert.equal(moduliLetti(colonneDisegnate(svg), atteso.length, geometria.barre[0].x), atteso);
    });
  }
});

describe("quello che la sagoma non può togliere", () => {
  it("nessuna barra sparisce, nemmeno dove la sagoma è a zero", () => {
    // ⚠️ La prova che spiega perché la fascia protetta è la prima riga del
    // ciclo e non un `if`: il profilo qui vale 0 ovunque, cioè «non disegnare
    // niente». Le barre devono esserci lo stesso, perché la parte protetta non
    // dipende dalla sagoma. Se un giorno qualcuno la rendesse condizionale,
    // questa riga diventerebbe rossa prima che il difetto arrivi a un utente.
    const geometria = geometriaDi(VALORI.CODE128, "CODE128");
    const atteso = codificaCanonica(VALORI.CODE128, "CODE128");
    const svg = disegnaBarcode({
      geometria,
      config: configArtistica("CODE128", VALORI.CODE128, { intensity: 100 }),
      sorgente: { tipo: "profilo", altezzaA: () => 0 },
    });
    assert.equal(moduliLetti(colonneDisegnate(svg), atteso.length, geometria.barre[0].x), atteso);
  });

  it("le quiet zone restano vuote", () => {
    // Le zone silenziose a destra e a sinistra fanno parte dello standard
    // quanto le barre: un lettore che non le trova non aggancia il codice.
    for (const formato of FORMATI_BARCODE) {
      const geometria = geometriaDi(VALORI[formato], formato);
      const svg = disegnaBarcode({
        geometria,
        config: configArtistica(formato, VALORI[formato], { intensity: 100 }),
        sorgente: profiloMontagna,
      });
      const colonne = colonneDisegnate(svg);
      const primaCanonica = geometria.barre[0].x;
      const ultima = geometria.barre[geometria.barre.length - 1];
      const finePiuADestra = ultima.x + ultima.larghezza;
      for (const colonna of colonne) {
        assert.ok(
          colonna.x >= primaCanonica - 0.001,
          `${formato}: un rettangolo entra nella quiet zone sinistra`,
        );
        assert.ok(
          colonna.x + colonna.larghezza <= finePiuADestra + 0.001,
          `${formato}: un rettangolo entra nella quiet zone destra`,
        );
      }
      assert.ok(
        primaCanonica >= MARGINE - 0.001,
        `${formato}: il codice comincia prima del margine`,
      );
    }
  });

  it("l'SVG esportato non contiene raster né maschere, nemmeno con una maschera da PNG", () => {
    // ⚠️ Questa è la conseguenza dell'architettura, non un contorno: una
    // maschera nasce anche da un PNG, ma nel file esce solo geometria. Se un
    // giorno qualcuno reintroducesse `<image>` o `<clipPath>`, il barcode
    // arriverebbe sul foglio senza sagoma (Fabric 5.3 non le riporta) e
    // l'anteprima comincerebbe a promettere una cosa diversa dal file.
    const geometria = geometriaDi(VALORI.EAN13, "EAN13");
    const svg = disegnaBarcode({
      geometria,
      config: configArtistica("EAN13", VALORI.EAN13, { intensity: 90 }),
      sorgente: sorgenteMaschera,
    });
    for (const vietato of ["<image", "clipPath", "<mask", "data:image", "<filter", "xlink:href"]) {
      assert.ok(!svg.includes(vietato), `l'SVG contiene ${vietato}`);
    }
    assert.ok(svg.includes("<rect"), "l'SVG non contiene rettangoli");
  });
});
