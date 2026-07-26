import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  findRetouch,
  GEOMETRY_FIELDS,
  isAligned,
  readGeometry,
  retouchIndex,
  retouchLabel,
} from "../src/features/editor/utils/retouch-layer";

/** Una foto finta con tutti i campi che contano, tutti diversi fra loro. */
const foto = () => ({
  left: 120,
  top: 45,
  scaleX: 1.4,
  scaleY: 0.8,
  angle: 7,
  flipX: true,
  flipY: false,
  skewX: 3,
  skewY: -2,
  originX: "left",
  originY: "top",
  width: 800,
  height: 600,
  cropX: 30,
  cropY: 12,
  // Roba che NON deve finire nella geometria: se ci finisse, il ritocco
  // erediterebbe l'opacita' o il blocco della foto.
  opacity: 0.5,
  locked: true,
  fill: "#ff0000",
});

describe("la geometria che tiene incollato il ritocco", () => {
  it("copia tutti e quindici i campi che contano", () => {
    const g = readGeometry(foto());
    for (const field of GEOMETRY_FIELDS) {
      assert.ok(field in g, `manca ${field}`);
    }
    assert.equal(Object.keys(g).length, GEOMETRY_FIELDS.length);
  });

  it("non porta con sé quello che non c'entra", () => {
    const g = readGeometry(foto()) as Record<string, unknown>;
    assert.ok(!("opacity" in g), "l'opacità del ritocco è una scelta a parte");
    assert.ok(!("locked" in g));
    assert.ok(!("fill" in g));
  });

  it("copiata la geometria, i due sono allineati", () => {
    const src = foto();
    assert.equal(isAligned(readGeometry(src), readGeometry(src)), true);
  });

  it("basta UN campo diverso perché non lo siano più", () => {
    // È il punto: dimenticare la rotazione o il ritaglio non dà errore, dà un
    // ritocco che scivola. Qui si controllano tutti, uno per uno.
    for (const field of GEOMETRY_FIELDS) {
      const a = readGeometry(foto()) as Record<string, unknown>;
      const b = readGeometry(foto()) as Record<string, unknown>;
      b[field] = typeof b[field] === "number" ? (b[field] as number) + 1 : "diverso";
      assert.equal(isAligned(a, b), false, `${field} non viene confrontato`);
    }
  });

  it("una foto senza ritaglio non inventa campi", () => {
    const g = readGeometry({ left: 0, top: 0 }) as Record<string, unknown>;
    assert.deepEqual(Object.keys(g).sort(), ["left", "top"]);
  });
});

describe("a quale foto appartiene un ritocco", () => {
  const oggetti = [
    { retouchOf: undefined },
    { retouchOf: "foto-1" },
    { retouchOf: "foto-2" },
  ];

  it("si trova per identificatore, non per posizione", () => {
    // Riordinando i livelli la posizione cambia: un legame posizionale si
    // spezzerebbe al primo trascinamento nel pannello Livelli.
    assert.equal(findRetouch(oggetti, "foto-2"), oggetti[2]);
  });

  it("foto senza ritocco: niente", () => {
    assert.equal(findRetouch(oggetti, "foto-9"), null);
  });

  it("foto senza identificatore: niente, e non il primo che capita", () => {
    assert.equal(findRetouch(oggetti, undefined), null);
  });
});

describe("dove va messo, e come si chiama", () => {
  it("subito sopra la sua foto, non in cima a tutto", () => {
    // In cima coprirebbe testi e loghi che devono restare davanti.
    assert.equal(retouchIndex(3), 4);
    assert.equal(retouchIndex(0), 1);
  });

  it("foto non trovata: in fondo alla pila, senza numeri negativi", () => {
    assert.equal(retouchIndex(-1), 0);
  });

  it("porta il nome della foto a cui appartiene", () => {
    // Tre righe chiamate tutte «Ritocco» non direbbero niente.
    assert.equal(retouchLabel("Facciata", "Ritocco"), "Ritocco · Facciata");
  });

  it("foto senza nome: resta solo «Ritocco», non «Ritocco · »", () => {
    assert.equal(retouchLabel(undefined, "Ritocco"), "Ritocco");
    assert.equal(retouchLabel("   ", "Ritocco"), "Ritocco");
  });
});
