import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  beginStroke,
  brushGradientStops,
  brushWeight,
  emptyAlignment,
  pickAnchor,
  sourceCenter,
  sourceFor,
  stampOffset,
  strokePoints,
} from "../src/features/editor/utils/clone-stamp";

describe("il pennello", () => {
  it("è pieno al centro e nullo al bordo", () => {
    assert.equal(brushWeight(0, 10, 0.5), 1);
    assert.equal(brushWeight(10, 10, 0.5), 0);
    assert.equal(brushWeight(99, 10, 0.5), 0);
  });

  it("sfuma fra il nucleo e il bordo, invece di tagliare netto", () => {
    // Con durezza 0,5 su raggio 10: pieno fino a 5, poi scende.
    assert.equal(brushWeight(5, 10, 0.5), 1);
    const mezzo = brushWeight(7.5, 10, 0.5);
    assert.ok(mezzo > 0.4 && mezzo < 0.6, `peso ${mezzo}`);
  });

  it("durezza 1 dà il bordo netto, che è il difetto da evitare ma va offerto", () => {
    assert.equal(brushWeight(9.99, 10, 1), 1);
    assert.equal(brushWeight(10, 10, 1), 0);
  });

  it("un raggio nullo non produce pesi né divisioni per zero", () => {
    assert.equal(brushWeight(0, 0, 0.5), 0);
  });
});

