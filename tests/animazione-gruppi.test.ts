import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  haAnimazioneVera,
  idDi,
  raccogliBersagli,
  type NodoAnimabile,
} from "../src/features/editor/utils/animation-gruppi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 239 — CHI SI ANIMA dentro un albero di gruppi.
//
// La regola del movimento composto: un oggetto di cima si anima se ha
// identità; un figlio si anima SOLO se ha identità E un'animazione vera —
// i figli fermi non ereditano per sbaglio il moto del gruppo, che hanno già
// di natura. Qui la regola si verifica per intero senza canvas.
// ─────────────────────────────────────────────────────────────────────────────

const nodo = (soprascritti: Partial<NodoAnimabile> = {}): NodoAnimabile => ({
  ...soprascritti,
});

const gruppo = (figli: NodoAnimabile[], soprascritti: Partial<NodoAnimabile> = {}): NodoAnimabile => ({
  getObjects: () => figli,
  ...soprascritti,
});

import type { ObjectAnimation } from "../src/features/editor/utils/animation";

const ANIM_VIVA = (id: string): ObjectAnimation => ({
  objectId: id,
  entry: "dissolvenza",
  exit: "nessuna",
  loop: "nessuno",
  delay: 0,
  duration: 1,
});

describe("animazioni dei gruppi (#239): chi si anima", () => {
  it("un oggetto di cima con identità si anima, senza identità no", () => {
    const bersagli = raccogliBersagli([
      nodo({ objectId: "obj_a" }),
      nodo({}),
      nodo({ objectId: "  " }),
    ]);
    assert.deepEqual(
      bersagli.map((b) => b.objectId),
      ["obj_a"],
    );
    assert.equal(bersagli[0].figlio, false);
  });

  it("un figlio si anima SOLO con identità E animazione vera", () => {
    const bersagli = raccogliBersagli([
      gruppo([
        nodo({ objectId: "obj_vivo", anim: ANIM_VIVA("x") }),
        nodo({ objectId: "obj_fermo" }),
        nodo({ anim: ANIM_VIVA("x") }),
        nodo({}),
      ]),
    ]);
    assert.deepEqual(
      bersagli.filter((b) => b.figlio).map((b) => b.objectId),
      ["obj_vivo"],
      "il figlio fermo resta fermo: il moto del gruppo lo hanno già di natura",
    );
  });

  it("il gruppo senza `anim` propria si anima comunque, il figlio fermo no", () => {
    const bersagli = raccogliBersagli([
      gruppo([nodo({ objectId: "obj_fermo" })], { objectId: "obj_gruppo" }),
    ]);
    // Il gruppo è un bersaglio (applica senza anim lo rimette a riposo);
    // il figlio senza anim non lo è affatto: è già trasportato dal gruppo.
    assert.deepEqual(bersagli.map((b) => b.objectId), ["obj_gruppo"]);
  });

  it("gruppi dentro gruppi: la passeggiata è ricorsiva", () => {
    const bersagli = raccogliBersagli([
      gruppo(
        [gruppo([nodo({ objectId: "obj_nipote", anim: ANIM_VIVA("x") })], { objectId: "obj_figlio" })],
        { objectId: "obj_cima" },
      ),
    ]);
    // obj_figlio (gruppo intermedio senza anim propria) NON è un bersaglio:
    // è trasportato da obj_cima, e obj_nipote dentro di lui cammina comunque.
    assert.deepEqual(
      bersagli.map((b) => b.objectId),
      ["obj_cima", "obj_nipote"],
    );
    assert.deepEqual(bersagli.map((b) => b.figlio), [false, true]);
  });

  it("il filtro `escludi` ferma gli oggetti di cima ma NON scende nei gruppi", () => {
    const bersagli = raccogliBersagli(
      [
        nodo({ objectId: "obj_clip", name: "clip" }),
        gruppo([nodo({ objectId: "obj_dentro", anim: ANIM_VIVA("x") })], {
          objectId: "obj_gruppoclip",
          name: "clip",
        }),
      ],
      { escludi: (o) => o.name === "clip" },
    );
    assert.ok(!bersagli.some((b) => b.objectId === "obj_clip"), "la clip di cima resta fuori");
    assert.ok(
      bersagli.some((b) => b.objectId === "obj_dentro"),
      "un figlio animato dentro un gruppo va animato comunque",
    );
  });

  it("un'animazione vera ha almeno un moto; le tre voci a «nessuna» non ne sono", () => {
    assert.ok(haAnimazioneVera(ANIM_VIVA("x")), "l'entrata è un moto");
    assert.ok(haAnimazioneVera({ ...ANIM_VIVA("x"), entry: "nessuna", loop: "pulsa" }));
    assert.ok(!haAnimazioneVera({ ...ANIM_VIVA("x"), entry: "nessuna", loop: "nessuno" }));
    assert.ok(!haAnimazioneVera(undefined));
  });

  it("idDi respinge i valori sporchi", () => {
    assert.equal(idDi({ objectId: "obj_x" }), "obj_x");
    assert.equal(idDi({ objectId: "  " }), null);
    assert.equal(idDi({ objectId: 42 }), null);
    assert.equal(idDi({}), null);
  });

  it("un gruppo senza getObjects né children non fa cadere la passeggiata", () => {
    const bersagli = raccogliBersagli([gruppo([], { objectId: "obj_vuoto" })]);
    assert.deepEqual(bersagli.map((b) => b.objectId), ["obj_vuoto"]);
  });
});
