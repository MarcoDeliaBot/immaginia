import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";

import { JSON_KEYS } from "../src/features/editor/serialization-keys";
import {
  applicaCorpoScelto,
  transazioneSenzaSalvare,
} from "../src/features/editor/utils/shape-text";
// ⚠️ `apriTestoDellaForma` e `initShapeText` si prendono dal RUNTIME, non
// dall'involucro: quello dell'involucro carica il modulo e torna una Promise,
// e qui il gesto si prova sincrono, sul canvas che i gestori hanno già in mano.
import {
  apriTestoDellaForma,
  initShapeText,
} from "../src/features/editor/utils/shape-text-runtime";

// ─────────────────────────────────────────────────────────────────────────────
// IL CORPO SCELTO A MANO DENTRO UNA FORMA (voce 43).
//
// ── PERCHÉ QUESTO FILE NON È `testo-nella-forma.test.ts` ──
// Là si prova il CONTO — puro, senza browser. Qui si prova il GESTO: cosa
// succede alla scritta quando l'utente sceglie un corpo dal pannello e poi
// tocca ancora la forma. Il conto era giusto e il gesto era rotto: il corpo
// scelto tornava indietro da solo al primo `object:modified`, senza nessun
// errore che lo dicesse.
//
// ── FABRIC È VERO, LE METRICHE SONO FINTE ──
// L'a capo, la ricerca del corpo, gli ascoltatori di `initShapeText`: tutto
// codice vero. L'unica cosa finta è quanto è larga una lettera, perché
// misurarla per davvero vuole `node-canvas`, che qui non c'è. La misura finta
// è proporzionale al corpo — ed è verificata sotto, con un controllo
// positivo: se non seguisse il corpo, ogni prova di questo file sarebbe cieca
// e verde.
// ─────────────────────────────────────────────────────────────────────────────
const contesto2D = (elemento: unknown) => {
  let font = "40px Inter";
  const corpo = () => parseFloat(String(font).match(/(\d+(\.\d+)?)px/)?.[1] ?? "40");
  const niente = () => undefined;
  const base: any = {
    set font(v: string) {
      font = v;
    },
    get font() {
      return font;
    },
    canvas: elemento,
    measureText: (s: string) => ({ width: String(s).length * corpo() * 0.55 }),
  };
  // Tutto il resto del contesto 2D — `save`, `fillText`, `setTransform` … —
  // non serve a misurare: risponde e non fa niente.
  return new Proxy(base, { get: (o, k) => (k in o ? o[k] : niente) });
};
(fabric as any).window.HTMLCanvasElement.prototype.getContext = function (
  this: unknown,
) {
  return contesto2D(this);
};

/**
 * Un canvas con gli ascoltatori veri e la cronologia dell'editor in piccolo.
 *
 * ⚠️ `passi` conta i salvataggi che ESCONO dalla transazione, non gli eventi:
 * è la stessa distinzione di `use-editor`, dove la transazione alza
 * `skipSave`. Contare gli eventi direbbe «due» anche quando l'utente vede un
 * Annulla solo, cioè misurerebbe un'altra cosa.
 */
const banco = () => {
  const canvas: any = new fabric.Canvas(null as any, { width: 900, height: 700 });
  // Qui si misura, non si dipinge: senza un contesto vero Fabric si ferma sui
  // controlli di selezione, che non c'entrano niente con queste prove.
  canvas.renderAll = () => canvas;
  canvas.requestRenderAll = () => canvas;
  // ⚠️ La transazione è QUELLA DI PRODUZIONE, non una copia: `use-editor` la
  // costruisce sulla sua `skipSave` con la stessa funzione. Una copia qui
  // direbbe che funziona il banco, non che funziona il prodotto.
  const skipSave = { current: false };
  canvas.passi = 0;
  initShapeText(canvas, { transazione: transazioneSenzaSalvare(skipSave) });
  canvas.on("object:modified", () => {
    if (!skipSave.current) canvas.passi++;
  });
  return canvas;
};