describe("la sorgente segue il pennello", () => {
  it("lo scarto si fissa al primo colpo", () => {
    const offset = stampOffset({ x: 10, y: 10 }, { x: 30, y: 25 });
    assert.deepEqual(offset, { dx: 20, dy: 15 });
  });

  it("muovendo il pennello, la sorgente si muove dello stesso tanto", () => {
    const offset = stampOffset({ x: 10, y: 10 }, { x: 30, y: 25 });
    assert.deepEqual(sourceFor({ x: 30, y: 25 }, offset), { x: 10, y: 10 });
    assert.deepEqual(sourceFor({ x: 40, y: 25 }, offset), { x: 20, y: 10 });
    assert.deepEqual(sourceFor({ x: 30, y: 45 }, offset), { x: 10, y: 30 });
  });

  it("scarto nullo: si copierebbe sopra se stessi, e resta coerente", () => {
    const offset = stampOffset({ x: 7, y: 7 }, { x: 7, y: 7 });
    assert.deepEqual(offset, { dx: 0, dy: 0 });
    assert.deepEqual(sourceFor({ x: 12, y: 3 }, offset), { x: 12, y: 3 });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// L'interpolazione del tratto. Il difetto che nasconde è visibile a occhio: se
// si timbra solo dove arriva l'evento del mouse, chi muove veloce ottiene una
// fila di pallini staccati invece di una linea.
// ─────────────────────────────────────────────────────────────────────────────
describe("il tratto è una linea, non una fila di pallini", () => {
  it("arriva sempre al punto nuovo", () => {
    const points = strokePoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 20);
    assert.deepEqual(points.at(-1), { x: 100, y: 0 });
  });

  it("non ritimbra il punto di partenza, già fatto al giro prima", () => {
    const points = strokePoints({ x: 5, y: 5 }, { x: 45, y: 5 }, 20);
    assert.ok(points.every((p) => !(p.x === 5 && p.y === 5)));
  });

  it("i cerchi si sovrappongono: nessun passo supera il raggio", () => {
    // Salto lungo e pennello piccolo: è il caso che rompe un timbro fatto male.
    const radius = 8;
    const points = strokePoints({ x: 0, y: 0 }, { x: 300, y: 200 }, radius);
    let previous = { x: 0, y: 0 };
    for (const point of points) {
      assert.ok(
        Math.hypot(point.x - previous.x, point.y - previous.y) <= radius,
        "due timbri consecutivi si toccano",
      );
      previous = point;
    }
  });

  it("puntatore fermo: un colpo solo, non zero e non cento", () => {
    assert.deepEqual(strokePoints({ x: 9, y: 9 }, { x: 9, y: 9 }, 30), [
      { x: 9, y: 9 },
    ]);
  });

  it("pennello grandissimo: passi radi, non un timbro per pixel", () => {
    const points = strokePoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 120);
    assert.ok(points.length <= 5, `passi radi, invece sono ${points.length}`);
  });

  it("pennello minuscolo: il passo non scende mai sotto un pixel", () => {
    // Senza il minimo di 1 il passo tenderebbe a zero e i punti a infinito:
    // il browser si fermerebbe dentro il ciclo, senza errore.
    const points = strokePoints({ x: 0, y: 0 }, { x: 50, y: 0 }, 0.4);
    assert.ok(points.length <= 50, `un timbro per pixel al massimo, non ${points.length}`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// La sfumatura del pennello, nella forma che il canvas del browser sa disegnare.
// Il disegno vero non passa piu' pixel per pixel — ricopiava l'intera immagine
// a ogni passo, ed e' da li' che veniva la lentezza segnalata da Marco — ma la
// FORMA del pennello deve restare la stessa, definita in un punto solo.
// ─────────────────────────────────────────────────────────────────────────────
describe("la sfumatura del pennello", () => {
  it("parte piena al centro e finisce a zero sul bordo", () => {
    const stops = brushGradientStops(0.6);
    assert.equal(stops[0].offset, 0);
    assert.equal(stops[0].alpha, 1);
    assert.equal(stops.at(-1)?.offset, 1);
    assert.equal(stops.at(-1)?.alpha, 0);
  });

  it("finisce ESATTAMENTE a zero: un residuo lascia un alone visibile", () => {
    // Un bordo che si ferma a 0,04 non si nota su una passata sola; su venti
    // sovrapposte diventa un contorno che tradisce il ritocco.
    for (const hardness of [0, 0.25, 0.5, 0.75, 1]) {
      assert.equal(brushGradientStops(hardness).at(-1)?.alpha, 0, `durezza ${hardness}`);
    }
  });

  it("le fermate non tornano mai indietro", () => {
    // Un gradiente del canvas con le fermate fuori ordine non da' errore:
    // disegna un pennello sbagliato, e basta.
    for (const hardness of [0, 0.3, 0.7, 1]) {
      const stops = brushGradientStops(hardness);
      for (let i = 1; i < stops.length; i++) {
        assert.ok(stops[i].offset >= stops[i - 1].offset, `durezza ${hardness}, fermata ${i}`);
        assert.ok(stops[i].offset >= 0 && stops[i].offset <= 1);
      }
    }
  });

  it("a durezza alta il nucleo resta pieno fin dove deve", () => {
    // Senza la fermata a piena opacita' alla fine del nucleo, il gradiente
    // comincerebbe a sfumare dal centro: pennello molle anche a durezza 1.
    const stops = brushGradientStops(0.9);
    const nucleo = stops.filter((stop) => stop.offset <= 0.9);
    assert.ok(nucleo.every((stop) => stop.alpha === 1), "il nucleo e' pieno");
  });

  it("durezza assurda non produce fermate non numeriche", () => {
    // Una sola fermata NaN e il canvas rifiuta l'intero gradiente: pennello
    // invisibile, e nessun errore che lo spieghi.
    for (const hardness of [Number.NaN, -3, 12]) {
      const stops = brushGradientStops(hardness);
      assert.ok(stops.every((s) => Number.isFinite(s.offset) && Number.isFinite(s.alpha)));
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// «Se togli il dito dal click, perdi il sorgente del clone.» — Marco, 26/7.
// Era vero, ed e' questo lo stato che lo governa.
// ─────────────────────────────────────────────────────────────────────────────
describe("alzare il dito non perde la sorgente", () => {
  const anchor = { x: 10, y: 10 };

  it("il secondo tratto continua con lo stesso scarto", () => {
    // IL DIFETTO SEGNALATO: prima, il secondo tratto ricalcolava lo scarto
    // dall'ancoraggio e la sorgente saltava indietro. Si poteva fare una
    // pennellata sola.
    let stato = pickAnchor(emptyAlignment(true), anchor);
    stato = beginStroke(stato, { x: 30, y: 10 });
    const primo = stato.offset;
    stato = beginStroke(stato, { x: 200, y: 90 });
    assert.deepEqual(stato.offset, primo, "lo scarto sopravvive al dito alzato");
  });

  it("non allineato: ogni tratto riparte dall'ancoraggio", () => {
    // Serve davvero, per ripetere lo stesso elemento piu' volte.
    let stato = pickAnchor(emptyAlignment(false), anchor);
    stato = beginStroke(stato, { x: 30, y: 10 });
    assert.deepEqual(stato.offset, { dx: 20, dy: 0 });
    stato = beginStroke(stato, { x: 10, y: 40 });
    assert.deepEqual(stato.offset, { dx: 0, dy: 30 });
  });

  it("scegliere una sorgente nuova azzera lo scarto di prima", () => {
    // Il difetto opposto: indicare un punto nuovo e continuare a copiare dal
    // vecchio.
    let stato = pickAnchor(emptyAlignment(true), anchor);
    stato = beginStroke(stato, { x: 30, y: 10 });
    stato = pickAnchor(stato, { x: 100, y: 100 });
    assert.equal(stato.offset, null);
    stato = beginStroke(stato, { x: 120, y: 100 });
    assert.deepEqual(stato.offset, { dx: 20, dy: 0 });
  });

  it("senza sorgente scelta non parte niente", () => {
    const stato = beginStroke(emptyAlignment(true), { x: 5, y: 5 });
    assert.equal(stato.offset, null);
    assert.equal(sourceCenter(stato, { x: 5, y: 5 }), null);
  });

  it("prima della prima pennellata l'anteprima mostra l'ancoraggio", () => {
    // Altrimenti, scelto il punto, non si vedrebbe niente finche' non si
    // comincia a dipingere: proprio il momento in cui serve vedere.
    const stato = pickAnchor(emptyAlignment(true), anchor);
    assert.deepEqual(sourceCenter(stato, { x: 300, y: 7 }), anchor);
  });

  it("spegnere l'allineamento fa ripartire dall'ancoraggio", () => {
    let stato = pickAnchor(emptyAlignment(true), anchor);
    stato = beginStroke(stato, { x: 60, y: 10 });
    stato = { ...stato, aligned: false, offset: null };
    stato = beginStroke(stato, { x: 15, y: 10 });
    assert.deepEqual(stato.offset, { dx: 5, dy: 0 });
  });
});
