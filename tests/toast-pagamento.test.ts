// ─────────────────────────────────────────────────────────────────────────────
// INCARICO TOAST PAGAMENTO — LA DECISIONE, PROVATA.
//
// Giallo per chi è in ritardo, rosso per chi ha perso il piano, silenzio per
// chi è in regola E per chi non ha mai avuto un piano (il gratuito non è
// «scaduto»: è gratis). E tutto tace dopo la prima volta della sessione.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decidiToast } from "../src/features/subscriptions/components/toast-pagamento";

describe("il toast dello stato del pagamento", () => {
  it("«in-ritardo» produce il toast giallo", () => {
    assert.equal(decidiToast("in-ritardo", "price_pro", false), "in-ritardo");
  });
  it("«scaduto» con un piano alle spalle produce il toast rosso", () => {
    assert.equal(decidiToast("scaduto", "price_pro", false), "scaduto");
  });
  it("«attivo» NON produce niente (silenzio = tutto ok)", () => {
    assert.equal(decidiToast("attivo", "price_pro", false), null);
  });
  it("«scaduto» senza priceId è il GRATUITO, non un piano perso: tace", () => {
    assert.equal(decidiToast("scaduto", undefined, false), null);
    assert.equal(decidiToast("scaduto", "", false), null);
  });
  it("una volta per sessione: già mostrato → più niente", () => {
    assert.equal(decidiToast("in-ritardo", "price_pro", true), null);
    assert.equal(decidiToast("scaduto", "price_pro", true), null);
  });
});
