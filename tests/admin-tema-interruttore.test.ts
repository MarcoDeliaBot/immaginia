import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import * as React from "react";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react-dom/test-utils";

import { InterruttoreTema } from "@/app/admin/admin-tema";

// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DEL TEMA DELLA CONSOLE, MONTATO DAVVERO (29/8)
//
// Marco: «il pulsante è solo uno, non tre pulsanti» — la pillola-cielo che
// al clic passa alla scelta successiva (chiaro → scuro → automatico →
// chiaro), come l'interruttore animato che ha indicato come modello.
//
// ── CHE COSA MISURA QUESTO FILE ──
// Le cose che il CSS non può riparare: che il comando sia UNO (non il gruppo
// di radio che c'era prima), che il clic giri davvero la scelta del sito,
// che il nome accessibile sia fisso (non dipendente dallo stato: sarebbe il
// lampo dell'idratazione) e che i ganci di classe per il foglio ci siano.
// Che cosa NON misura: quale scena sia visibile — quella la dipinge il CSS
// leggendo `:root[data-scelta-tema]`, e in jsdom non c'è foglio di stile.
// La guarda `e2e/smoke-tema.mjs` (sezione 13) su una pagina vera.
// ─────────────────────────────────────────────────────────────────────────────

(globalThis as unknown as { React: unknown }).React = React;

let dom: JSDOM;
let contenitore: HTMLElement;
let radice: Root;

const globali = globalThis as unknown as Record<string, unknown>;

before(() => {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/" });
  const f = dom.window as unknown as Record<string, unknown>;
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
      matches: query.includes("dark") ? false : false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  // La scelta ricordata dall'account (il fornitore la legge al via): qui
  // nessuna, quindi il comando parte da «sistema».
  dom.window.localStorage.clear();
});

after(() => {
  globali.IS_REACT_ACT_ENVIRONMENT = false;
});

const monta = () => {
  contenitore = dom.window.document.createElement("div");
  dom.window.document.body.append(contenitore);
  radice = createRoot(contenitore);
  act(() => {
    radice.render(createElement(InterruttoreTema));
  });
};

const smonta = () => {
  act(() => radice.unmount());
  contenitore.remove();
};

const interruttore = () =>
  contenitore.querySelector<HTMLButtonElement>("button.adm-interruttore")!;

const clicca = (elemento: HTMLElement) =>
  act(() => {
    elemento.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

const sceltaCorrente = () =>
  dom.window.document.documentElement.getAttribute("data-scelta-tema");

describe("l'interruttore del tema della console", () => {
  it("è UN pulsante solo, e non è più un gruppo di radio", () => {
    monta();
    assert.equal(contenitore.querySelectorAll("button.adm-interruttore").length, 1);
    assert.equal(contenitore.querySelectorAll('[role="radio"]').length, 0);
    assert.equal(contenitore.querySelectorAll('[role="radiogroup"]').length, 0);
    smonta();
  });

  it("il nome accessibile è FISSO: non dipende dallo stato, non lampeggia", () => {
    // Un'etichetta dipendente dallo stato richiederebbe React informato prima
    // dell'idratazione: è il lampo che la console non deve più fare.
    monta();
    assert.equal(
      interruttore().getAttribute("aria-label"),
      "Cambia aspetto: chiaro, scuro o automatico",
    );
    smonta();
  });

  it("il clic gira la scelta: chiaro → scuro → automatico → chiaro", () => {
    monta();
    // Dal predefinito «sistema»: due clic portano a giorno, il terzo a notte —
    // il giro lo scrive il motore sulla radice, ed è quello che la pagina vede.
    assert.equal(sceltaCorrente(), "sistema");
    clicca(interruttore());
    assert.equal(sceltaCorrente(), "giorno", "sistema → giorno");
    clicca(interruttore());
    assert.equal(sceltaCorrente(), "notte", "giorno → notte");
    clicca(interruttore());
    assert.equal(sceltaCorrente(), "sistema", "notte → sistema: il giro si chiude");
    clicca(interruttore());
    assert.equal(sceltaCorrente(), "giorno", "e riparte");
    // La scelta è anche ricordata: è la memoria che il ricaricamento rilegge.
    assert.equal(dom.window.localStorage.getItem("immaginia.tema"), "giorno");
    smonta();
  });

  it("porta i ganci per il foglio: due cieli, stelle, nuvole e manopola", () => {
    monta();
    const q = (selettore: string) => contenitore.querySelectorAll(selettore).length;
    assert.equal(q(".adm-interruttore-cielo-giorno"), 1, "cielo giorno");
    assert.equal(q(".adm-interruttore-cielo-notte"), 1, "cielo notte");
    assert.equal(q(".adm-interruttore-stelle"), 1, "stelle");
    assert.equal(q(".adm-interruttore-nuvole"), 1, "nuvole");
    assert.equal(q(".adm-interruttore-manopola"), 1, "manopola");
    // La «A» dell'automatico NON è nel DOM: è contenuto generato dal CSS
    // (::before della manopola) — disegno puro, e nessun testo invisibile
    // che diventi un punto cieco per le sonde di contrasto.
    assert.equal(contenitore.textContent?.trim(), "", "la scena non porta testo");
    // La scena è decorazione: il nome del comando non deve essere letto due
    // volte dagli screen reader.
    for (const s of contenitore.querySelectorAll("[aria-hidden]")) {
      assert.equal(s.getAttribute("aria-hidden"), "true");
    }
    smonta();
  });

  it("annuncia lo stato corrente in un nodo descritto, che il CSS riscrive", () => {
    monta();
    const stato = contenitore.querySelector<HTMLElement>("#adm-interruttore-stato");
    assert.ok(stato, "manca il nodo dello stato");
    assert.equal(
      interruttore().getAttribute("aria-describedby"),
      "adm-interruttore-stato",
      "il comando deve puntare al nodo che dice lo stato",
    );
    smonta();
  });
});
