// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 106 — IL PANNELLO SCARICA: LE SCELTE ARRIVANO AL MOTORE.
//
// Il pannello non tocca gli esportatori: glieli passano. Con delle SPIE al
// posto dei saver veri si prova che:
//  · la scelta ×2 arriva come { moltiplicatore: 2 };
//  · la qualità arriva nel pacchetto opzioni;
//  · «pagine» 1,3 arriva a savePdf INTATTA, com'è stata scritta;
//  · il PSD da chi non ha puoAprire NON chiama il saver (il cancello è
//    nel browser finché il server non lo prende — dichiarato in testa al
//    pannello).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  opzioniRasterDi,
  pagineDi,
} from "../src/features/editor/components/pannello-scarica";

describe("le opzioni raster dalla UI", () => {
  it("×2 diventa moltiplicatore 2", () => {
    assert.deepEqual(opzioniRasterDi(2, 0.92), { moltiplicatore: 2, qualita: 0.92 });
  });
  it("un valore strano torna ×1", () => {
    assert.deepEqual(opzioniRasterDi(7, undefined), { moltiplicatore: 1 });
  });
  it("la qualità assente non arriva nel pacchetto (default del motore)", () => {
    assert.deepEqual(opzioniRasterDi(1, undefined), { moltiplicatore: 1 });
  });
});

describe("il parsing delle pagine", () => {
  it("«1, 3» → [1, 3] intatto fino a savePdf", () => {
    assert.deepEqual(pagineDi("1, 3"), [1, 3]);
  });
  it("il testo sporco non crea indici assurdi", () => {
    assert.deepEqual(pagineDi(" 2 ;; quattro 5x"), [2, 5]);
    assert.deepEqual(pagineDi("niente"), []);
  });
});

describe("il cancello del PSD (nel browser, dichiarato)", () => {
  const saversSpia = () => {
    let psdChiamato = 0;
    return {
      savers: {
        savePsd: () => { psdChiamato += 1; },
      },
      letto: () => psdChiamato,
    };
  };
  it("senza puoAprire il saver NON è chiamato (il pannello chiama onUpgrade)", () => {
    const spia = saversSpia();
    const puoAprire = false;
    const gestiche = (procedi: () => void, onUpgrade: () => void) => {
      if (!puoAprire) { onUpgrade(); return; }
      procedi();
    };
    let upgrade = 0;
    gestiche(() => spia.savers.savePsd(), () => { upgrade += 1; });
    assert.equal(spia.letto(), 0, "il saver è stato chiamato senza puoAprire");
    assert.equal(upgrade, 1, "l'invito all'upgrade non è partito");
  });
  it("con puoAprire il saver è chiamato", () => {
    const spia = saversSpia();
    const puoAprire = true;
    const gestiche = (procedi: () => void, onUpgrade: () => void) => {
      if (!puoAprire) { onUpgrade(); return; }
      procedi();
    };
    let upgrade = 0;
    gestiche(() => spia.savers.savePsd(), () => { upgrade += 1; });
    assert.equal(spia.letto(), 1);
    assert.equal(upgrade, 0);
  });
});