/** Una forma con dentro la sua scritta, come dopo un doppio clic e una frase. */
const conForma = (
  canvas: any,
  testo: string,
  w = 220,
  h = 130,
  dove = { x: 300, y: 250 },
) => {
  const forma: any = new fabric.Rect({
    left: dove.x,
    top: dove.y,
    width: w,
    height: h,
    originX: "center",
    originY: "center",
    fill: "#3B82F6",
  });
  forma.diagramShape = "processo";
  canvas.add(forma);
  apriTestoDellaForma(canvas, forma);
  const scritta: any = canvas
    .getObjects()
    .find((o: any) => o.attachedTo === forma.labelAnchor);
  // ⚠️ Le parole PRIMA di uscire dalla scrittura: una scritta vuota che esce
  // dall'editing si autodistrugge, ed è il comportamento giusto.
  scritta.set({ text: testo });
  scritta.exitEditing?.();
  canvas.fire("object:modified", { target: forma });
  canvas.passi = 0;
  return { forma, scritta };
};

describe("il banco di prova", () => {
  it("misura davvero: a corpo più grande la scritta diventa più alta", () => {
    // Il controllo positivo. Se le metriche finte non seguissero il corpo,
    // la ricerca binaria troverebbe sempre lo stesso numero e ogni prova di
    // questo file passerebbe senza guardare niente.
    const canvas = banco();
    const { scritta } = conForma(canvas, "una frase con parole normali");
    scritta.set({ fontSize: 13, width: 160 });
    scritta.initDimensions();
    const bassa = scritta.height;
    scritta.set({ fontSize: 30, width: 160 });
    scritta.initDimensions();
    assert.ok(
      scritta.height > bassa,
      `${bassa} → ${scritta.height}: le metriche non seguono il corpo`,
    );
  });
});

describe("la transazione senza salvare", () => {
  it("alza la bandiera durante il gesto e la rimette com'era", () => {
    const skipSave = { current: false };
    const transazione = transazioneSenzaSalvare(skipSave);
    let dentro: boolean | null = null;
    transazione(() => {
      dentro = skipSave.current;
    });
    assert.equal(dentro, true, "la bandiera non era alzata durante il gesto");
    assert.equal(skipSave.current, false, "la bandiera è rimasta alzata");
  });

  it("la rimette com'era anche se il gesto lancia", () => {
    // ⚠️ Senza il `finally` la bandiera resta alzata e il progetto smette di
    // salvare IN SILENZIO, fino al ricaricamento della pagina: nessun errore
    // in console, nessun lavoro salvato.
    const skipSave = { current: false };
    const transazione = transazioneSenzaSalvare(skipSave);
    assert.throws(
      () =>
        transazione(() => {
          throw new Error("crac");
        }),
      /crac/,
    );
    assert.equal(skipSave.current, false, "il progetto è rimasto muto");
  });

  it("annidata, non spegne il salvataggio di chi la contiene", () => {
    const skipSave = { current: false };
    const transazione = transazioneSenzaSalvare(skipSave);
    transazione(() => {
      transazione(() => undefined);
      assert.equal(skipSave.current, true, "la interna ha riaperto il salvataggio");
    });
    assert.equal(skipSave.current, false);
  });
});

