import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  ANALISI_VUOTA,
  daRigaDesign,
  maiAperti,
  ordinaPerAperture,
  periodoValido,
  tassoApertura,
  type RigaDesign,
} from "../src/features/analytics/creator-analytics";

const riga = (patch: Partial<RigaDesign>): RigaDesign => ({
  id: "d1",
  titolo: "Locandina",
  thumbnailUrl: null,
  impressioni: 0,
  aperture: 0,
  riusi: 0,
  cuori: 0,
  pubblicatoIl: "2026-07-01T00:00:00.000Z",
  ...patch,
});

describe("Analytics · il periodo", () => {
  it("accetta solo le finestre offerte, e in mancanza torna 30", () => {
    assert.equal(periodoValido(7), 7);
    assert.equal(periodoValido("30"), 30);
    // Un valore inventato non deve diventare una query con un intervallo a caso.
    assert.equal(periodoValido(365), 30);
    assert.equal(periodoValido("; DROP TABLE"), 30);
    assert.equal(periodoValido(undefined), 30);
  });
});

describe("Analytics · il tasso di apertura", () => {
  it("è una percentuale con un decimale", () => {
    assert.equal(tassoApertura(200, 25), 12.5);
    assert.equal(tassoApertura(3, 1), 33.3);
  });

  it("senza impressioni torna null, NON zero", () => {
    // «Nessuno l'ha visto passare» non è «lo vedono e non lo aprono»: sono due
    // problemi diversi, con due rimedi diversi.
    assert.equal(tassoApertura(0, 0), null);
  });
});

describe("Analytics · l'ordine dell'elenco", () => {
  it("prima ciò che viene aperto di più", () => {
    const righe = [
      riga({ id: "a", aperture: 2 }),
      riga({ id: "b", aperture: 9 }),
      riga({ id: "c", aperture: 5 }),
    ];
    assert.deepEqual(ordinaPerAperture(righe).map((r) => r.id), ["b", "c", "a"]);
  });

  it("a parità di aperture guarda le impressioni, poi la data", () => {
    const righe = [
      riga({ id: "vecchio", pubblicatoIl: "2026-01-01T00:00:00.000Z" }),
      riga({ id: "nuovo", pubblicatoIl: "2026-07-20T00:00:00.000Z" }),
      riga({ id: "visto", impressioni: 40 }),
    ];
    // Fra due lavori mai aperti interessa l'ultimo pubblicato: è quello su cui
    // si può ancora fare qualcosa.
    assert.deepEqual(ordinaPerAperture(righe).map((r) => r.id), [
      "visto",
      "nuovo",
      "vecchio",
    ]);
  });

  it("non modifica l'elenco che riceve", () => {
    const righe = [riga({ id: "a", aperture: 1 }), riga({ id: "b", aperture: 5 })];
    ordinaPerAperture(righe);
    assert.equal(righe[0].id, "a");
  });
});

describe("Analytics · quello che nessuno ha aperto", () => {
  it("è la parte che un cruscotto ottimista non mostrerebbe", () => {
    const righe = [
      riga({ id: "a", aperture: 3 }),
      riga({ id: "b", aperture: 0, impressioni: 120 }),
      riga({ id: "c", aperture: 0 }),
    ];
    assert.deepEqual(maiAperti(righe).map((r) => r.id), ["b", "c"]);
  });
});

describe("Analytics · le righe che arrivano dal database", () => {
  it("legge una riga vera", () => {
    const r = daRigaDesign({
      id: "d9",
      title: "Poster concerto",
      thumbnailUrl: "https://esempio/t.png",
      impressioni: "120",
      aperture: 14,
      riusi: 2,
      cuori: 7,
      pubblicatoIl: new Date("2026-07-10T08:00:00.000Z"),
    });
    assert.equal(r.titolo, "Poster concerto");
    assert.equal(r.impressioni, 120);
    assert.equal(r.pubblicatoIl, "2026-07-10T08:00:00.000Z");
  });

  it("un valore strano diventa zero invece di far cadere la pagina", () => {
    // Una pagina di numeri non deve morire per un numero.
    const r = daRigaDesign({ id: "x", impressioni: null, aperture: "banana", cuori: -3 });
    assert.equal(r.impressioni, 0);
    assert.equal(r.aperture, 0);
    assert.equal(r.cuori, 0);
    assert.equal(r.titolo, "");
  });
});

describe("Analytics · «zero» e «non misurato» non sono la stessa cosa", () => {
  it("l'analisi vuota dichiara di NON essere disponibile", () => {
    // Se `disponibile` si deducesse dai numeri a zero, un guasto della
    // telemetria si leggerebbe come un fallimento del proprio lavoro.
    assert.equal(ANALISI_VUOTA.disponibile, false);
    assert.equal(ANALISI_VUOTA.totali.aperture, 0);
  });
});
