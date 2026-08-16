import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";
import { JSDOM } from "jsdom";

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
// IL PANNELLO DEL CORPO, QUELLO VERO (voce 43).
//
// ── PERCHÉ NON BASTAVA PROVARE `applicaCorpoScelto` ──
// `corpo-scelto-nella-forma.test.ts` chiama la funzione con un numero già
// pronto, e con un numero già pronto il pannello sembra perfetto. Ma fra la
// mano dell'utente e quella funzione c'è un componente React, e il difetto
// stava tutto lì: `FontSizeInput` chiamava `onChange` a OGNI tasto. Scrivere
// «44» erano due gesti — 4, poi 44 — quindi due Annulla; venti clic sul «+»
// erano venti Annulla; e svuotare la casella mandava giù `parseInt("") = NaN`,
// che nessuno fermava e che finiva nel progetto salvato come `null`.
// Nessuna di queste cose si vede chiamando la funzione da sola.
//
// ── COSA C'È DI VERO QUI ──
// Il componente è quello di produzione, montato con React e react-dom veri su
// un DOM `jsdom`, e guidato con eventi DOM veri (input, keydown, blur, click).
// Il filo che va dal componente alla cronologia è lo stesso della barra
// strumenti: `onChange` → `applicaCorpoScelto` → `object:modified` → passo.
// L'unica cosa finta è quanto è larga una lettera (serve `node-canvas`), e c'è
// il controllo positivo che lo verifica in `corpo-scelto-nella-forma.test.ts`.
//
// ⚠️ `globalThis.React`: il `tsconfig` del progetto dice `jsx: "preserve"`
// perché è **Next** a compilare il JSX. Sotto `tsx` quel «preserve» ricade
// sulla trasformazione classica, che cerca un `React` globale che il
// componente — scritto per il runtime automatico — non importa. Il globale qui
// sotto è l'impalcatura del banco, non una modifica al prodotto.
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
  return new Proxy(base, { get: (o, k) => (k in o ? o[k] : niente) });
};
(fabric as any).window.HTMLCanvasElement.prototype.getContext = function (
  this: unknown,
) {
  return contesto2D(this);
};

/** Il DOM e React, una volta sola per tutto il file. */
const ambiente = async () => {
  const dom: any = new JSDOM(
    "<!doctype html><html><body><div id='radice'></div></body></html>",
  );
  const g: any = globalThis;
  g.window = dom.window;
  g.document = dom.window.document;
  g.HTMLElement = dom.window.HTMLElement;
  g.Element = dom.window.Element;
  g.Node = dom.window.Node;
  g.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(g, "navigator", {
    value: dom.window.navigator,
    configurable: true,
  });
  const React: any = await import("react");
  g.React = React.default ?? React;
  const { createRoot }: any = await import("react-dom/client");
  const { act }: any = await import("react-dom/test-utils");
  const { FontSizeInput }: any = await import(
    "../src/features/editor/components/font-size-input"
  );
  return { dom, React: g.React, createRoot, act, FontSizeInput };
};

