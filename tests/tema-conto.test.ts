import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import * as React from "react";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react-dom/test-utils";

import { FornitoreTema, useTema } from "@/components/tema/fornitore-tema";
import { riconciliaTema, URL_TEMA } from "@/lib/tema/conto";
import { CHIAVE_TEMA, type SceltaTema } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCELTA SEGUE ANCHE L'ACCOUNT — PROVATA MONTANDO (voce 132)
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// `lib/tema/conto.ts` era scritto, commentato e completo, e non lo importava
// NESSUNO: la riconciliazione con l'account non avveniva, quindi la scelta
// viveva soltanto in quel browser, su quel computer. Cambiare macchina voleva
// dire ricominciare. Il codice c'era, il comportamento no — ed è esattamente il
// caso in cui una lettura del sorgente direbbe «verde» e la persona vedrebbe
// bianco.
//
// Qui non si legge il sorgente: si monta `FornitoreTema` in un documento vero,
// si risponde alla rete come risponderebbe il server, e si guarda CHE COLORE È
// DIVENTATA la pagina e CHE COSA È PARTITO verso l'account.
//
// ── ⚠️ PERCHÉ È UN `.ts` CON `createElement` E NON UN `.tsx` CON JSX ──
// Le prove girano con `tsx --test tests/*.test.ts`: un `.tsx` non verrebbe
// raccolto dal glob, cioè sarebbe una prova che non gira e non fallisce mai.
// Stessa scelta, e stessa ragione, di `tests/selettore-tema.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ `tsconfig.json` dichiara `jsx: "preserve"`: fuori da Next il transpilatore
// usa il runtime classico e cerca `React.createElement`. Nota della PROVA, non
// del prodotto. Stessa riga di `tests/selettore-tema.test.ts`.
(globalThis as unknown as { React: unknown }).React = React;

let dom: JSDOM;
let contenitore: HTMLElement;
let radice: Root;
let sistemaScuro = false;

/** Ogni richiesta partita verso la rete, nell'ordine. */
let richieste: { url: string; metodo: string; corpo: unknown }[] = [];
/** Come risponde il server alla lettura. `null` = la rete cade. */
let rispostaAccount: { ok: boolean; corpo: unknown } | null = null;

const globali = globalThis as unknown as Record<string, unknown>;

before(() => {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/" });
  const f = dom.window as unknown as Record<string, unknown>;
  // ⚠️ `Object.defineProperty` e non un'assegnazione: in Node 22
  // `globalThis.navigator` è di sola lettura e l'assegnazione LANCIA, uccidendo
  // il gancio e con lui tutte le prove del file.
  for (const nome of [
    "window",
    "document",
    "navigator",
    "HTMLElement",
    "Element",
    "Node",
    "Event",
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
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });

  // Il server, finto ma con le stesse forme di risposta di quello vero.
  Object.defineProperty(dom.window, "fetch", {
    configurable: true,
    writable: true,
    value: (url: string, opzioni?: { method?: string; body?: string }) => {
      richieste.push({
        url,
        metodo: opzioni?.method ?? "GET",
        corpo: opzioni?.body ? JSON.parse(opzioni.body) : undefined,
      });
      if (opzioni?.method === "PUT") return Promise.resolve({ ok: true, json: async () => ({}) });
      if (rispostaAccount === null) return Promise.reject(new Error("rete caduta"));
      return Promise.resolve({
        ok: rispostaAccount.ok,
        json: async () => rispostaAccount!.corpo,
      });
    },
  });
});

after(() => {
  globali.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
  richieste = [];
  rispostaAccount = null;
  sistemaScuro = false;
  dom.window.localStorage.clear();
  // Il cookie si cancella facendolo scadere: `localStorage.clear()` non lo tocca.
  dom.window.document.cookie = `${CHIAVE_TEMA}=; path=/; max-age=0`;
  const radiceDoc = dom.window.document.documentElement;
  radiceDoc.removeAttribute("data-tema");
  radiceDoc.removeAttribute("data-scelta-tema");
  radiceDoc.classList.remove("dark");
  radiceDoc.style.colorScheme = "";
});

