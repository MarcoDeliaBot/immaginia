import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  clampFocus,
  coverScale,
  frameTransform,
  initialPlacement,
  panPlacement,
  refitPlacement,
  zoomOf,
  zoomPlacement,
  type Box,
  type FramePlacement,
} from "../src/features/editor/utils/frame-fit";

/**
 * L'unica invariante che conta davvero: dentro la cornice non deve MAI
 * comparire un pezzo scoperto. Ogni test qui sotto, alla fine, chiede questo.
 */
const copreTutto = (frame: Box, image: Box, placement: FramePlacement) => {
  const { scale, tx, ty } = frameTransform(frame, image, placement);
  const w = image.width * scale;
  const h = image.height * scale;
  assert.ok(tx <= 1e-9, `bordo sinistro scoperto (tx=${tx})`);
  assert.ok(ty <= 1e-9, `bordo alto scoperto (ty=${ty})`);
  assert.ok(tx + w >= frame.width - 1e-9, `bordo destro scoperto (tx+w=${tx + w})`);
  assert.ok(ty + h >= frame.height - 1e-9, `bordo basso scoperto (ty+h=${ty + h})`);
};

describe("copri tutto, mai un buco", () => {
  it("prende il rapporto maggiore, non il minore", () => {
    // Foto panoramica in una cornice quadrata: deve riempire l'altezza e
    // sbordare di lato. Col minimo starebbe dentro lasciando due bande vuote.
    assert.equal(coverScale({ width: 100, height: 100 }, { width: 400, height: 200 }), 0.5);
    assert.equal(coverScale({ width: 100, height: 100 }, { width: 200, height: 400 }), 0.5);
  });

  it("il primo inserimento centra la foto", () => {
    const frame = { width: 200, height: 200 };
    const image = { width: 800, height: 400 };
    const placement = initialPlacement(frame, image);
    const { tx, ty } = frameTransform(frame, image, placement);
    // Alta 400 × 0.5 = 200: esatta in altezza, quindi nessuno spostamento.
    assert.equal(ty, 0);
    // Larga 800 × 0.5 = 400 in una cornice da 200: sborda 100 per parte.
    assert.equal(tx, -100);
    copreTutto(frame, image, placement);
  });

  it("cornice e foto con le stesse proporzioni: combacia esatta", () => {
    const frame = { width: 300, height: 150 };
    const image = { width: 1200, height: 600 };
    const t = frameTransform(frame, image, initialPlacement(frame, image));
    assert.equal(t.tx, 0);
    assert.equal(t.ty, 0);
  });

  it("misure assurde non producono NaN nella matrice", () => {
    // Un'immagine ancora senza dimensioni naturali arriva a zero: se questa
    // funzione tornasse NaN, Fabric disegnerebbe il nulla senza un errore.
    const t = frameTransform({ width: 0, height: 0 }, { width: 0, height: 0 }, {
      scale: 0,
      focusX: 0.5,
      focusY: 0.5,
    });
    assert.ok(Number.isFinite(t.scale) && Number.isFinite(t.tx) && Number.isFinite(t.ty));
  });
});

