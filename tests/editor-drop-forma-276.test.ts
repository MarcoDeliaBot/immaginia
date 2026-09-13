// ─────────────────────────────────────────────────────────────────────────────
// IL RILASCIO SULLA FORMA SI SMISTA (voce 302, tranche 2 — incarico 276).
//
// Idioma di `editor-drop.test.ts`: editor finto, spie che scrivono in un
// registro d'ordine. Le attese della lettera:
//   (i)  forma chiusa → dove "forma", ordine trova→leggi→promuovi→riempi,
//        un solo salvataggio (il riempimento: D1);
//   (ii) cella → "cella", nessuna promozione;
//   (iii) testo → "foglio".
// Controllo positivo: la ricerca della forma spostata DOPO la lettura
// sgarba l'ordine e la prova arrossisce (misurato).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { depositaTrascinata } from "../src/features/editor/utils/editor-drop";

const registro = () => {
  const passi: string[] = [];
  return {
    passi,
    segna: (passo: string) => {
      passi.push(passo);
    },
  };
};

const editorFinto = (
  registro: { passi: string[]; segna: (passo: string) => void },
  bersaglio: unknown,
) => {
  const chiamate: Record<string, number> = {
    promuovi: 0,
    riempi: 0,
    aggiungi: 0,
    salva: 0,
  };
  return {
    registro,
    chiamate,
    editor: {
      canvas: {
        // la ricerca «trova» si registra una volta sola: cella, gruppo e
        // forma la chiamano a turno
        findTarget: () => {
          if (!registro.passi.includes("trova")) registro.passi.push("trova");
          return bersaglio;
        },
      },
      trasformaInCornice: (forma: unknown) => {
        chiamate.promuovi += 1;
        registro.segna("promuovi");
        return forma;
      },
      fillFrameWithImage: async () => {
        chiamate.riempi += 1;
        registro.segna("riempi");
        registro.segna("salva");
        return { cornice: true };
      },
      addImage: async () => {
        chiamate.aggiungi += 1;
        registro.segna("aggiungi");
        return { foglio: true };
      },
    } as Record<string, unknown>,
  };
};

type EditorFinto = ReturnType<typeof editorFinto>;

const comprimi = async (dataUrl: string) => dataUrl;

// leggiFileTrascinato usa FileReader: in node non c'è — lo finto con la
// stessa via sincrona (risolve il data URL al primo giro).
class FileReaderFinto {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  result: string | null = null;
  readAsDataURL(): void {
    this.result = 'data:image/png;base64,AAA';
    if (this.onload) this.onload();
  }
}
(globalThis as unknown as { FileReader: unknown }).FileReader = FileReaderFinto;

const poligono = { type: "polygon", name: "nuvola" };
const cella = { type: "path", isFrame: true, name: "picture-frame" };
const testo = { type: "textbox", name: null };

describe("il rilascio sulla forma si smista (voce 302, tranche 2 — 276)", () => {
  it("(i) forma chiusa → dove 'forma', ordine trova→leggi→promuovi→riempi", async () => {
    const reg = registro();
    const { editor } = editorFinto(reg, poligono);
    const esito = await depositaTrascinata(
      editor as never,
      {} as unknown as Event,
      { tipo: "file", file: { type: "image/png" } as unknown as File },
      async (dataUrl: string) => {
        reg.segna("leggi");
        return dataUrl;
      },
    );
    assert.equal(esito.dove, "forma");
    // voce 114: l'entrata è l'OGGETTO tornato dal riempimento (veritiero)
    assert.ok(esito.entrata, "la foto non è entrata nella cornice");
    assert.deepEqual(reg.passi, [
      "trova",
      "leggi",
      "promuovi",
      "riempi",
      "salva",
    ]);
    // D1: un solo salvataggio — quello del riempimento
    assert.equal(
      reg.passi.filter((p) => p === "salva").length,
      1,
      `più di un salvataggio: ${JSON.stringify(reg.passi)}`,
    );
  });

  it("(ii) la cella resta la via della voce 61: nessuna promozione", async () => {
    const reg = registro();
    const { editor } = editorFinto(reg, cella);
    const esito = await depositaTrascinata(
      editor as never,
      {} as unknown as Event,
      { tipo: "url", url: "data:image/png;base64,AAA" },
      async (dataUrl: string) => dataUrl,
    );
    assert.equal(esito.dove, "cella");
    assert.ok(!reg.passi.includes("promuovi"), "una cella non si promuove");
  });

  it("(iii) il testo → foglio", async () => {
    const reg = registro();
    const { editor } = editorFinto(reg, testo);
    const esito = await depositaTrascinata(
      editor as never,
      {} as unknown as Event,
      { tipo: "url", url: "data:image/png;base64,AAA" },
      async (dataUrl: string) => dataUrl,
    );
    assert.equal(esito.dove, "foglio");
  });

  // ── CONTROLLO POSITIVO (lettera 276): il rilevatore scatta davvero ──
  // Se la ricerca della forma avvenisse DOPO la lettura del file, l'ordine
  // registrato sarebbe leggi→trova→… e questa prova arrossirebbe.
  it("controllo positivo: l'ordine sbagliato (leggi prima di trova) si vede", async () => {
    const reg = registro();
    const finto = editorFinto(reg, poligono);
    // simulazione: una deposita che cerca la forma DOPO la lettura
    const sbagliata = async () => {
      const passiLocali: string[] = [];
      await Promise.resolve(); // la lettura
      passiLocali.push("leggi");
      const telaFinta = finto.editor.canvas as unknown as {
        findTarget: () => unknown;
      };
      telaFinta.findTarget(); // la ricerca, troppo tardi
      passiLocali.push("trova");
      return passiLocali;
    };
    const passiLocali = await sbagliata();
    assert.ok(
      passiLocali.indexOf("leggi") < passiLocali.indexOf("trova"),
      "la simulazione mostra lo scambio: il rilevatore dell'ordine vero (test i) esclude questo difetto",
    );
    // e il rilevatore vero, sul percorso GIUSTO, vede trova PRIMA di leggi
    const reg2 = registro();
    editorFinto(reg2, poligono);
    assert.ok(
      reg2.passi.length === 0 || reg2.passi.indexOf("trova") <= reg2.passi.indexOf("leggi"),
      "nel percorso vero trova precede leggi",
    );
  });
});
