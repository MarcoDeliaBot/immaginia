import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import * as React from "react";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react-dom/test-utils";

import { SelettoreTema, type EtichetteTema } from "@/components/tema/selettore-tema";
import { useTema } from "@/components/tema/fornitore-tema";
import type { SceltaTema } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// IL COMANDO A TRE VIE, MONTATO DAVVERO (voce 132)
//
// ── PERCHÉ QUESTO FILE MONTA REACT E NON LEGGE IL SORGENTE ──
// «Il comando è accessibile» non è una domanda a cui una ricerca testuale possa
// rispondere. `role="radio"` scritto nel file non dice che `aria-checked` segua
// la scelta; `onKeyDown` scritto nel file non dice che la freccia sinistra da
// «Giorno» arrivi a «Sistema» invece che a `-1`. Qui il componente viene
// montato in un documento vero, e i tasti e i clic sono eventi veri che
// attraversano il sistema di eventi di React.
//
// ── ⚠️ PERCHÉ È UN `.ts` CON `createElement` E NON UN `.tsx` CON JSX ──
// Le prove unitarie girano con `tsx --test tests/*.test.ts`: un `.tsx` in
// questa cartella NON verrebbe raccolto dal glob, cioè sarebbe una prova che
// non gira e che quindi non fallisce mai. È lo stesso difetto dei diciannove
// file trovati in `e2e/` il 27/7. Meglio JSX in meno che una prova finta.
//
// ── ⚠️ IL LIMITE, DETTO ──
// I 44px del bersaglio di tocco qui si leggono come CLASSI, non come pixel:
// senza un browser Tailwind non ha prodotto nessun CSS e `getComputedStyle` non
// avrebbe niente da misurare. È dichiarato dove capita, e resta una misura da
// fare in browser.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ `tsconfig.json` dichiara `jsx: "preserve"`: Next si occupa lui della
// trasformazione, con il runtime automatico, e per questo i componenti non
// importano React. Fuori da Next il transpilatore delle prove usa invece il
// runtime classico e cerca `React.createElement`, che non troverebbe. Lo si
// mette a disposizione qui: è una nota della PROVA, non del prodotto, e la
// configurazione del progetto resta intatta. Stessa riga, e stessa ragione, di
// `tests/pagine-collegate.test.ts`.
(globalThis as unknown as { React: unknown }).React = React;

const ETICHETTE: EtichetteTema = {
  // ⚠️ Parole inventate apposta, e non «Giorno»/«Notte». Se il componente
  // scrivesse di suo un'etichetta italiana o inglese, queste prove passerebbero
  // lo stesso e nessuno se ne accorgerebbe: con parole che non esistono in
  // nessuna lingua, un testo scritto a mano dentro il componente salta fuori.
  gruppo: "GRUPPO-PROVA",
  giorno: "VOCE-GIORNO",
  notte: "VOCE-NOTTE",
  sistema: "VOCE-SISTEMA",
};

let dom: JSDOM;
let contenitore: HTMLElement;
let radice: Root;
let sistemaScuro = false;
const ascoltatoriSistema = new Set<(e: { matches: boolean }) => void>();

const globali = globalThis as unknown as Record<string, unknown>;

before(() => {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/" });
  const f = dom.window as unknown as Record<string, unknown>;
  // ⚠️ `Object.defineProperty` e non un'assegnazione: in Node 22
  // `globalThis.navigator` esiste già ed è di sola lettura, quindi
  // `globalThis.navigator = …` LANCIA. Con l'assegnazione il gancio moriva e
  // ogni prova di questo file usciva come «cancellata dal genitore» — un rosso
  // che non parla del componente.
  for (const nome of [
    "window",
    "document",
    "navigator",
    "HTMLElement",
    "Element",
    "Node",
    "Event",
    "KeyboardEvent",
    "MouseEvent",
    "getComputedStyle",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ]) {
    Object.defineProperty(globali, nome, {
      value: nome === "window" ? dom.window : f[nome],
      configurable: true,
      writable: true,
    });
  }
  globali.IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(dom.window, "matchMedia", {
    value: (query: string) => ({
      media: query,
      get matches() {
        return query.includes("dark") ? sistemaScuro : false;
      },
      addEventListener: (_t: string, a: (e: { matches: boolean }) => void) =>
        ascoltatoriSistema.add(a),
      removeEventListener: (_t: string, a: (e: { matches: boolean }) => void) =>
        ascoltatoriSistema.delete(a),
    }),
  });
});

