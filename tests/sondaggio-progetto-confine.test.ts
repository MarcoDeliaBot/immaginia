import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { fabric } from "fabric";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";

// ─────────────────────────────────────────────────────────────────────────────
// IL SONDAGGIO NON CONGELA PIU' GLI OGGETTI (voce 95 ∩ voce 134).
//
// La reidratazione di un'operazione `crea` ricevuta da un collaboratore passava
// dalla primitiva grezza `fabric.util.enlivenObjects`: un'immagine filtrata in
// arrivo ri-eseguiva applyFilters SINCRONO e congelava il canvas (misurato
// 850-1404 ms sul confine della voce 95). Qui si INVOCA il sondaggio vero con
// una tela finta e un fetch finto che consegna un'immagine CON filtri, e si
// SPIA cio' che arriva a Fabric: i filtri devono essere gia' strippati dal
// confine (`enliveniSenzaCongelare`), e ricomparire rivivificati sull'oggetto
// senza calcolo pixel. Se qualcuno ripristina la chiamata grezza, i filtri
// arrivano a Fabric interi e la prova diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));

const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");

const telaFinta = (oggetti: any[]) => {
  const base: any = {
    getObjects: () => oggetti,
    add: (o: any) => { oggetti.push(o); },
    remove: (o: any) => { const i = oggetti.indexOf(o); if (i >= 0) oggetti.splice(i, 1); },
    requestRenderAll: () => {},
    moveTo: () => {},
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

describe("sondaggio-progetto: la reidratazione passa dal confine (INVOCATO davvero)", () => {
  it("un `crea` remoto con immagine filtrata arriva sul canvas SENZA che Fabric veda i filtri", async () => {
    // Un oggetto gia' sul foglio: il riscaldamento finisce al secondo giro.
    const oggetti: any[] = [{ objectId: "obj_locale", toObject: () => ({ type: "rect" }) }];
    const tela = telaFinta(oggetti);

    // L'operazione remota: un'immagine CON una catena di filtri (neutra, cosi'
    // la via leggera basta e la prova non tira dentro worker/kernel).
    const opCrea = {
      id: "op_1", autore: "u2", clock: 1, oggetto: "obj_remoto",
      campo: "crea",
      valore: { type: "image", src: "", filters: [{ type: "Brightness", brightness: 0 }] },
    };

    // La spia: cio' che Fabric riceve davvero. Reidrata con stub sincroni.
    const vistiDaFabric: any[][] = [];
    const originale = (fabric.util as any).enlivenObjects;
    (fabric.util as any).enlivenObjects = (payload: any[], cb: (v: any[]) => void) => {
      vistiDaFabric.push(JSON.parse(JSON.stringify(payload)));
      cb(payload.map((p: any) => ({ ...p, set: () => {}, toObject: () => ({ type: p.type }) })));
    };

    // Il fetch finto: primo giro consegna l'operazione, poi silenzio.
    const fetchOriginale = (globalThis as any).fetch;
    let letture = 0;
    (globalThis as any).fetch = async (_url: string, init?: any) => {
      if (init?.method === "POST") return { ok: true, json: async () => ({ data: {} }) };
      letture += 1;
      return {
        ok: true,
        json: async () => ({
          data: { ops: letture === 1 ? [opCrea] : [], cursore: letture, presenti: [], me: "u1" },
        }),
      };
    };

    let stacca: (() => void) | null = null;
    try {
      stacca = attaccaSondaggio(tela as any, "prog_1", { intervalloMs: 5 });
      for (let i = 0; i < 40 && !oggetti.some((o) => o.objectId === "obj_remoto"); i++) await tick();
    } finally {
      stacca?.();
      (fabric.util as any).enlivenObjects = originale;
      (globalThis as any).fetch = fetchOriginale;
    }

    const nato = oggetti.find((o) => o.objectId === "obj_remoto");
    assert.ok(nato, "l'oggetto remoto deve materializzarsi sul canvas (l'instradamento non ha rotto il sondaggio)");
    assert.ok(vistiDaFabric.length >= 1, "la reidratazione deve essere passata da Fabric (via il confine)");
    for (const payload of vistiDaFabric) {
      for (const o of payload) {
        assert.ok(
          !Array.isArray(o.filters) || o.filters.length === 0,
          "Fabric NON deve mai vedere i filtri: e' l'applyFilters sincrono che congelava",
        );
      }
    }
    // Fedelta' di serializzazione: la catena ricompare sull'oggetto vivo,
    // rivivificata dal confine, senza calcolo pixel.
    assert.equal(nato.filters?.length, 1, "la catena di filtri deve ricomparire sull'oggetto vivo");
  });

  it("il sorgente del sondaggio non tocca piu' la primitiva grezza", () => {
    const src = senzaCommenti(
      readFileSync(new URL("../src/features/editor/utils/sondaggio-progetto.ts", import.meta.url), "utf8"),
    );
    assert.doesNotMatch(src, /enlivenObjects\s*\(/, "niente primitiva grezza nel sondaggio");
    assert.match(src, /enliveniSenzaCongelare/, "la reidratazione deve passare dal confine (voce 95)");
  });
});
