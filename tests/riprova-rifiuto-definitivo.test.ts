// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE D (voce 131): il client distingue il RIFIUTO DEFINITIVO (400:
// ricevuta scaduta/alterata) dal GUASTO TEMPORANEO (503). Il definitivo toglie
// la riprova (fase 'non-ripetibile') ma NON l'avviso, e non innesca cicli; il
// temporaneo lascia la riprova disponibile.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  creaGestoreRiprove,
  eRifiutoDefinitivo,
  type FaseRiprova,
  type RispostaRiprova,
} from "../src/lib/riprova-tenuta-client";

describe("D — 400 definitivo vs 503 temporaneo", () => {
  it("eRifiutoDefinitivo: 4xx si (tranne 408/429), 5xx e 2xx no", () => {
    assert.equal(eRifiutoDefinitivo(400), true);
    assert.equal(eRifiutoDefinitivo(401), true);
    assert.equal(eRifiutoDefinitivo(410), true);
    assert.equal(eRifiutoDefinitivo(422), true);
    assert.equal(eRifiutoDefinitivo(408), false, "timeout: riprovabile");
    assert.equal(eRifiutoDefinitivo(429), false, "too many requests: riprovabile");
    assert.equal(eRifiutoDefinitivo(500), false);
    assert.equal(eRifiutoDefinitivo(503), false);
    assert.equal(eRifiutoDefinitivo(200), false);
  });

  const raccogliFasi = async (risposta: RispostaRiprova): Promise<FaseRiprova[]> => {
    const fasi: FaseRiprova[] = [];
    const gestore = creaGestoreRiprove({
      invia: async () => risposta,
      aggiorna: (_id, fase) => fasi.push(fase),
    });
    await gestore.riprova("RIC", { ricevuta: "RIC", data: "d", prompt: "p" });
    return fasi;
  };

  it("400: fase 'non-ripetibile' (avviso resta, pulsante via), MAI un ritorno a 'da-riprovare'", async () => {
    const fasi = await raccogliFasi({ ok: false, stato: 400, corpo: { ok: false } });
    assert.deepEqual(fasi, ["in-corso", "non-ripetibile"]);
    assert.ok(!fasi.includes("da-riprovare"), "un rifiuto definitivo non deve ripresentare la riprova (niente loop)");
  });

  it("503: resta 'da-riprovare' — la riprova e' ancora disponibile", async () => {
    const fasi = await raccogliFasi({ ok: false, stato: 503, corpo: { ok: false } });
    assert.deepEqual(fasi, ["in-corso", "da-riprovare"]);
  });

  it("senza stato (compat con chi non lo conosce): ripetibile -> 'da-riprovare'", async () => {
    const fasi = await raccogliFasi({ ok: false, corpo: { ok: false } });
    assert.deepEqual(fasi, ["in-corso", "da-riprovare"]);
  });

  it("200 con ok:true: 'recuperata'", async () => {
    const fasi = await raccogliFasi({ ok: true, stato: 200, corpo: { ok: true } });
    assert.deepEqual(fasi, ["in-corso", "recuperata"]);
  });
});