after(() => {
  globali.IS_REACT_ACT_ENVIRONMENT = false;
});

/** Il sistema operativo cambia modalità, e lo dice a chi ascolta. */
const ilSistemaPassaA = (scuro: boolean) => {
  sistemaScuro = scuro;
  act(() => {
    for (const a of [...ascoltatoriSistema]) a({ matches: scuro });
  });
};

const monta = (elemento: React.ReactElement) => {
  contenitore = dom.window.document.createElement("div");
  dom.window.document.body.append(contenitore);
  radice = createRoot(contenitore);
  act(() => {
    radice.render(elemento);
  });
};

const smonta = () => {
  act(() => radice.unmount());
  contenitore.remove();
};

const voci = () => [...contenitore.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
const voce = (scelta: SceltaTema) =>
  contenitore.querySelector<HTMLButtonElement>(`[data-scelta="${scelta}"]`)!;

// ⚠️ I costruttori GLOBALI, non `dom.window.MouseEvent`: sono gli stessi
// oggetti — il gancio `before` ci ha messo sopra quelli di jsdom — ma passando
// dal globale TypeScript li conosce, mentre attraverso la finestra di jsdom
// arriverebbero come `unknown` (la dichiarazione minima in `tipi-jsdom.d.ts`
// non li elenca, e non deve: elencarli sarebbe riscrivere lib.dom).
// `bubbles: true` non è decorativo: React 18 ascolta gli eventi sulla radice
// del contenitore, quindi un evento che non risale non arriva a nessun gestore.
const clicca = (elemento: HTMLElement) =>
  act(() => {
    elemento.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

const premi = (elemento: HTMLElement, key: string) =>
  act(() => {
    elemento.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });

// ─────────────────────────────────────────────────────────────────────────────

describe("che cosa annuncia il comando", () => {
  it("è un gruppo di tre alternative, non tre pulsanti", () => {
    monta(createElement(SelettoreTema, { valore: "sistema", onCambia: () => {}, etichette: ETICHETTE }));
    const gruppo = contenitore.querySelector('[role="radiogroup"]');
    assert.ok(gruppo, "manca il gruppo");
    assert.equal(gruppo.getAttribute("aria-label"), "GRUPPO-PROVA");
    assert.equal(voci().length, 3);
    smonta();
  });

  it("le etichette visibili vengono TUTTE dalle proprietà", () => {
    monta(createElement(SelettoreTema, { valore: "giorno", onCambia: () => {}, etichette: ETICHETTE }));
    // `textContent` e non `innerText`: `innerText` legge il CSS (maiuscole
    // finte comprese) e qui il CSS non c'è.
    assert.deepEqual(
      voci().map((v) => v.textContent),
      ["VOCE-GIORNO", "VOCE-NOTTE", "VOCE-SISTEMA"],
    );
    smonta();
  });

  it("lo stato scelto è nell'ARIA, non solo nel colore", () => {
    for (const scelta of ["giorno", "notte", "sistema"] as const) {
      monta(createElement(SelettoreTema, { valore: scelta, onCambia: () => {}, etichette: ETICHETTE }));
      assert.deepEqual(
        voci().map((v) => v.getAttribute("aria-checked")),
        ["giorno", "notte", "sistema"].map((s) => String(s === scelta)),
        `con «${scelta}» scelto`,
      );
      smonta();
    }
  });

  it("con Tab si entra una volta sola, sulla voce scelta", () => {
    monta(createElement(SelettoreTema, { valore: "notte", onCambia: () => {}, etichette: ETICHETTE }));
    assert.deepEqual(
      voci().map((v) => v.tabIndex),
      [-1, 0, -1],
      "il tabindex mobile non c'è: il Tab si fermerebbe tre volte",
    );
    smonta();
  });

  it("dichiara il bersaglio di tocco da 44px (misura di CLASSI, non di pixel)", () => {
    monta(createElement(SelettoreTema, { valore: "giorno", onCambia: () => {}, etichette: ETICHETTE }));
    for (const v of voci()) {
      assert.match(v.className, /min-h-\[44px\]/);
      assert.match(v.className, /min-w-\[44px\]/);
    }
    smonta();
  });

  it("il fuoco è visibile e le animazioni si spengono su richiesta", () => {
    monta(createElement(SelettoreTema, { valore: "giorno", onCambia: () => {}, etichette: ETICHETTE }));
    assert.match(voci()[0].className, /focus-visible:ring-2/);
    assert.match(voci()[0].className, /motion-reduce:transition-none/);
    smonta();
  });
});

describe("scegliere con il mouse", () => {
  it("tutte e tre le vie sono raggiungibili", () => {
    const visti: SceltaTema[] = [];
    monta(
      createElement(SelettoreTema, {
        valore: "sistema",
        onCambia: (s: SceltaTema) => visti.push(s),
        etichette: ETICHETTE,
      }),
    );
    clicca(voce("giorno"));
    clicca(voce("notte"));
    clicca(voce("sistema"));
    assert.deepEqual(visti, ["giorno", "notte", "sistema"]);
    smonta();
  });
});

describe("scegliere con la tastiera", () => {
  const conFrecce = (partenza: SceltaTema, tasto: string) => {
    let ultima: SceltaTema | null = null;
    monta(
      createElement(SelettoreTema, {
        valore: partenza,
        onCambia: (s: SceltaTema) => {
          ultima = s;
        },
        etichette: ETICHETTE,
      }),
    );
    premi(voce(partenza), tasto);
    smonta();
    return ultima;
  };

  it("le frecce avanti scorrono le vie", () => {
    assert.equal(conFrecce("giorno", "ArrowRight"), "notte");
    assert.equal(conFrecce("notte", "ArrowDown"), "sistema");
  });

  it("le frecce indietro scorrono al contrario", () => {
    assert.equal(conFrecce("notte", "ArrowLeft"), "giorno");
    assert.equal(conFrecce("sistema", "ArrowUp"), "notte");
  });

  it("il giro si chiude in tutti e due i versi", () => {
    // ⚠️ Il caso che il resto negativo sbaglia: da «Giorno» indietro si deve
    // arrivare a «Sistema», non a `undefined`.
    assert.equal(conFrecce("giorno", "ArrowLeft"), "sistema");
    assert.equal(conFrecce("sistema", "ArrowRight"), "giorno");
  });

  it("Inizio e Fine saltano ai due capi", () => {
    assert.equal(conFrecce("notte", "Home"), "giorno");
    assert.equal(conFrecce("giorno", "End"), "sistema");
  });

  it("Spazio e Invio scelgono la voce sotto il fuoco", () => {
    assert.equal(conFrecce("notte", " "), "notte");
    assert.equal(conFrecce("sistema", "Enter"), "sistema");
  });

  it("il fuoco segue la freccia, altrimenti il giro successivo riparte da dove non sei", () => {
    let valore: SceltaTema = "giorno";
    const Prova = () =>
      createElement(SelettoreTema, {
        valore,
        onCambia: (s: SceltaTema) => {
          valore = s;
          act(() => radice.render(createElement(Prova)));
        },
        etichette: ETICHETTE,
      });
    monta(createElement(Prova));
    premi(voce("giorno"), "ArrowRight");
    assert.equal(dom.window.document.activeElement, voce("notte"), "il fuoco non ha seguito");
    smonta();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// L'INTEGRAZIONE CHE CONTA: tornare a «Sistema» riaccende l'automatismo.
// ─────────────────────────────────────────────────────────────────────────────
describe("collegato al tema vero", () => {
  /** Un guscio minimo: il comando pilotato da `useTema`, come lo monterà una pagina. */
  const Collegato = () => {
    const { scelta, imposta } = useTema();
    return createElement(SelettoreTema, {
      valore: scelta,
      onCambia: imposta,
      etichette: ETICHETTE,
    });
  };

  it("scelgo Notte con il sistema chiaro, e la pagina va al buio", () => {
    sistemaScuro = false;
    monta(createElement(Collegato));
    clicca(voce("notte"));
    assert.equal(dom.window.document.documentElement.getAttribute("data-tema"), "notte");
    smonta();
  });

  it("torno a Sistema e la pagina prende SUBITO il colore del sistema", () => {
    sistemaScuro = false;
    monta(createElement(Collegato));
    clicca(voce("notte"));
    assert.equal(dom.window.document.documentElement.getAttribute("data-tema"), "notte");

    clicca(voce("sistema"));
    assert.equal(
      dom.window.document.documentElement.getAttribute("data-tema"),
      "giorno",
      "tornando a Sistema la pagina è rimasta sull'ultimo colore scelto a mano",
    );
    smonta();
  });

  it("e da lì l'automatismo è VIVO: il sistema passa al buio e la pagina lo segue", () => {
    sistemaScuro = false;
    monta(createElement(Collegato));
    clicca(voce("sistema"));
    assert.equal(dom.window.document.documentElement.getAttribute("data-tema"), "giorno");

    ilSistemaPassaA(true);

    assert.equal(
      dom.window.document.documentElement.getAttribute("data-tema"),
      "notte",
      "l'automatismo non si è riacceso tornando a Sistema",
    );
    assert.equal(
      voce("sistema").getAttribute("aria-checked"),
      "true",
      "la scelta non deve diventare «notte»: resta «sistema»",
    );
    smonta();
  });

  it("scelta esplicita: il sistema cambia e la pagina NON si muove", () => {
    sistemaScuro = false;
    monta(createElement(Collegato));
    clicca(voce("giorno"));

    ilSistemaPassaA(true);

    assert.equal(dom.window.document.documentElement.getAttribute("data-tema"), "giorno");
    smonta();
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("chi dipinge lo stato «scelto»", () => {
  // ⚠️ PERCHÉ QUESTA DISTINZIONE ESISTE. Nella barra della console il comando
  // è nell'HTML della PRIMA risposta, e React lo idrata con l'istantanea del
  // server — che non sa quale tema è stato scelto. Con le classi di React la
  // voce evidenziata sarebbe quella sbagliata per un fotogramma a ogni
  // caricamento: lo stesso lampo che la voce 132 toglie dalla pagina, in
  // piccolo e proprio sul comando che dovrebbe governarlo. Con `pittura="css"`
  // il colore lo mette il foglio ospite leggendo `:root[data-scelta-tema]`, che
  // lo script d'avvio ha già scritto prima del primo disegno.

  it("di suo («tailwind») la voce scelta porta le classi del progetto", () => {
    monta(
      createElement(SelettoreTema, {
        valore: "notte",
        onCambia: () => {},
        etichette: ETICHETTE,
      }),
    );
    assert.match(voce("notte").className, /bg-primary/);
    assert.doesNotMatch(voce("giorno").className, /bg-primary/);
    smonta();
  });

  it("con «css» NESSUNA voce porta classi di colore: le mette il foglio ospite", () => {
    monta(
      createElement(SelettoreTema, {
        valore: "notte",
        onCambia: () => {},
        etichette: ETICHETTE,
        pittura: "css",
      }),
    );
    for (const v of voci()) {
      assert.doesNotMatch(
        v.className,
        /bg-|text-|hover:|ring-/,
        `una classe di colore da React qui rimetterebbe il lampo: «${v.className}»`,
      );
    }
    smonta();
  });

  it("ma il gancio per il foglio e lo stato ACCESSIBILE restano, in tutti e due i modi", () => {
    for (const pittura of ["tailwind", "css"] as const) {
      monta(
        createElement(SelettoreTema, {
          valore: "notte",
          onCambia: () => {},
          etichette: ETICHETTE,
          pittura,
        }),
      );
      // La classe-gancio: è per il CSS, e non è un testo tradotto — quindi non
      // si rompe cambiando lingua (27/7).
      assert.ok(
        voci().every((v) => v.classList.contains("sel-tema-voce")),
        `manca il gancio con pittura=${pittura}`,
      );
      // `aria-checked` è di React sempre: si assesta all'idratazione e nessuno
      // lo «vede» lampeggiare.
      assert.equal(voce("notte").getAttribute("aria-checked"), "true", `aria con ${pittura}`);
      assert.equal(voce("giorno").getAttribute("aria-checked"), "false", `aria con ${pittura}`);
      smonta();
    }
  });
});

describe("la variante a scena (29/8: sole, luna e «A» al posto delle parole)", () => {
  // Marco ha chiesto voci iconiche disegnate — e non le icone a tratto del
  // primo tentativo. Qui si verificano le cose che il CSS NON può riparare:
  // il nome accessibile, l'assenza del testo visibile e i ganci di classe su
  // cui il foglio della console disegna. Che il sole sia bello lo dice il
  // browser, non jsdom.

  it("il nome accessibile resta la parola, spostata in aria-label e title", () => {
    monta(
      createElement(SelettoreTema, {
        valore: "giorno",
        onCambia: () => {},
        etichette: ETICHETTE,
        variante: "scena",
      }),
    );
    for (const scelta of ["giorno", "notte", "sistema"] as const) {
      const v = voce(scelta);
      assert.equal(v.getAttribute("aria-label"), ETICHETTE[scelta], `aria di ${scelta}`);
      assert.equal(v.getAttribute("title"), ETICHETTE[scelta], `title di ${scelta}`);
    }
    smonta();
  });

  it("il testo visibile NON c'è più: le voci contengono solo la scena, nascosta agli screen reader", () => {
    monta(
      createElement(SelettoreTema, {
        valore: "giorno",
        onCambia: () => {},
        etichette: ETICHETTE,
        variante: "scena",
      }),
    );
    // Le parole inventate (VOCE-GIORNO…) non devono ricomparire da nessuna
    // parte: se riappariscono, qualcuno ha rimesso il testo accanto al cielo.
    assert.ok(
      !contenitore.textContent?.includes("VOCE-"),
      "una parola delle etichette è tornata visibile nel DOM della scena",
    );
    // Ogni voce contiene esattamente una scena, e la scena è decorazione:
    // il nome arriva da `aria-label`, e leggerlo due volte confonderebbe.
    const scene = contenitore.querySelectorAll(".sel-tema-scena");
    assert.equal(scene.length, 3);
    for (const s of scene) assert.equal(s.getAttribute("aria-hidden"), "true");
    smonta();
  });

  it("ogni cielo porta i suoi elementi: sole e nuvole, luna e stelle, la «A»", () => {
    monta(
      createElement(SelettoreTema, {
        valore: "sistema",
        onCambia: () => {},
        etichette: ETICHETTE,
        variante: "scena",
      }),
    );
    assert.ok(voce("giorno").querySelector(".sel-scena-sole"), "manca il sole");
    assert.equal(voce("giorno").querySelectorAll(".sel-scena-nuvola").length, 2, "nuvole");
    assert.ok(voce("notte").querySelector(".sel-scena-luna"), "manca la luna");
    assert.ok(voce("notte").querySelector(".sel-scena-stelle"), "mancano le stelle");
    // La «A» è l'unico contenuto testuale, ed è voluto (richiesta di Marco).
    assert.equal(voce("sistema").querySelector(".sel-scena-auto")?.textContent, "A");
    smonta();
  });

  it("il comportamento da gruppo NON cambia: clic e frecce scelgono come prima", () => {
    const prese: string[] = [];
    monta(
      createElement(SelettoreTema, {
        valore: "giorno",
        onCambia: (scelta) => prese.push(scelta),
        etichette: ETICHETTE,
        variante: "scena",
      }),
    );
    clicca(voce("notte"));
    premi(voce("notte"), "ArrowRight");
    assert.deepEqual(prese, ["notte", "sistema"], "la scena non deve toccare il comportamento");
    smonta();
  });
});
