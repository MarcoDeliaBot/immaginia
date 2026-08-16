// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE B (voce 131): un fallimento della conservazione SENZA ricevuta
// (nessun AUTH_SECRET) non e piu' muto. Si dice «generata ma non salvata», ma
// il pulsante di riprova compare solo con una ricevuta firmata.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import {
  mostraAvvisoTenuta,
  mostraRiprovaTenuta,
  tenutaDaConservazione,
} from "../src/lib/tenuta-immagini-client";

describe("B — la decisione: avviso sempre sui fallimenti, pulsante solo con ricevuta", () => {
  it("fallita CON ricevuta: avviso si, riprova si", () => {
    const t = tenutaDaConservazione({ stato: "fallita", motivo: "spazio-non-risponde", ricevuta: "R" });
    assert.deepEqual(t, { fase: "da-riprovare", ricevuta: "R" });
    assert.equal(mostraAvvisoTenuta(t), true);
    assert.equal(mostraRiprovaTenuta(t), true);
  });

  it("fallita SENZA ricevuta: avviso si, riprova NO", () => {
    const t = tenutaDaConservazione({ stato: "fallita", motivo: "imprevisto" });
    assert.deepEqual(t, { fase: "non-salvata" });
    assert.equal(mostraAvvisoTenuta(t), true, "generata ma non salvata: si DEVE dire");
    assert.equal(mostraRiprovaTenuta(t), false, "senza ricevuta non c'e' niente da mandare");
  });

  it("non-prevista / non-autorizzata / campo assente: muto", () => {
    for (const c of [{ stato: "non-prevista" }, { stato: "non-autorizzata" }, undefined, null, {}]) {
      const t = tenutaDaConservazione(c);
      assert.deepEqual(t, { fase: "muta" });
      assert.equal(mostraAvvisoTenuta(t), false);
      assert.equal(mostraRiprovaTenuta(t), false);
    }
  });
});

// ── A11Y: l'avviso e' ANNUNCIATO su ENTRAMBE le superfici, e legato al caso
//    fallita-senza-ricevuta. Si legge il sorgente per non dover montare i due
//    componenti (fabric, next/image, react-query) in una prova unitaria.
describe("B — l'avviso persistente e' annunciato su entrambe le superfici", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const leggi = (rel: string): string => readFileSync(root + rel, "utf8");
  const casi = [
    {
      file: "src/app/(marketing)/genera-immagini/genera-client.tsx",
      testid: "genera-tenuta-avviso",
      gate: "mostraAvvisoTenuta",
    },
    {
      file: "src/features/editor/components/ai-sidebar.tsx",
      testid: "ai-tenuta-avviso",
      gate: "nonSalvata",
    },
  ] as const;
  for (const { file, testid, gate } of casi) {
    it(`${file}: l'avviso ha role="alert" e aria-live`, () => {
      const src = leggi(file);
      const i = src.indexOf(`data-testid="${testid}"`);
      assert.ok(i >= 0, `manca l'avviso ${testid}`);
      const finestra = src.slice(i, i + 220);
      assert.ok(/role="alert"/.test(finestra), 'l\'avviso non e\' annunciato (role="alert")');
      assert.ok(/aria-live=/.test(finestra), "l'avviso non ha aria-live");
    });
    it(`${file}: l'avviso e' legato anche al caso fallita-senza-ricevuta (${gate})`, () => {
      assert.ok(leggi(file).includes(gate), `l'avviso non e' legato al caso senza ricevuta (${gate})`);
    });
  }
});
