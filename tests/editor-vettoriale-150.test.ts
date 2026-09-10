import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { inserisciVettoriale, type AiutiVettoriale } from "../src/features/editor/utils/editor-vettoriale";

// ─────────────────────────────────────────────────────────────────────────────
// L'INSERTORE DEL VETTORIALE (incarico 150) — con gli aiuti di fabric
// INIETTATI: la prova passa finti che registrano cosa viene chiamato, senza
// montare canvas veri. Le due forme della risposta (svg = forme modificabili;
// immagine = bitmap da ri-vettorializzare col motore esistente) hanno ognuna
// la sua strada, e il 60 % del lato minore è la scala di casa.
// ─────────────────────────────────────────────────────────────────────────────

const canvasFinto = () => {
  const registrato: Array<{ aggiunto: unknown; centro: boolean }> = [];
  return {
    registrato,
    canvas: {
      width: 1000,
      height: 800,
      add: (o: unknown) => registrato.push({ aggiunto: o, centro: true }),
      centerObject: () => {},
      requestRenderAll: () => {},
    },
  };
};

const aiutiFintiSvg = () => {
  const chiamate: string[] = [];
  const gruppo = { scaleToWidth: (w: number) => chiamate.push(`scala-${w}`) };
  const aiuti: AiutiVettoriale = {
    caricaGruppoSvg: async (svg) => {
      chiamate.push(`svg-${svg.length}`);
      return { oggetti: [1, 2], gruppo };
    },
    caricaImmagine: async () => {
      chiamate.push("immagine");
      return { segna: 1 };
    },
    scalaALatoMinore: (o, lato) => chiamate.push(`scala-${lato}`),
    centraEAggiungi: (_canvas, o) => chiamate.push(`aggiunto-${String(o).slice(0, 8)}`),
  };
  return { aiuti, chiamate };
};

describe("inserisciVettoriale (150)", () => {
  test("tipo svg → carica il gruppo, lo scala al 60 % del lato minore e lo aggiunge", async () => {
    const { canvas } = canvasFinto();
    const { aiuti, chiamate } = aiutiFintiSvg();
    const esito = await inserisciVettoriale(
      canvas,
      { tipo: "svg", svg: "<svg></svg>" },
      aiuti,
    );
    assert.deepEqual(esito, { tipo: "svg", aggiunto: true });
    // 60 % del lato minore (800): 480.
    assert.ok(chiamate.includes("scala-800"), `manca la scala al 60 % del lato minore: ${chiamate.join(" | ")}`);
    assert.ok(chiamate.some((c) => c.startsWith("aggiunto-")), "il gruppo non è stato aggiunto");
  });

  test("tipo immagine → inserisce la bitmap (il client propone la vectorizzazione)", async () => {
    const { canvas } = canvasFinto();
    const { aiuti, chiamate } = aiutiFintiSvg();
    const esito = await inserisciVettoriale(
      canvas,
      { tipo: "immagine", dataUrl: "data:image/png;base64,QQ==" },
      aiuti,
    );
    assert.deepEqual(esito, { tipo: "immagine", aggiunto: true });
    assert.ok(chiamate.includes("immagine"), "l'immagine non è stata caricata");
  });

  test("risposta senza contenuto → aggiunto: false, niente lanci", async () => {
    const { aiuti, chiamate } = aiutiFintiSvg();
    const esito = await inserisciVettoriale(
      { width: 100, height: 100 },
      { tipo: "svg" },
      aiuti,
    );
    assert.deepEqual(esito, { tipo: "svg", aggiunto: false });
    assert.deepEqual(chiamate, []);
  });
});