/**
 * Monta il fornitore e lascia sfogare le promesse della rete.
 *
 * ⚠️ Il doppio `act` asincrono non è superstizione: la lettura dell'account è
 * una promessa, e la decisione che ne consegue ne accoda un'altra. Con un solo
 * giro si guarderebbe il documento un microtask troppo presto — cioè si
 * misurerebbe il colore PRIMA che la semina sia arrivata, e la prova
 * fallirebbe raccontando una cosa falsa.
 */
const montaFornitore = async (dentro?: React.ReactElement) => {
  contenitore = dom.window.document.createElement("div");
  dom.window.document.body.append(contenitore);
  radice = createRoot(contenitore);
  await act(async () => {
    radice.render(createElement(FornitoreTema, null, dentro));
  });
  await act(async () => {});
};

const smonta = async () => {
  await act(async () => radice.unmount());
  contenitore.remove();
};

/** C'è una sessione, o no: è l'attributo che scrive il layout radice. */
const conAccount = (si: boolean) => {
  dom.window.document.body.dataset.auth = si ? "1" : "0";
};

const temaDelDocumento = () => dom.window.document.documentElement.dataset.tema;
const sceltaDelDocumento = () => dom.window.document.documentElement.dataset.sceltaTema;

/** Un comando qualunque che cambia la scelta, come farebbe il selettore vero. */
const Comando = ({ verso }: { verso: SceltaTema }) => {
  const { imposta } = useTema();
  return createElement("button", {
    type: "button",
    id: "cambia",
    onClick: () => imposta(verso),
  });
};

const clicca = async (elemento: HTMLElement) => {
  await act(async () => {
    elemento.dispatchEvent(new (globali.MouseEvent as typeof MouseEvent)("click", { bubbles: true }));
  });
  await act(async () => {});
};

// ─────────────────────────────────────────────────────────────────────────────

describe("la regola di riconciliazione, pura", () => {
  it("il browser con una scelta esplicita VINCE, e la carica sull'account", () => {
    assert.deepEqual(riconciliaTema("notte", "giorno"), { tipo: "carica", scelta: "notte" });
    assert.deepEqual(riconciliaTema("giorno", null), { tipo: "carica", scelta: "giorno" });
  });

  it("se i due sono già d'accordo non si scrive niente", () => {
    assert.deepEqual(riconciliaTema("notte", "notte"), { tipo: "niente" });
  });

  it("il browser senza scelta viene SEMINATO dall'account", () => {
    assert.deepEqual(riconciliaTema(null, "notte"), { tipo: "semina", scelta: "notte" });
  });

  it("⚠️ «sistema» scelto a mano è una scelta, non un vuoto", () => {
    // È il caso che distingue `leggiSceltaGrezzaDalBrowser` da
    // `leggiSceltaDalBrowser`: chi ha scelto Sistema qui non deve farsi
    // sovrascrivere da un «notte» vecchio salvato su un'altra macchina.
    assert.deepEqual(riconciliaTema("sistema", "notte"), { tipo: "carica", scelta: "sistema" });
  });

  it("senza niente da nessuna delle due parti non succede niente", () => {
    assert.deepEqual(riconciliaTema(null, null), { tipo: "niente" });
  });
});

describe("il tema arriva su una macchina nuova", () => {
  it("SEMINA: browser vergine e account «notte» → la pagina diventa NOTTE", async () => {
    conAccount(true);
    rispostaAccount = { ok: true, corpo: { data: "notte" } };

    await montaFornitore();

    // L'effetto, non l'intenzione: il documento è cambiato colore.
    assert.equal(temaDelDocumento(), "notte", "la pagina doveva passare al buio");
    assert.equal(sceltaDelDocumento(), "notte");
    assert.ok(
      dom.window.document.documentElement.classList.contains("dark"),
      "senza la classe `dark` ogni `dark:` di Tailwind resterebbe muto",
    );
    // E la semina non rimbalza: non si riscrive all'account ciò che viene da lui.
    assert.equal(
      richieste.filter((r) => r.metodo === "PUT").length,
      0,
      "seminando non si deve scrivere niente indietro",
    );
    await smonta();
  });

  it("la scelta seminata viene anche RICORDATA in questo browser", async () => {
    conAccount(true);
    rispostaAccount = { ok: true, corpo: { data: "notte" } };

    await montaFornitore();

    assert.equal(dom.window.localStorage.getItem(CHIAVE_TEMA), "notte");
    assert.match(dom.window.document.cookie, new RegExp(`${CHIAVE_TEMA}=notte`));
    await smonta();
  });
});