describe("spostare la foto dentro la cornice", () => {
  const frame = { width: 200, height: 200 };
  const image = { width: 800, height: 400 };

  it("si sposta, e la cornice resta coperta", () => {
    const start = initialPlacement(frame, image);
    const moved = panPlacement(frame, image, start, 40, 0);
    assert.ok(moved.focusX < start.focusX, "trascinando a destra si vede la parte sinistra");
    copreTutto(frame, image, moved);
  });

  it("non si può trascinare oltre il bordo", () => {
    // Diecimila pixel: molto più della foto. Deve fermarsi al bordo, non
    // uscire lasciando metà cornice vuota. Trascinando a destra si arriva al
    // bordo SINISTRO della foto, cioè tx = 0.
    const destra = panPlacement(frame, image, initialPlacement(frame, image), 10_000, 10_000);
    copreTutto(frame, image, destra);
    assert.equal(frameTransform(frame, image, destra).tx, 0);

    const sinistra = panPlacement(frame, image, initialPlacement(frame, image), -10_000, 0);
    copreTutto(frame, image, sinistra);
    const t = frameTransform(frame, image, sinistra);
    assert.equal(t.tx + image.width * t.scale, frame.width);
  });

  it("sul lato in cui la foto combacia non ci si muove per niente", () => {
    // Alta esatta: qualunque spostamento verticale scoprirebbe il bordo.
    const start = initialPlacement(frame, image);
    const su = panPlacement(frame, image, start, 0, 60);
    assert.equal(su.focusY, start.focusY);
  });

  it("cento piccoli spostamenti valgono uno grande: nessuna deriva", () => {
    // È il motivo per cui si salva il punto a fuoco e non i pixel: sommando
    // spostamenti si accumulerebbe l'errore, e la foto scivolerebbe da sola.
    let a = initialPlacement(frame, image);
    for (let i = 0; i < 100; i++) a = panPlacement(frame, image, a, 0.5, 0);
    const b = panPlacement(frame, image, initialPlacement(frame, image), 50, 0);
    assert.ok(Math.abs(a.focusX - b.focusX) < 1e-9, `${a.focusX} vs ${b.focusX}`);
  });
});

describe("ingrandire la foto dentro la cornice", () => {
  const frame = { width: 200, height: 200 };
  const image = { width: 800, height: 400 };

  it("il fattore 1 vuol dire «coperta esatta», su qualunque foto", () => {
    const uno = zoomPlacement(frame, image, initialPlacement(frame, image), 1);
    assert.equal(zoomOf(frame, image, uno), 1);
    const altra = { width: 137, height: 991 };
    const uno2 = zoomPlacement(frame, altra, initialPlacement(frame, altra), 1);
    assert.equal(zoomOf(frame, altra, uno2), 1);
  });

  it("sotto 1 non si scende: sarebbe un buco", () => {
    const stretta = zoomPlacement(frame, image, initialPlacement(frame, image), 0.2);
    assert.equal(zoomOf(frame, image, stretta), 1);
    copreTutto(frame, image, stretta);
  });

  it("ingrandendo si guadagna margine anche sul lato che combaciava", () => {
    const grande = zoomPlacement(frame, image, initialPlacement(frame, image), 2);
    const mosso = panPlacement(frame, image, grande, 0, 30);
    assert.notEqual(mosso.focusY, grande.focusY);
    copreTutto(frame, image, mosso);
  });
});

describe("la cornice cambia misura: taglia, non tira", () => {
  const image = { width: 800, height: 400 };

  it("rimpicciolendo la cornice la foto resta grande uguale", () => {
    const prima = { width: 200, height: 200 };
    const posata = initialPlacement(prima, image);
    const dopo = refitPlacement({ width: 100, height: 100 }, image, posata);
    assert.equal(dopo.scale, posata.scale, "la foto non deve rimpicciolire con la cornice");
    copreTutto({ width: 100, height: 100 }, image, dopo);
  });

  it("allargando oltre quanto la foto copre, l'ingrandimento sale del minimo", () => {
    const prima = { width: 200, height: 200 };
    const posata = initialPlacement(prima, image);
    const grande = { width: 1600, height: 1600 };
    const dopo = refitPlacement(grande, image, posata);
    assert.ok(dopo.scale > posata.scale, "senza crescere comparirebbe il buco");
    assert.equal(dopo.scale, coverScale(grande, image), "cresce del minimo, non a caso");
    copreTutto(grande, image, dopo);
  });

  it("dopo il taglio il punto a fuoco rientra da solo", () => {
    const largo = { width: 400, height: 100 };
    const spostata = panPlacement(largo, image, initialPlacement(largo, image), 10_000, 0);
    // La cornice diventa alta e stretta: il vecchio punto a fuoco sarebbe
    // fuori, e senza rientro si vedrebbe il bordo destro scoperto.
    const stretto = { width: 100, height: 400 };
    copreTutto(stretto, image, refitPlacement(stretto, image, spostata));
  });

  it("clampFocus non tocca un piazzamento già valido", () => {
    const frame = { width: 200, height: 200 };
    const posata = initialPlacement(frame, image);
    assert.deepEqual(clampFocus(frame, image, posata), posata);
  });
});
