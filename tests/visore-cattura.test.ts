// ─────────────────────────────────────────────────────────────────────────────
// LA CATTURA DEL PUNTATORE NEL VISORE (voce 111, 15/8).
//
// ── COSA HA TROVATO IL BROWSER ──
// La prova vera è `e2e/smoke-zoom-immagini.mjs`, che su un browser vero ha dato
// 51 controlli su 52. L'unico rosso: **un clic normale al centro dell'immagine
// chiudeva il visore**, e il bersaglio di quel `click` non era l'immagine ma
// `anteprima-zona`. Il controllo positivo accanto — lo stesso identico clic,
// spostato sui pixel di fondo di fianco all'immagine — chiudeva come deve, che
// è ciò che esclude «il clic non è arrivato».
//
// ── PERCHÉ SUCCEDEVA ──
// `onPointerDown` della zona chiamava `setPointerCapture` SEMPRE, prima che il
// puntatore si fosse mosso di un pixel. Da quel momento la cattura ribersaglia
// sulla zona gli eventi del puntatore e, con loro, il `click` di compatibilità:
// l'`onClick` dell'`<img>` — lo `stopPropagation` che protegge l'immagine — non
// girava mai, `mosso` era falso perché nessuno si era mosso, e l'`onClick`
// della zona chiudeva il visore sotto un clic del tutto normale.
//
// ── COSA PROVA QUESTO FILE, E SOPRATTUTTO COSA NO ──
// Il ribersagliamento è un comportamento del BROWSER: jsdom non lo implementa,
// e nessuna prova qui dentro può dimostrarlo — quella resta la riga rossa dello
// smoke. Qui si prova la CAUSA, cioè il **momento** in cui la cattura viene
// presa, facendo girare i gestori veri del componente vero sotto eventi veri.
// Il rosso di prima e il verde di adesso stanno su quel momento.
// Accanto c'è il resto del contratto — pizzico, rilascio, clic sul fondo, clic
// dopo trascinamento — che era già verde e che la correzione non deve rompere.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { before, describe, it, type TestContext } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
/** ⚠️ La finestra si prende dal documento, NON da `dom.window`. La
 *  dichiarazione in `tests/tipi-jsdom.d.ts` è volutamente minima — tre cose e
 *  basta — e qui ne servirebbero dieci; il documento invece è un `Document`
 *  vero di `lib.dom`, e il suo `defaultView` è la finestra completa e tipata.
 *  Costa una riga e non allarga né la dichiarazione né le dipendenze. */
const finestra = dom.window.document.defaultView;
if (!finestra) throw new Error("jsdom ha creato un documento senza finestra");

/** I globali si POSANO con `defineProperty`: da Node 22 `navigator` esiste già
 *  come proprietà di sola lettura, e un assegnamento diretto muore lì. */
const posa = (nome: string, valore: unknown) =>
  Object.defineProperty(globalThis, nome, {
    value: valore,
    configurable: true,
    writable: true,
  });

posa("window", finestra);
posa("document", finestra.document);
posa("navigator", finestra.navigator);
posa("HTMLElement", finestra.HTMLElement);
posa("Element", finestra.Element);
posa("Node", finestra.Node);
posa("MouseEvent", finestra.MouseEvent);
posa("Event", finestra.Event);

/** Il visore osserva la propria zona per sapere quanto ci sta dentro: jsdom non
 *  ha `ResizeObserver`, e senza questo il componente non monta affatto. */
class OsservatoreFermo implements ResizeObserver {
  constructor(_richiamo: ResizeObserverCallback) {}
  observe(_bersaglio: Element, _opzioni?: ResizeObserverOptions) {}
  unobserve(_bersaglio: Element) {}
  disconnect() {}
}
posa("ResizeObserver", OsservatoreFermo);
finestra.ResizeObserver = OsservatoreFermo;

/** In jsdom ogni riquadro misura zero, e la matematica dello zoom finirebbe su
 *  divisioni per zero. Una misura sola, finta ma plausibile, per tutti. */
finestra.Element.prototype.getBoundingClientRect = () =>
  new finestra.DOMRect(0, 0, 800, 600);

