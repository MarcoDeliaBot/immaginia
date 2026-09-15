import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  creaContestoPlugin,
  eseguiPlugin,
  ErroreScopePlugin,
  type HostPlugin,
} from "../src/features/editor/plugins/plugin-runtime";
import type { PermessiPlugin } from "../src/features/editor/plugins/plugin-permessi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 9-A2: L'ISOLAMENTO D'ESECUZIONE DEI PLUGIN.
//
// I tre confini, ciascuno con la sua controprova:
//   1. la scrittura senza scope arriva all'host? NO — il guard ferma prima;
//   2. la rete fuori dalle rotte dichiarate? NO — il fetch sorvegliato non
//      parte;
//   3. lo stato dell'editor dal contesto? NON C'È — e il contesto è
//      congelato: sostituire i gesti fallisce.
//
// ⚠️ Onestà (stessa parola del sorgente): nel regno corrente i globali
// restano raggiungibili da codice ostile — l'ultimo test lo PRETENDE
// esplicito, così l'elenco onesto della ricevuta nasce dalle prove stesse
// e non da una promessa.
// ─────────────────────────────────────────────────────────────────────────────

const contatore = {
  letture: 0,
  scrittureCanvas: 0,
  scrittureProgetto: 0,
  superfici: [] as string[],
};

const hostFresco = (): HostPlugin => {
  contatore.letture = 0;
  contatore.scrittureCanvas = 0;
  contatore.scrittureProgetto = 0;
  contatore.superfici = [];
  return {
    leggiCanvas: () => {
      contatore.letture += 1;
      return { oggetti: [] };
    },
    leggiProgetto: () => {
      contatore.letture += 1;
      return { nome: "progetto" };
    },
    scriviCanvas: () => {
      contatore.scrittureCanvas += 1;
    },
    scriviProgetto: () => {
      contatore.scrittureProgetto += 1;
    },
    apriSuperficie: (superficie) => {
      contatore.superfici.push(superficie);
    },
  };
};

const storageFinto = () => {
  const mappa = new Map<string, string>();
  return {
    getItem: (k: string) => mappa.get(k) ?? null,
    setItem: (k: string, v: string) => void mappa.set(k, v),
  } as Pick<Storage, "getItem" | "setItem">;
};

const contestoCon = (
  permessi: PermessiPlugin,
  host = hostFresco(),
  rete: (url: string) => Promise<Response> = async () => new Response("{}", { status: 200 }),
) => creaContestoPlugin("plugin-prova", permessi, host, rete, storageFinto());

describe("plugin A2 — il confine di scrittura", () => {
  it("un plugin senza write:canvas tenta la scrittura: fallisce e l'host non è toccato", () => {
    const host = hostFresco();
    const contesto = contestoCon({ scopes: ["read:canvas"] }, host);
    assert.throws(
      () => contesto.scrivi("canvas", { x: 1 }),
      (e: unknown) =>
        e instanceof ErroreScopePlugin && /write:canvas/.test((e as ErroreScopePlugin).message),
    );
    assert.equal(contatore.scrittureCanvas, 0, "l'esecutore non è mai stato chiamato");
  });

  it("CONTROLLO POSITIVO: con write:canvas il gesto passa e l'host riceve", () => {
    const host = hostFresco();
    const contesto = contestoCon({ scopes: ["read:canvas", "write:canvas"] }, host);
    contesto.scrivi("canvas", { x: 1 });
    assert.equal(contatore.scrittureCanvas, 1);
  });

  it("la lettura senza read:project fallisce allo stesso modo", () => {
    const contesto = contestoCon({ scopes: ["read:canvas"] });
    assert.throws(() => contesto.leggi("project"), ErroreScopePlugin);
  });
});

describe("plugin A2 — il confine di rete", () => {
  const rotte: PermessiPlugin = {
    scopes: ["network"],
    rotte: ["https://api.esempio.com/"],
  };

  it("un URL fuori dalle rotte dichiarate fallisce e il fetch non parte", async () => {
    let fetchChiamato = 0;
    const contesto = contestoCon(rotte, hostFresco(), async () => {
      fetchChiamato += 1;
      return new Response("{}", { status: 200 });
    });
    await assert.rejects(
      () => contesto.rete("https://altro.esempio.net/ruba"),
      ErroreScopePlugin,
    );
    assert.equal(fetchChiamato, 0, "il fetch sorvegliato non è partito");
  });

  it("CONTROLLO POSITIVO: un URL dentro le rotte passa", async () => {
    let fetchChiamato = 0;
    const contesto = contestoCon(rotte, hostFresco(), async () => {
      fetchChiamato += 1;
      return new Response("{}", { status: 200 });
    });
    await contesto.rete("https://api.esempio.com/stili");
    assert.equal(fetchChiamato, 1);
  });

  it("senza la scope network nemmeno l'URL dichiarato passa", async () => {
    const contesto = contestoCon(
      { scopes: ["read:canvas"] },
      hostFresco(),
      async () => new Response("{}", { status: 200 }),
    );
    await assert.rejects(() => contesto.rete("https://api.esempio.com/stili"), ErroreScopePlugin);
  });
});

describe("plugin A2 — il confine dello stato dell'editor", () => {
  it("il contesto non espone editor, canvas, fabric né finestra", () => {
    const contesto = contestoCon({ scopes: ["read:canvas", "write:canvas", "ui:panel"] });
    const chiavi = Object.keys(contesto);
    for (const vietata of ["editor", "canvas", "fabric", "window", "globalThis", "__ed", "host"]) {
      assert.ok(!chiavi.includes(vietata), `chiave vietata esposta: ${vietata}`);
    }
  });

  it("il contesto è congelato: sostituire un gesto fallisce e l'originale resta", () => {
    const contesto = contestoCon({ scopes: ["write:canvas"] });
    assert.ok(Object.isFrozen(contesto));
    assert.throws(() => {
      "use strict";
      (contesto as unknown as { scrivi: unknown }).scrivi = () => undefined;
    });
    assert.doesNotThrow(() => contesto.scrivi("canvas", {}));
  });

  it("un plugin eseguito col solo contesto non raggiunge lo stato dell'editor", () => {
    const contesto = contestoCon({ scopes: ["read:canvas", "write:canvas"] });
    const esito = eseguiPlugin(contesto, (c) => {
      const tentativi = [
        (c as unknown as { editor?: unknown }).editor,
        (c as unknown as { canvas?: unknown }).canvas,
        (c as unknown as { __ed?: unknown }).__ed,
        (c as unknown as { host?: unknown }).host,
      ];
      return tentativi.every((t) => t === undefined);
    });
    assert.equal(esito, true, "nessuna via dal contesto all'editor");
  });

  it("il percorso ufficiale funziona: dal solo contesto la lettura dichiarata arriva all'host", () => {
    const host = hostFresco();
    const contesto = contestoCon({ scopes: ["read:canvas"] }, host);
    const esito = eseguiPlugin(contesto, (c) => c.leggi("canvas"));
    assert.deepEqual(esito, { oggetti: [] });
    assert.equal(contatore.letture, 1);
  });
});
