import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  eseguiTransizionePagina,
  type TransizionePaginaDeps,
} from "../src/features/editor/utils/carica-pagina";

// ------------------------------------------------------------
// IL CAMBIO PAGINA, PROVATO DETERMINISTICO (voce 95, sotto-fase budget).
//
// `eseguiTransizionePagina` e' l'orchestrazione estratta da use-editor. Il
// caricatore vero e' il confine differito (`carica-async`), ma qui si inietta un
// `carica` finto per provare SENZA browser le tre garanzie che l'audit pretende:
//  1. un JSON MALFORMATO ritorna false e NON tocca la tela ne' arma la
//     transizione (niente pagina in bianco, niente pageTransitionRef appeso);
//  2. con dati validi si PARSA prima di svuotare, poi si arma/discard/clear e al
//     SUCCESSO `finish` viene chiamato ESATTAMENTE una volta;
//  3. se il caricamento FALLISCE, `finish` NON viene mai chiamato (mai una pagina
//     vuota salvata) e `pageTransitionRef` torna a false.
// ------------------------------------------------------------

// Tela finta: registra l'ordine delle mutazioni e offre un "clip" gia'
// dimensionato, cosi' i normalizzatori del successo (ensureWorkspace / sfondo /
// forme) girano davvero ma restano no-op deterministici.
const finta = () => {
  const log: string[] = [];
  const clip = { name: "clip", width: 900, height: 1200, type: "rect" };
  const canvas = {
    discardActiveObject: () => { log.push("discard"); },
    clear: () => { log.push("clear"); },
    getObjects: () => [clip],
    remove: () => {},
    renderAll: () => {},
    requestRenderAll: () => {},
  } as unknown as TransizionePaginaDeps["canvas"];
  return { log, canvas };
};

const base = (over: Partial<TransizionePaginaDeps>): TransizionePaginaDeps => {
  const { canvas } = finta();
  return {
    canvas,
    json: "",
    w: 900,
    h: 1200,
    pageTransitionRef: { current: false },
    finish: () => {},
    ...over,
  };
};

describe("carica-pagina: eseguiTransizionePagina (RUNTIME)", () => {
  it("1. JSON malformato -> false, tela e pageTransitionRef INTATTI", () => {
    const { canvas, log } = finta();
    const ref = { current: false };
    let finishN = 0;
    const ok = eseguiTransizionePagina(
      base({
        canvas,
        json: "{ questo non e' json valido",
        pageTransitionRef: ref,
        finish: () => { finishN += 1; },
        carica: async () => { throw new Error("il carica NON deve essere raggiunto"); },
      }),
    );
    assert.equal(ok, false, "ritorna false su JSON malformato");
    assert.equal(ref.current, false, "la transizione NON viene armata");
    assert.deepEqual(log, [], "la tela non viene toccata (nessun discard/clear)");
    assert.equal(finishN, 0, "niente finish");
  });

  it("2. dati validi -> parse, poi discard+clear, e finish() UNA volta al successo", async () => {
    const { canvas, log } = finta();
    const ref = { current: false };
    let finishN = 0;
    let jsonCaricato: unknown = null;
    const ok = eseguiTransizionePagina(
      base({
        canvas,
        json: JSON.stringify({ version: "5", objects: [] }),
        pageTransitionRef: ref,
        finish: () => { finishN += 1; },
        carica: async (_c, json, ganci) => {
          jsonCaricato = json;
          await ganci.suSuccesso();
        },
      }),
    );
    assert.equal(ok, true);
    assert.equal(ref.current, true, "la transizione e' armata");
    assert.deepEqual(log, ["discard", "clear"], "discard+clear avvengono DOPO il parse");
    assert.ok(jsonCaricato && typeof jsonCaricato === "object", "il JSON e' stato parsato prima del carica");
    await Promise.resolve();
    assert.equal(finishN, 1, "finish esattamente una volta al successo");
  });

  it("3. carica FALLISCE -> niente finish (mai pagina vuota), pageTransition rilasciata", async () => {
    const { canvas } = finta();
    const ref = { current: false };
    let finishN = 0;
    const ok = eseguiTransizionePagina(
      base({
        canvas,
        json: JSON.stringify({ version: "5", objects: [] }),
        pageTransitionRef: ref,
        finish: () => { finishN += 1; },
        carica: async (_c, _json, ganci) => { await ganci.suErrore?.(new Error("boom")); },
      }),
    );
    assert.equal(ok, true, "la transizione e' partita");
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(finishN, 0, "finish NON deve essere chiamato su fallimento");
    assert.equal(ref.current, false, "pageTransition rilasciata a false");
  });

  it("2b. la stessa `finish` iniettata NON viene chiamata due volte su un solo successo", async () => {
    const { canvas } = finta();
    let finishN = 0;
    eseguiTransizionePagina(
      base({
        canvas,
        json: JSON.stringify({ version: "5", objects: [] }),
        finish: () => { finishN += 1; },
        carica: async (_c, _json, ganci) => { await ganci.suSuccesso(); },
      }),
    );
    await Promise.resolve();
    assert.equal(finishN, 1);
  });

  it("4. il carica RIFIUTA senza invocare alcun hook (import del confine fallito) -> pageTransition rilasciata, niente finish", async () => {
    // ⚠️ Percorso scoperto trovato dall'audit: se `import(carica-async)` fallisce,
    // il caricamento rifiuta PRIMA che `suErrore` possa scattare. Un `.catch`
    // che ingoia lascerebbe `pageTransitionRef` appeso (tela svuotata, autosave
    // sospeso). Qui il carica rifiuta direttamente, senza toccare i ganci.
    const { canvas } = finta();
    const ref = { current: false };
    let finishN = 0;
    eseguiTransizionePagina(
      base({
        canvas,
        json: JSON.stringify({ version: "5", objects: [] }),
        pageTransitionRef: ref,
        finish: () => { finishN += 1; },
        carica: () => Promise.reject(new Error("import(carica-async) fallito")),
      }),
    );
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(finishN, 0, "niente finish su import fallito");
    assert.equal(ref.current, false, "pageTransition rilasciata anche senza alcun hook invocato");
  });

  it("5. il carica invoca suErrore E POI rifiuta (come il confine reale): reset e log UNA sola volta", async () => {
    // caricaEProsegui vero: chiama `suErrore` e poi RILANCIA l'errore originale.
    // Il gestore condiviso deve restare idempotente: un solo log, un solo reset.
    const { canvas } = finta();
    const ref = { current: false };
    let finishN = 0;
    const errori: unknown[][] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { errori.push(a); };
    try {
      eseguiTransizionePagina(
        base({
          canvas,
          json: JSON.stringify({ version: "5", objects: [] }),
          pageTransitionRef: ref,
          finish: () => { finishN += 1; },
          carica: async (_c, _json, ganci) => {
            await ganci.suErrore?.(new Error("boom"));
            throw new Error("boom"); // come caricaEProsegui che rilancia la causa vera
          },
        }),
      );
      await new Promise((r) => setTimeout(r, 0));
    } finally {
      console.error = orig;
    }
    assert.equal(finishN, 0, "niente finish");
    assert.equal(ref.current, false, "pageTransition rilasciata");
    assert.equal(errori.length, 1, "il fallimento e' loggato UNA sola volta (idempotente)");
  });
});
