// Prove del lettore dei carichi Stripe (10/8).
//
// Qui un errore non è un difetto di interfaccia: è un abbonato che risulta
// scaduto mentre paga, o un avviso di carta scaduta che non parte mai. E il
// difetto che queste prove chiudono **non dava errore**: `invoice.subscription`
// diventato `undefined` faceva uscire il ramo con 200, e sul cruscotto Stripe
// l'evento risultava consegnato con successo.
//
// ⚠️ Le due forme del carico si scrivono a mano perché su questa macchina non
// esiste nessuna delle due: non c'è una chiave Stripe, e la versione dell'API
// la decide il cruscotto. Un oggetto scritto a mano è l'unico modo di provare
// una versione che non si può chiamare.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chiaviDi,
  dataFinePeriodo,
  finePeriodoDi,
  idAbbonamentoDi,
} from "@/features/subscriptions/stripe-payload";

const FINE = 1_800_000_000; // secondi epoch, una data qualunque nel futuro

describe("l'id dell'abbonamento dentro una fattura", () => {
  it("forma 2024-06-20: sta al primo livello, come stringa", () => {
    assert.equal(idAbbonamentoDi({ subscription: "sub_vecchia" }), "sub_vecchia");
  });

  it("forma 2024-06-20: e può essere un oggetto espanso", () => {
    assert.equal(idAbbonamentoDi({ subscription: { id: "sub_espansa" } }), "sub_espansa");
  });

  it("⚠️ forma 2025-03-31: sta dentro `parent.subscription_details`", () => {
    // È la riga che il codice non sapeva leggere, e il motivo per cui
    // `invoice.payment_succeeded` usciva con 200 senza fare niente.
    assert.equal(
      idAbbonamentoDi({
        parent: { subscription_details: { subscription: "sub_nuova" } },
      }),
      "sub_nuova",
    );
  });

  it("⚠️ e su alcune versioni sta SOLO sulle righe", () => {
    assert.equal(
      idAbbonamentoDi({
        parent: { subscription_details: null },
        lines: {
          data: [
            { parent: { subscription_item_details: { subscription: "sub_riga" } } },
          ],
        },
      }),
      "sub_riga",
    );
  });

  it("una fattura che con un abbonamento non c'entra torna null", () => {
    // Non è un guasto, ed è la ragione per cui questa funzione non alza: chi
    // chiama deve poterlo distinguere da una lettura fallita, e dirlo nel log.
    assert.equal(idAbbonamentoDi({ id: "in_123", billing_reason: "manual" }), null);
    assert.equal(idAbbonamentoDi({}), null);
    assert.equal(idAbbonamentoDi(null), null);
    assert.equal(idAbbonamentoDi(undefined), null);
  });

  it("una stringa vuota non è un id", () => {
    // Un `""` passerebbe un `if (!id)` scritto male e finirebbe in una `WHERE`,
    // dove non troverebbe niente — cioè un aggiornamento silenzioso a vuoto.
    assert.equal(idAbbonamentoDi({ subscription: "" }), null);
    assert.equal(idAbbonamentoDi({ subscription: { id: "" } }), null);
  });
});

describe("la fine del periodo pagato", () => {
  it("forma 2024-06-20: sta sulla sottoscrizione", () => {
    assert.equal(finePeriodoDi({ current_period_end: FINE }), FINE);
  });

  it("⚠️ forma 2025-03-31: sta sull'ELEMENTO", () => {
    assert.equal(
      finePeriodoDi({ items: { data: [{ current_period_end: FINE }] } }),
      FINE,
    );
  });

  it("⚠️ con più elementi vince il più LONTANO", () => {
    // Sbagliarla per difetto vuol dire chiudere fuori qualcuno che ha pagato.
    assert.equal(
      finePeriodoDi({
        items: {
          data: [{ current_period_end: FINE }, { current_period_end: FINE + 86_400 }],
        },
      }),
      FINE + 86_400,
    );
  });

  it("niente da leggere: null, non NaN", () => {
    // È il caso che produceva `new Date(undefined * 1000)` = Invalid Date, che
    // passa i controlli di tipo e alza dentro il driver del database.
    assert.equal(finePeriodoDi({}), null);
    assert.equal(finePeriodoDi({ items: { data: [] } }), null);
    assert.equal(finePeriodoDi(null), null);
    assert.equal(finePeriodoDi({ current_period_end: 0 }), null);
  });

  it("`dataFinePeriodo` non restituisce mai una data invalida", () => {
    const d = dataFinePeriodo({ current_period_end: FINE });
    assert.ok(d instanceof Date && !Number.isNaN(d.getTime()));
    assert.equal(d.getTime(), FINE * 1000);
    assert.equal(dataFinePeriodo({}), null);
    // Controllo positivo: la vecchia strada produceva proprio questo.
    assert.ok(Number.isNaN(new Date((undefined as unknown as number) * 1000).getTime()));
  });
});

describe("la diagnosi che si mette nel log", () => {
  it("dice quali chiavi c'erano davvero", () => {
    // Serve a capire con quale versione dell'API parla l'endpoint, e non si può
    // ricavare dopo: quando l'evento è passato, è passato.
    assert.equal(chiaviDi({ parent: 1, id: 2 }), "id,parent");
    assert.equal(chiaviDi(null), "null");
  });
});

describe("le due forme insieme", () => {
  it("lo stesso lettore legge un carico vecchio e uno nuovo", () => {
    const vecchio = { subscription: "sub_1", current_period_end: FINE };
    const nuovo = {
      parent: { subscription_details: { subscription: "sub_1" } },
      items: { data: [{ current_period_end: FINE }] },
    };
    assert.equal(idAbbonamentoDi(vecchio), idAbbonamentoDi(nuovo));
    assert.equal(finePeriodoDi(vecchio), finePeriodoDi(nuovo));
  });
});
