// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 81 — LO SCATTO DELLE GUIDE NON DEFORMA CIÒ CHE INGRANDISCI.
//
// Marco: «gli elementi si deformano quando li ingrandisci». Misurato: il gesto
// d'angolo in Fabric è proporzionale (canvas.uniformScaling), ma lo snap delle
// guide (aggiunto il 16/7) corretta UN solo asse a ogni scatto → a ogni linea
// agganciata scaleX e scaleY divergevano. La prova ricostruisce il gesto senza
// browser: un canvas finto che registra i listener, un elemento a scala 1.4/1.4,
// un object:scaling con corner "br" e un bordo a 1px dalla linea di scatto.
// Prima della cura: scaleX ≠ scaleY (deformato). Dopo: le due scale restano
// uguali e muovono insieme. I LATI delle forme restano liberi (voluti), le
// FOTO restano proporzionali anche di lato (regola Photoshop 2019).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { test } from "node:test";

import { fabric } from "fabric";

import { initGridGuides } from "../src/features/editor/utils/grid-guides";

const fintoCanvas = (oggetti: fabric.Object[]) => {
  const listener: Record<string, ((e: unknown) => void)[]> = {};
  return {
    on: (nome: string, f: (e: unknown) => void) => {
      (listener[nome] ??= []).push(f);
    },
    off: () => {},
    getObjects: () => oggetti,
    getZoom: () => 1,
    uniformScaling: true,
    uniScaleKey: "shiftKey",
    requestRenderAll: () => {},
    listener,
  } as unknown as fabric.Canvas & { listener: Record<string, ((e: unknown) => void)[]> };
};

const banco = () => {
  const ws = new fabric.Rect({ left: 0, top: 0, width: 800, height: 600 });
  const oggetti: fabric.Object[] = [ws];
  const canvas = fintoCanvas(oggetti);
  const smonta = initGridGuides(canvas, {
    getGrid: () => ({ mode: "squares", size: 50, snap: true, unita: "px", bleedMm: 0 }),
    getSmart: () => true,
    getGuidesLocked: () => true,
    getWorkspace: () => ws,
  });
  return { canvas, oggetti, smonta };
};

const scatto = (canvas: ReturnType<typeof fintoCanvas>, o: fabric.Object, corner: string) => {
  o.setCoords();
  canvas.listener["object:scaling"][0]({ target: o, e: {}, transform: { corner } });
};

test("un gesto d'angolo agganciato dalla guida resta proporzionale (scaleX = scaleY)", () => {
  const { canvas, oggetti, smonta } = banco();
  // bordo destro a 399: a 1px dal centro del foglio (400) → lo scatto parte
  const o = new fabric.Rect({ left: 259, top: 190, width: 100, height: 80 });
  o.set({ scaleX: 1.4, scaleY: 1.4 });
  oggetti.push(o);
  scatto(canvas, o, "br");
  assert.ok(
    Math.abs((o.scaleX ?? 1) - (o.scaleY ?? 1)) < 1e-9,
    `la proporzione è rotta dallo scatto: scaleX=${(o.scaleX ?? 1).toFixed(4)} scaleY=${(o.scaleY ?? 1).toFixed(4)}`,
  );
  assert.ok(Math.abs((o.scaleX ?? 1) - 1.4) > 1e-6, "lo scatto non è partito: la prova non prova niente");
  smonta();
});

test("un lato di una FORMA resta libero: lo snap corregge un solo asse (è voluto)", () => {
  const { canvas, oggetti, smonta } = banco();
  const o = new fabric.Rect({ left: 259, top: 190, width: 100, height: 80 });
  o.set({ scaleX: 1.4, scaleY: 0.9 });
  oggetti.push(o);
  scatto(canvas, o, "mr");
  assert.ok(Math.abs((o.scaleX ?? 1) - 0.9) > 0.001, "precondizione: le due scale dovevano divergere");
  assert.ok(
    Math.abs((o.scaleY ?? 1) - 0.9) < 1e-9,
    `il lato di una forma deve restare libero, invece scaleY è cambiata: ${o.scaleY}`,
  );
  smonta();
});

test("un lato di una FOTO resta proporzionale anche quando aggancia (Photoshop 2019)", () => {
  const { canvas, oggetti, smonta } = banco();
  const o = new fabric.Image("", { width: 100, height: 80 });
  o.set({ left: 259, top: 190, width: 100, height: 80, scaleX: 1.4, scaleY: 1.4 });
  oggetti.push(o);
  scatto(canvas, o, "mr");
  assert.ok(
    Math.abs((o.scaleX ?? 1) - (o.scaleY ?? 1)) < 1e-9,
    `la foto si è deformata di lato: scaleX=${(o.scaleX ?? 1).toFixed(4)} scaleY=${(o.scaleY ?? 1).toFixed(4)}`,
  );
  smonta();
});