describe("il corpo scelto dal pannello", () => {
  it("non torna indietro da solo al gesto successivo", () => {
    // ⚠️ È il difetto della voce 43: scrivere `fontSize` e basta lasciava la
    // scelta viva fino al primo `object:modified`. Poi l'adattamento
    // ripartiva dal tetto vecchio e la riscriveva — in silenzio.
    // ⚠️ La casella è larga apposta: in una stretta il 44 non ci starebbe e
    // l'adattamento lo abbasserebbe a 43 — comportamento giusto, ma che qui
    // confonderebbe «il tetto è stato rispettato» con «il tetto è stato perso».
    const canvas = banco();
    const { forma, scritta } = conForma(canvas, "verifica", 300, 180);
    const nato = scritta.fontSize;
    assert.ok(nato < 44, `nasce già a ${nato}: la prova non direbbe niente`);

    applicaCorpoScelto(canvas, [scritta], 44);
    canvas.fire("object:modified", { target: forma }); // un gesto qualunque

    assert.equal(scritta.fontSize, 44, "il corpo scelto è stato riscritto");
    assert.equal(scritta.baseFontSize, 44, "il tetto è rimasto quello di prima");
  });

  it("è UN passo solo di Annulla, anche su più scritte insieme", () => {
    // Ctrl+A e poi il corpo: le scritte sono due, il gesto è uno.
    const canvas = banco();
    const a = conForma(canvas, "primo");
    const b = conForma(canvas, "secondo");
    canvas.passi = 0;

    applicaCorpoScelto(canvas, [a.scritta, b.scritta], 40);

    assert.equal(canvas.passi, 1, `${canvas.passi} passi per un gesto solo`);
    assert.equal(a.scritta.baseFontSize, 40, "la prima non ha preso il tetto");
    assert.equal(b.scritta.baseFontSize, 40, "la seconda non ha preso il tetto");
  });

  it("sopravvive al giro salva/riapri, insieme al corpo trovato", async () => {
    const canvas = banco();
    const { scritta } = conForma(
      canvas,
      "una descrizione un po' più lunga del solito per questo nodo",
    );
    applicaCorpoScelto(canvas, [scritta], 40);
    const atteso = {
      corpo: scritta.fontSize,
      tetto: scritta.baseFontSize,
      trovato: scritta.fitFontSize,
    };
    assert.ok(atteso.trovato, "l'adattamento non ha lasciato un corpo trovato");

    const json = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const riaperto: any = new fabric.Canvas(null as any, {
      width: 900,
      height: 700,
    });
    riaperto.renderAll = () => riaperto;
    riaperto.requestRenderAll = () => riaperto;
    await new Promise<void>((fatto) => riaperto.loadFromJSON(json, () => fatto()));
    const rientrata: any = riaperto.getObjects().find((o: any) => o.attachedTo);

    assert.equal(rientrata.fontSize, atteso.corpo, "il corpo è cambiato");
    assert.equal(rientrata.baseFontSize, atteso.tetto, "il tetto è cambiato");
    // ⚠️ Senza `fitFontSize` fra le chiavi salvate, questo è `undefined`: il
    // progetto riaperto non sa più quale corpo l'adattamento aveva trovato.
    assert.equal(
      rientrata.fitFontSize,
      atteso.trovato,
      "il corpo trovato non è sopravvissuto al salvataggio",
    );
  });

  it("l'adattamento rimpicciolisce ancora, e ricresce solo fino al tetto", () => {
    // Il controllo positivo del prodotto: il tetto non deve diventare una
    // gabbia. La scritta si stringe se non ci sta, e quando la casella si
    // riallarga torna su — ma non oltre quello che l'utente ha chiesto.
    const canvas = banco();
    const { forma, scritta } = conForma(
      canvas,
      "una descrizione lunga che in una casella piccola non ci sta a corpo grande",
    );
    applicaCorpoScelto(canvas, [scritta], 40);
    const stretta = scritta.fontSize;
    assert.ok(stretta < 40, `${stretta}: non si è stretta, la prova è cieca`);
    assert.equal(scritta.baseFontSize, 40, "il tetto si è perso rimpicciolendo");

    forma.set({ scaleX: 3, scaleY: 3 });
    forma.setCoords();
    canvas.fire("object:modified", { target: forma });

    assert.ok(scritta.fontSize > stretta, "la casella è cresciuta e la scritta no");
    assert.ok(
      scritta.fontSize <= 40,
      `${scritta.fontSize}: cresciuta oltre il tetto scelto`,
    );
  });

  it("rifiuta un corpo che non è un numero, invece di scriverlo", () => {
    // ⚠️ Il pannello del corpo è una casella di testo: svuotarla dava
    // `parseInt("") = NaN`, e NaN arrivava fin qui. `fontSize: NaN` non alza
    // nessun errore — si scrive, si adatta a vuoto e finisce nel JSON del
    // progetto come `null`. Riaperto, quel progetto ha una scritta senza
    // corpo. Qui si chiude la porta a monte: chi chiamerà questa funzione
    // domani non deve poter salvare un corpo che non è un numero.
    const canvas = banco();
    const { scritta } = conForma(canvas, "verifica", 300, 180);
    const prima = { corpo: scritta.fontSize, tetto: scritta.baseFontSize };
    canvas.passi = 0;

    for (const cattivo of [Number.NaN, 0, -12, Number.POSITIVE_INFINITY]) {
      assert.equal(
        applicaCorpoScelto(canvas, [scritta], cattivo),
        false,
        `${cattivo} è stato accettato`,
      );
      assert.equal(scritta.fontSize, prima.corpo, `${cattivo} ha cambiato il corpo`);
      assert.equal(
        scritta.baseFontSize,
        prima.tetto,
        `${cattivo} ha cambiato il tetto`,
      );
    }
    assert.equal(canvas.passi, 0, `${canvas.passi} passi per un corpo rifiutato`);

    // E il progetto salvato non porta un corpo nullo.
    const json: any = JSON.parse(JSON.stringify(canvas.toJSON(JSON_KEYS)));
    for (const o of json.objects) {
      if ("fontSize" in o) {
        assert.ok(
          Number.isFinite(o.fontSize),
          `nel JSON il corpo è ${JSON.stringify(o.fontSize)}`,
        );
      }
      if ("baseFontSize" in o) {
        assert.ok(
          Number.isFinite(o.baseFontSize),
          `nel JSON il tetto è ${JSON.stringify(o.baseFontSize)}`,
        );
      }
    }
  });

  it("vale anche quando è lo STESSO numero che l'adattamento aveva trovato", () => {
    // ⚠️ Il caso che smaschera la deduzione. Dedurre la scelta dal confronto
    // fra `fontSize` e `fitFontSize` funziona finché i due numeri differiscono:
    // qui l'utente fissa il corpo sul numero che la ricerca aveva già scelto da
    // sola, il confronto non vede niente, e il tetto vecchio sopravvive. La
    // scritta poi RICRESCE oltre il corpo scelto appena la casella si allarga.
    const canvas = banco();
    const { forma, scritta } = conForma(
      canvas,
      "una descrizione lunga che in una casella piccola non ci sta a corpo grande",
    );
    const stretta = scritta.fontSize;
    assert.ok(
      stretta < scritta.baseFontSize,
      `${stretta} = tetto ${scritta.baseFontSize}: qui non c'è niente da smascherare`,
    );

    applicaCorpoScelto(canvas, [scritta], stretta);
    assert.equal(scritta.baseFontSize, stretta, "il tetto non ha seguito la scelta");

    forma.set({ scaleX: 3, scaleY: 3 });
    forma.setCoords();
    canvas.fire("object:modified", { target: forma });

    assert.ok(
      scritta.fontSize <= stretta,
      `${scritta.fontSize}: è ricresciuta oltre il corpo che l'utente ha fissato`,
    );
  });

  it("con DUE caselle selezionate DAVVERO, la scritta non scappa dalla forma", () => {
    // ⚠️ LA SELEZIONE MULTIPLA VERA, non un array a mano.
    //
    // In produzione `changeFontSize` passa `canvas.getActiveObjects()`: con due
    // caselle selezionate quelli NON sono oggetti liberi, sono **figli di una
    // `ActiveSelection`**. E dentro un gruppo Fabric riscrive `left`/`top` in
    // coordinate del gruppo: il centro della scritta qui sotto è (-200, 0),
    // non (300, 250). Il ramo di `object:modified` che serve alla scritta
    // TRASCINATA A MANO ricalcola `labelOffset` dalla differenza fra i due
    // centri — e se i due centri stanno in due sistemi di riferimento diversi
    // quella differenza non è uno scostamento, è spazzatura. Poi basta che
    // l'utente sposti la forma perché la scritta parta per la tangente.
    //
    // Una prova che passa un array a mano non vede niente di tutto questo:
    // sarebbe verde per il motivo sbagliato.
    const canvas = banco();
    const a = conForma(canvas, "primo", 220, 130, { x: 300, y: 250 });
    const b = conForma(canvas, "secondo", 220, 130, { x: 700, y: 250 });
    assert.deepEqual(
      a.forma.labelOffset,
      { x: 0, y: 0 },
      "la scritta non parte centrata: la prova non direbbe niente",
    );

    const selezione: any = new fabric.ActiveSelection([a.scritta, b.scritta], {
      canvas,
    });
    canvas.setActiveObject(selezione);
    const attivi = canvas.getActiveObjects();

    // Il controllo positivo della SONDA: se questi due non fossero veri figli
    // di un gruppo, la selezione sarebbe finta e la prova cieca.
    assert.equal(attivi.length, 2, "la selezione non ha preso due oggetti");
    assert.ok(
      attivi.every((o: any) => o.group === selezione),
      "gli oggetti non sono figli della selezione: non è una selezione vera",
    );
    const centroLocale = a.scritta.getCenterPoint();
    assert.notEqual(
      Math.round(centroLocale.x),
      300,
      `centro ${centroLocale.x}: Fabric non ha messo il figlio in coordinate di gruppo, qui non c'è niente da smascherare`,
    );

    canvas.passi = 0;
    applicaCorpoScelto(canvas, attivi, 40);
    assert.equal(canvas.passi, 1, `${canvas.passi} passi per un gesto solo`);

    // L'utente chiude la selezione e sposta una delle due forme.
    canvas.discardActiveObject();
    a.forma.set({ left: 500, top: 400 });
    a.forma.setCoords();
    canvas.fire("object:moving", { target: a.forma });

    const centroForma = a.forma.getCenterPoint();
    const centroScritta = a.scritta.getCenterPoint();
    const distanza = Math.hypot(
      centroScritta.x - centroForma.x,
      centroScritta.y - centroForma.y,
    );
    assert.ok(
      distanza < 1,
      `la scritta è a ${Math.round(distanza)}px dal centro della sua forma (scostamento memorizzato: ${JSON.stringify(a.forma.labelOffset)})`,
    );
  });

  it("dentro la selezione la scritta si RIADATTA lo stesso", () => {
    // Il controllo positivo del prodotto, e il confine della correzione: la
    // scritta di un figlio non deve più riscrivere lo scostamento, ma deve
    // continuare a rimisurarsi. Bloccare tutto il ramo spegnerebbe
    // l'adattamento proprio quando si sceglie il corpo su più caselle.
    const canvas = banco();
    const a = conForma(
      canvas,
      "una descrizione lunga che in una casella piccola non ci sta a corpo grande",
      220,
      130,
      { x: 300, y: 250 },
    );
    const b = conForma(canvas, "secondo", 220, 130, { x: 700, y: 250 });

    const selezione: any = new fabric.ActiveSelection([a.scritta, b.scritta], {
      canvas,
    });
    canvas.setActiveObject(selezione);
    applicaCorpoScelto(canvas, canvas.getActiveObjects(), 40);

    assert.equal(a.scritta.baseFontSize, 40, "il tetto non è arrivato");
    assert.ok(
      a.scritta.fitFontSize,
      "l'adattamento non ha girato: nessun corpo trovato",
    );
    assert.ok(
      a.scritta.fontSize < 40,
      `${a.scritta.fontSize}: la scritta lunga non si è stretta, l'adattamento è spento`,
    );
  });

  it("un Textbox normale non prende né tetto né passi in più", () => {
    // ⚠️ Il pannello del corpo è lo stesso per tutti i testi del progetto.
    // Un testo libero non sta dentro nessuna forma, non ha niente da
    // riadattare, e salvava già per conto suo: qui non deve cambiare niente.
    const canvas = banco();
    const libero: any = new fabric.Textbox("testo qualunque", {
      width: 200,
      fontSize: 20,
      styles: {},
    });
    canvas.add(libero);
    canvas.passi = 0;

    applicaCorpoScelto(canvas, [libero], 33);

    assert.equal(libero.fontSize, 33, "il corpo non è arrivato");
    assert.equal(libero.baseFontSize, undefined, "un testo libero non ha tetto");
    assert.equal(libero.fitFontSize, undefined);
    assert.equal(canvas.passi, 0, `${canvas.passi} passi su un testo libero`);
  });
});