/** Una forma con la sua scritta, e la cronologia in piccolo. */
const banco = () => {
  const canvas: any = new fabric.Canvas(null as any, { width: 900, height: 700 });
  canvas.renderAll = () => canvas;
  canvas.requestRenderAll = () => canvas;
  // La transazione è quella di produzione, non una copia: vedi
  // `corpo-scelto-nella-forma.test.ts`.
  const skipSave = { current: false };
  canvas.passi = 0;
  initShapeText(canvas, { transazione: transazioneSenzaSalvare(skipSave) });
  canvas.on("object:modified", () => {
    if (!skipSave.current) canvas.passi++;
  });
  const forma: any = new fabric.Rect({
    left: 300,
    top: 250,
    width: 300,
    height: 180,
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
  scritta.set({ text: "verifica" });
  scritta.exitEditing?.();
  canvas.fire("object:modified", { target: forma });
  canvas.passi = 0;
  return { canvas, forma, scritta };
};

/**
 * Il pannello montato come lo monta la barra strumenti: valore controllato dal
 * genitore, `onChange` che scrive sul canvas e rimanda giù il numero nuovo.
 * È esattamente `onChangeFontSize` di `toolbar.tsx`, in piccolo.
 */
const montaPannello = async (canvas: any, scritta: any) => {
  const { dom, React, createRoot, act, FontSizeInput } = await ambiente();
  const chiamate: number[] = [];
  const contenitore = dom.window.document.createElement("div");
  dom.window.document.getElementById("radice").appendChild(contenitore);
  const radice = createRoot(contenitore);

  let imposta: ((n: number) => void) | null = null;
  const Barra = () => {
    const [corpo, setCorpo] = React.useState(scritta.fontSize);
    imposta = setCorpo;
    return React.createElement(FontSizeInput, {
      value: corpo,
      onChange: (n: number) => {
        chiamate.push(n);
        applicaCorpoScelto(canvas, [scritta], n);
        setCorpo(n);
      },
    });
  };
  act(() => {
    radice.render(React.createElement(Barra));
  });

  const campo = () => contenitore.querySelector("input") as any;
  const bottoni = () => contenitore.querySelectorAll("button");
  const scriviValore = (testo: string) => {
    const input = campo();
    const setter = Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      "value",
    )!.set!;
    setter.call(input, testo);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  };

  return {
    chiamate,
    valoreMostrato: () => campo().value,
    /** Come lo scrive una mano: una lettera alla volta. */
    digita: (testo: string) => {
      act(() => {
        campo().focus();
      });
      for (let i = 1; i <= testo.length; i++) {
        act(() => scriviValore(testo.slice(0, i)));
      }
    },
    svuota: () => {
      act(() => {
        campo().focus();
      });
      act(() => scriviValore(""));
    },
    tasto: (key: string) => {
      act(() => {
        campo().dispatchEvent(
          new dom.window.KeyboardEvent("keydown", { key, bubbles: true }),
        );
      });
    },
    // ⚠️ `blur()` vero, non un evento `blur` costruito a mano: React non
    // ascolta `blur` sull'elemento, ascolta `focusout` sulla radice. Un evento
    // fabbricato a mano non arriva a `onBlur` e la prova direbbe «non
    // conferma» di un pannello che conferma benissimo.
    esci: () => {
      act(() => {
        campo().blur();
      });
    },
    meno: () => {
      act(() => {
        bottoni()[0].dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      });
    },
    piu: () => {
      act(() => {
        bottoni()[1].dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      });
    },
    /** Il valore arriva da fuori: un'altra casella selezionata, o l'adattamento. */
    daFuori: (n: number) => {
      act(() => imposta!(n));
    },
    smonta: () => {
      act(() => radice.unmount());
    },
  };
};

describe("il pannello del corpo", () => {
  it("scrivere «44» è UN passo di Annulla, non due", async () => {
    // ⚠️ Il difetto: `onChange` a ogni tasto. La mano scrive 4 e poi 44, e la
    // cronologia si prende DUE passi — con in mezzo un corpo 4, che nessun
    // utente ha mai chiesto e che l'adattamento ha pure salvato come tetto.
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    pannello.digita("44");
    pannello.tasto("Enter");

    assert.deepEqual(
      pannello.chiamate,
      [44],
      `il pannello ha consegnato ${JSON.stringify(pannello.chiamate)}`,
    );
    assert.equal(canvas.passi, 1, `${canvas.passi} passi per un numero solo`);
    assert.equal(scritta.baseFontSize, 44, "il tetto non è il numero scritto");
    pannello.smonta();
  });

  it("uscire dalla casella vale come Invio", async () => {
    // La tastiera non è l'unico modo di finire di scrivere: si clicca altrove.
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    pannello.digita("38");
    pannello.esci();

    assert.deepEqual(pannello.chiamate, [38]);
    assert.equal(canvas.passi, 1, `${canvas.passi} passi`);
    assert.equal(scritta.baseFontSize, 38);
    pannello.smonta();
  });

  it("una casella svuotata non manda giù un corpo che non è un numero", async () => {
    // ⚠️ `parseInt("")` è `NaN`. `fontSize: NaN` non alza nessun errore: si
    // scrive, e nel JSON del progetto diventa `null`. Riaperto, quel progetto
    // ha una scritta senza corpo. La casella vuota è uno STATO DI PASSAGGIO —
    // si svuota per riscrivere — e non deve valere come scelta.
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);
    const prima = scritta.fontSize;

    pannello.svuota();

    assert.deepEqual(
      pannello.chiamate,
      [],
      `il pannello ha consegnato ${JSON.stringify(pannello.chiamate)} da una casella vuota`,
    );
    assert.equal(canvas.passi, 0, `${canvas.passi} passi per una casella vuota`);
    assert.ok(Number.isFinite(scritta.fontSize), `il corpo è ${scritta.fontSize}`);
    assert.ok(
      Number.isFinite(scritta.baseFontSize),
      `il tetto è ${scritta.baseFontSize}`,
    );

    // E il progetto salvato non porta un corpo nullo.
    const json: any = JSON.parse(JSON.stringify(canvas.toJSON(JSON_KEYS)));
    const rientrata = json.objects.find((o: any) => o.attachedTo);
    assert.ok(
      Number.isFinite(rientrata.fontSize),
      `nel JSON il corpo è ${JSON.stringify(rientrata.fontSize)}`,
    );
    assert.ok(
      Number.isFinite(rientrata.baseFontSize),
      `nel JSON il tetto è ${JSON.stringify(rientrata.baseFontSize)}`,
    );

    // Uscendo, la casella torna a mostrare il corpo vero: niente campo vuoto
    // appeso a un valore che non esiste.
    pannello.esci();
    assert.deepEqual(pannello.chiamate, []);
    assert.equal(pannello.valoreMostrato(), String(prima));
    pannello.smonta();
  });

  it("scritture senza senso non arrivano al foglio", async () => {
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    for (const spazzatura of ["abc", "0", "-3", "  "]) {
      pannello.digita(spazzatura);
      pannello.tasto("Enter");
    }

    assert.deepEqual(
      pannello.chiamate,
      [],
      `il pannello ha consegnato ${JSON.stringify(pannello.chiamate)}`,
    );
    assert.equal(canvas.passi, 0, `${canvas.passi} passi`);
    pannello.smonta();
  });

  it("Esc annulla quello che si stava scrivendo", async () => {
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);
    const prima = scritta.fontSize;

    pannello.digita("99");
    pannello.tasto("Escape");

    assert.deepEqual(pannello.chiamate, []);
    assert.equal(canvas.passi, 0);
    assert.equal(pannello.valoreMostrato(), String(prima));
    pannello.smonta();
  });

  it("il «+» e il «−» restano un clic = un passo", async () => {
    // ⚠️ Il controllo positivo del prodotto: i due bottoni servono, e servono
    // SUBITO. Un clic è già un gesto finito — non c'è niente da confermare —
    // quindi qui `onChange` parte al clic. Quello che non deve succedere è che
    // venti clic diventino venti passi... ma venti clic SONO venti gesti: la
    // regola è «un clic, un passo», non «meno passi comunque».
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);
    const prima = scritta.fontSize;

    pannello.piu();
    assert.deepEqual(pannello.chiamate, [prima + 1]);
    assert.equal(canvas.passi, 1, `${canvas.passi} passi per un clic`);
    assert.equal(pannello.valoreMostrato(), String(prima + 1));

    pannello.meno();
    assert.deepEqual(pannello.chiamate, [prima + 1, prima]);
    assert.equal(canvas.passi, 2, `${canvas.passi} passi per due clic`);
    assert.equal(scritta.baseFontSize, prima);
    pannello.smonta();
  });

  it("il «−» non scende sotto 1, e a 1 non fa niente", async () => {
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    pannello.digita("1");
    pannello.tasto("Enter");
    assert.deepEqual(pannello.chiamate, [1]);
    canvas.passi = 0;

    pannello.meno();

    assert.deepEqual(
      pannello.chiamate,
      [1],
      "il «−» ha consegnato un corpo non positivo",
    );
    assert.equal(canvas.passi, 0, `${canvas.passi} passi per un clic che non fa niente`);
    pannello.smonta();
  });

  it("il «+» dopo aver scritto parte dal numero scritto", async () => {
    // Si scrive 30, non si conferma, si clicca «+»: il numero giusto è 31.
    // Uscire dalla casella conferma il 30, e il clic parte da lì.
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    pannello.digita("30");
    pannello.esci();
    pannello.piu();

    assert.deepEqual(pannello.chiamate, [30, 31]);
    assert.equal(scritta.baseFontSize, 31);
    pannello.smonta();
  });

  it("il numero mostrato segue quello che arriva da fuori", async () => {
    // Si seleziona un'altra casella, o l'adattamento ha stretto la scritta: il
    // pannello deve mostrare il corpo vero, non l'ultima cosa scritta a mano.
    const { canvas, scritta } = banco();
    const pannello = await montaPannello(canvas, scritta);

    pannello.daFuori(52);
    assert.equal(pannello.valoreMostrato(), "52");

    // E anche se una bozza era rimasta a metà.
    pannello.digita("7");
    pannello.daFuori(19);
    assert.equal(pannello.valoreMostrato(), "19");
    assert.deepEqual(pannello.chiamate, []);
    pannello.smonta();
  });
});