describe("la scelta fatta qui sale sull'account", () => {
  it("CARICA: il browser ha «notte», l'account dice «giorno» → vince il browser", async () => {
    conAccount(true);
    dom.window.localStorage.setItem(CHIAVE_TEMA, "notte");
    rispostaAccount = { ok: true, corpo: { data: "giorno" } };

    await montaFornitore();

    assert.equal(temaDelDocumento(), "notte", "il valore vecchio dell'account non deve ribaltare");
    const messe = richieste.filter((r) => r.metodo === "PUT");
    assert.equal(messe.length, 1, "la scelta locale doveva salire sull'account");
    assert.deepEqual(messe[0].corpo, { valore: "notte" });
    assert.equal(messe[0].url, URL_TEMA);
    await smonta();
  });

  it("premere il comando SCRIVE la nuova scelta sull'account", async () => {
    conAccount(true);
    dom.window.localStorage.setItem(CHIAVE_TEMA, "giorno");
    rispostaAccount = { ok: true, corpo: { data: "giorno" } };

    await montaFornitore(createElement(Comando, { verso: "notte" }));
    richieste = [];

    await clicca(contenitore.querySelector<HTMLElement>("#cambia")!);

    assert.equal(temaDelDocumento(), "notte", "il colore deve cambiare nel fotogramma del clic");
    const messe = richieste.filter((r) => r.metodo === "PUT");
    assert.equal(messe.length, 1);
    assert.deepEqual(messe[0].corpo, { valore: "notte" });
    await smonta();
  });
});

describe("da una pagina anonima non si parla con l'account", () => {
  it("⚠️ NESSUNA richiesta parte senza sessione", async () => {
    conAccount(false);
    dom.window.localStorage.setItem(CHIAVE_TEMA, "notte");

    await montaFornitore(createElement(Comando, { verso: "giorno" }));
    await clicca(contenitore.querySelector<HTMLElement>("#cambia")!);

    // È il difetto già pagato dall'editor su `/demo` il 9/8: un 401 a ogni
    // tocco, e un errore in console su una pagina pubblica.
    assert.deepEqual(richieste, [], `partite invece: ${JSON.stringify(richieste)}`);
    // E il tema locale funziona lo stesso: l'account non serve per scegliere.
    assert.equal(temaDelDocumento(), "giorno");
    await smonta();
  });
});

describe("la rete non può rompere il tema", () => {
  it("rete caduta: il tema locale resta quello che era", async () => {
    conAccount(true);
    dom.window.localStorage.setItem(CHIAVE_TEMA, "notte");
    rispostaAccount = null; // la `fetch` rifiuta

    await montaFornitore();

    assert.equal(temaDelDocumento(), "notte", "una rete caduta non deve annullare la scelta");
    await smonta();
  });

  it("401: non si semina niente, e la pagina non resta senza tema", async () => {
    conAccount(true);
    rispostaAccount = { ok: false, corpo: {} };

    await montaFornitore();

    assert.equal(temaDelDocumento(), "giorno", "senza risposta valida vale «sistema», qui chiaro");
    assert.equal(sceltaDelDocumento(), "sistema");
    await smonta();
  });

  it("un valore illeggibile scritto da una versione futura viene ignorato", async () => {
    conAccount(true);
    rispostaAccount = { ok: true, corpo: { data: "seppia" } };

    await montaFornitore();

    assert.equal(sceltaDelDocumento(), "sistema", "«seppia» non è una scelta: si ignora");
    assert.equal(temaDelDocumento(), "giorno");
    await smonta();
  });
});
