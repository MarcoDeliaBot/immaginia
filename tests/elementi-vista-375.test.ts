import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";

import {
  VISTA_ELEMENTI_DEFAULT,
  leggeElementiVista,
  ripulisciScelta,
  salvaElementiVista,
} from "../src/features/editor/hooks/use-elementi-vista";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DEGLI ELEMENTI SI RICORDA (lettera 375 — decisione di Marco 13/9)
//
// La lista semplice è il DEFAULT per chi non ha mai scelto; la vista Canva si
// sceglie dalle Impostazioni e la scelta sopravvive alla ricarica. Quello che
// non si riconosce ripiega sul default — mai su un pannello rotto.
// ─────────────────────────────────────────────────────────────────────────────

/** Esegue `azione` con un browser vero montato nelle variabili globali.
 *  ⚠️ Anche `Event`: il gancio costruisce `new Event(...)` e se resta quello
 *  di Node, `dispatchEvent` di jsdom lo rifiuta come corpo straniero. */
const conIlBrowser = <T>(dom: JSDOM, azione: () => T): T => {
  const globali = globalThis as unknown as Record<string, unknown>;
  const prima = {
    window: globali.window,
    document: globali.document,
    localStorage: globali.localStorage,
    Event: globali.Event,
  };
  globali.window = dom.window;
  globali.document = dom.window.document;
  globali.localStorage = dom.window.localStorage;
  globali.Event = dom.window.Event;
  try {
    return azione();
  } finally {
    globali.window = prima.window;
    globali.document = prima.document;
    globali.localStorage = prima.localStorage;
    globali.Event = prima.Event;
  }
};

const browserNuovo = () =>
  new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/" });

describe("la vista degli elementi (lettera 375)", () => {
  it("il default è «lista» per chi non ha mai scelto", () => {
    assert.equal(VISTA_ELEMENTI_DEFAULT, "canva"); // 14/9: il default torna la vista con le categorie (decisione di Marco)
    conIlBrowser(browserNuovo(), () => {
      assert.equal(leggeElementiVista(), "canva");
    });
  });

  it("la scelta si salva e si rilegge (sopravvive alla ricarica)", () => {
    const dom = browserNuovo();
    conIlBrowser(dom, () => {
      salvaElementiVista("canva");
      assert.equal(leggeElementiVista(), "canva");
      // la memoria è nel browser: un NUOVO `legge` la ritrova (la ricarica)
      assert.equal(dom.window.localStorage.getItem("imm-elementi-vista"), "canva");
    });
    conIlBrowser(dom, () => {
      assert.equal(leggeElementiVista(), "canva");
    });
  });

  it("un valore spazzato ripiega sul default, non su un pannello rotto", () => {
    const dom = browserNuovo();
    conIlBrowser(dom, () => {
      for (const spazzatura of ["pippo", "CANA", "canva ", "", "2", '{"v":"canva"}']) {
        dom.window.localStorage.setItem("imm-elementi-vista", spazzatura);
        assert.equal(leggeElementiVista(), "canva", `«${spazzatura}» doveva ripiegare`);
      }
      // e un localStorage che lancia (navigazione privata) non rompe l'editor
      const get = dom.window.localStorage.getItem.bind(dom.window.localStorage);
      dom.window.localStorage.getItem = () => {
        throw new Error("navigazione privata");
      };
      try {
        assert.equal(leggeElementiVista(), "canva");
      } finally {
        dom.window.localStorage.getItem = get;
      }
    });
  });

  it("l'evento del cambio arriva a chi ascolta: le Impostazioni cambiano il pannello al volo", () => {
    const dom = browserNuovo();
    conIlBrowser(dom, () => {
      let arrivato = 0;
      dom.window.addEventListener("imm-elementi-vista-changed", () => {
        arrivato += 1;
      });
      salvaElementiVista("canva");
      salvaElementiVista("lista");
      assert.equal(arrivato, 2, "due cambi, due eventi — nessuna ricarica");
    });
  });

  it("ciò che arriva dall'account si ripulisce come quello del browser", () => {
    assert.equal(ripulisciScelta("canva"), "canva");
    assert.equal(ripulisciScelta("lista"), "lista");
    for (const spazzatura of [undefined, null, "", "canva2", 42, { v: "canva" }]) {
      assert.equal(ripulisciScelta(spazzatura), "canva");
    }
  });
});