// ── LA CATTURA, RESA VISIBILE ───────────────────────────────────────────────
// jsdom non implementa la cattura del puntatore. Qui NON si finge il suo
// effetto — il ribersagliamento, che solo un browser vero fa — ma si tiene il
// registro di chi la possiede: quanto basta per guardare il momento in cui
// viene presa e quello in cui viene resa, che è tutto ciò che serve.
const possedute = new WeakMap<Element, Set<number>>();
const diario: string[] = [];
const etichetta = (n: Element) =>
  n.getAttribute("data-testid") ?? n.tagName.toLowerCase();

finestra.Element.prototype.setPointerCapture = function (this: Element, id: number) {
  const sue = possedute.get(this) ?? new Set<number>();
  possedute.set(this, sue);
  sue.add(id);
  diario.push(`presa ${etichetta(this)}#${id}`);
};
finestra.Element.prototype.releasePointerCapture = function (this: Element, id: number) {
  possedute.get(this)?.delete(id);
  diario.push(`rilascio ${etichetta(this)}#${id}`);
};
finestra.Element.prototype.hasPointerCapture = function (this: Element, id: number) {
  return possedute.get(this)?.has(id) ?? false;
};

type ModuloVisore = typeof import("../src/features/editor/components/anteprima-grande");
let React: typeof import("react");
let creaRadice: typeof import("react-dom/client").createRoot;
let AnteprimaGrande: ModuloVisore["AnteprimaGrande"];

before(async () => {
  React = await import("react");
  ({ createRoot: creaRadice } = await import("react-dom/client"));
  // ⚠️ `tsx` compila il JSX di questo progetto con il runtime CLASSICO, che
  // cerca un `React` libero nello scope del modulo compilato. Nel browser ce lo
  // mette il bundler di Next; qui va posato a mano, altrimenti il componente
  // esplode con «React is not defined» al primo render.
  posa("React", React);
  posa("IS_REACT_ACT_ENVIRONMENT", true);
  ({ AnteprimaGrande } = await import(
    "../src/features/editor/components/anteprima-grande"
  ));
});

/** Monta un visore vero e restituisce i gesti con cui parlargli. Lo smontaggio
 *  è registrato su `t.after`: se un'asserzione fallisce a metà, il visore non
 *  resta appeso nel documento a confondere la prova successiva. */
const monta = async (t: TestContext) => {
  diario.length = 0;
  let chiusure = 0;
  const ospite = finestra.document.body.appendChild(
    finestra.document.createElement("div"),
  );
  const radice = creaRadice(ospite);
  await React.act(() => {
    radice.render(
      React.createElement(AnteprimaGrande, {
        src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
        larghezza: 1232,
        altezza: 688,
        onChiudi: () => {
          chiusure += 1;
        },
      }),
    );
  });
  t.after(async () => {
    await React.act(() => radice.unmount());
    ospite.remove();
  });

  const trova = (id: string) => {
    const n = finestra.document.querySelector(`[data-testid="${id}"]`);
    assert.ok(n, `il visore non ha montato «${id}»`);
    return n;
  };
  const zona = trova("anteprima-zona");
  const foto = trova("anteprima-grande-foto");

  /** jsdom non ha `PointerEvent`. Un `MouseEvent` con sopra `pointerId` è il
   *  sostituto più piccolo che sia fedele: React legge l'identificativo dal
   *  campo, ed è l'unico campo che questo visore guardi. */
  const gesto = (tipo: string, id: number, x: number, y: number, su: Element) =>
    React.act(() => {
      const e = new finestra.MouseEvent(tipo, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
      });
      Object.defineProperty(e, "pointerId", { value: id });
      Object.defineProperty(e, "pointerType", { value: "mouse" });
      su.dispatchEvent(e);
    });

  return {
    zona,
    foto,
    giu: (id: number, x: number, y: number, su: Element = foto) =>
      gesto("pointerdown", id, x, y, su),
    muovi: (id: number, x: number, y: number, su: Element = foto) =>
      gesto("pointermove", id, x, y, su),
    alza: (id: number, x: number, y: number, su: Element = zona) =>
      gesto("pointerup", id, x, y, su),
    annulla: (id: number, x: number, y: number, su: Element = zona) =>
      gesto("pointercancel", id, x, y, su),
    clic: (x: number, y: number, su: Element) => gesto("click", 1, x, y, su),
    tiene: (id: number) => zona.hasPointerCapture(id),
    chiusure: () => chiusure,
  };
};

describe("il visore ingrandito: quando prende e quando rende il puntatore", () => {
  // ── LE PROVE CHE ERANO ROSSE ──────────────────────────────────────────────
  it("un dito appoggiato e fermo NON fa catturare il puntatore", async (t) => {
    const v = await monta(t);
    await v.giu(1, 400, 300);
    assert.equal(
      v.tiene(1),
      false,
      "la zona ha catturato il puntatore prima che si muovesse: da lì in poi il browser ribersaglia il `click` sulla zona, e un clic sull'immagine chiude il visore",
    );
    assert.deepEqual(diario, [], `nessuna cattura attesa, invece: ${diario.join(", ")}`);
  });

  it("un fremito sotto soglia non arma la cattura, un trascinamento vero sì", async (t) => {
    const v = await monta(t);
    await v.giu(1, 400, 300);
    await v.muovi(1, 401, 301);
    assert.equal(v.tiene(1), false, "due pixel non sono un trascinamento");
    await v.muovi(1, 460, 340);
    assert.equal(
      v.tiene(1),
      true,
      "passata la soglia il trascinamento deve tenersi il puntatore, o uscendo dalla zona si perde per strada",
    );
    assert.deepEqual(diario, ["presa anteprima-zona#1"], "la cattura si chiede una volta sola");
    await v.muovi(1, 900, 700, v.zona);
    assert.deepEqual(
      diario,
      ["presa anteprima-zona#1"],
      "e non si richiede a ogni movimento successivo",
    );
  });

  it("il pointerup e il pointercancel restituiscono la cattura", async (t) => {
    const v = await monta(t);
    await v.giu(1, 400, 300);
    await v.muovi(1, 460, 340);
    assert.equal(v.tiene(1), true, "premessa: il trascinamento tiene il puntatore");
    await v.alza(1, 460, 340);
    assert.equal(v.tiene(1), false, "la cattura è rimasta appesa dopo il pointerup");

    await v.giu(2, 400, 300);
    await v.muovi(2, 460, 340);
    assert.equal(v.tiene(2), true, "premessa: il secondo trascinamento tiene il puntatore");
    await v.annulla(2, 460, 340);
    assert.equal(
      v.tiene(2),
      false,
      "una telefonata in arrivo interrompe il gesto: la cattura non deve sopravvivergli",
    );
    assert.deepEqual(diario, [
      "presa anteprima-zona#1",
      "rilascio anteprima-zona#1",
      "presa anteprima-zona#2",
      "rilascio anteprima-zona#2",
    ]);
  });

  // ── E IL RESTO DEL CONTRATTO, CHE ERA GIÀ VERDE E DEVE RESTARLO ───────────
  it("il pizzico prende subito tutte e due le dita", async (t) => {
    const v = await monta(t);
    await v.giu(1, 400, 300);
    await v.giu(2, 500, 300);
    assert.equal(v.tiene(1), true, "il primo dito del pizzico");
    assert.equal(v.tiene(2), true, "il secondo dito del pizzico");
    await v.alza(1, 400, 300);
    await v.alza(2, 500, 300);
    assert.equal(v.chiusure(), 0, "un pizzico non è un clic e non chiude niente");
  });

  it("un clic sul fondo, senza movimento, chiude il visore", async (t) => {
    const v = await monta(t);
    await v.giu(1, 40, 300, v.zona);
    await v.alza(1, 40, 300, v.zona);
    await v.clic(40, 300, v.zona);
    assert.equal(v.chiusure(), 1, "il fondo attorno all'immagine deve continuare a chiudere");
  });

  it("un clic dopo un trascinamento non chiude il visore", async (t) => {
    const v = await monta(t);
    await v.giu(1, 400, 300);
    await v.muovi(1, 540, 400);
    await v.alza(1, 540, 400);
    await v.clic(540, 400, v.zona);
    assert.equal(v.chiusure(), 0, "spostare l'immagine non è chiedere di chiudere");
  });

  it("un clic sull'immagine non arriva al gestore del fondo", async (t) => {
    // ⚠️ In jsdom questa era verde anche PRIMA della correzione, ed è il punto:
    // qui il `click` arriva sull'`<img>` perché nessuno lo ribersaglia. In un
    // browser vero la cattura lo spostava sulla zona, e questa riga è ciò che
    // lo smoke ha misurato rosso. Vale come regressione, non come diagnosi.
    const v = await monta(t);
    await v.giu(1, 400, 300);
    await v.alza(1, 400, 300, v.foto);
    await v.clic(400, 300, v.foto);
    assert.equal(v.chiusure(), 0, "lo `stopPropagation` sull'immagine deve fermare la chiusura");
  });
});
