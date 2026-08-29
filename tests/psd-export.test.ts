import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  coloreBytes,
  costruisciPsd,
  PSD_EXPORT_LIMITI,
  PsdExportError,
  testoDi,
  type NodoLivello,
} from "../src/features/editor/utils/psd-export";
import { writePsd, readPsd, type Psd } from "ag-psd";

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT PSD (#240) — la struttura non può mentire, e il file si rilegge.
//
// La voce chiede il round-trip: scritto da noi, aperto da chi legge PSD, la
// struttura torna. Qui il giro completo si prova DENTRO il test: il PSD
// costruito dal builder viene scritto da ag-psd e RILETTO da ag-psd, le stesse
// librerie dell'import vero (voce 29b). Nessun canvas: i livelli vuoti e i
// testi bastano a provare la struttura, che è ciò che la voce pretende.
// ─────────────────────────────────────────────────────────────────────────────

const nodo = (soprascritti: Partial<NodoLivello> = {}): NodoLivello => ({
  nome: "Livello",
  sinistra: 10,
  alto: 20,
  larghezza: 100,
  altezza: 50,
  opacita: 1,
  visibile: true,
  ...soprascritti,
});

describe("export psd (#240): il builder", () => {
  it("rovescia l'ordine: il primo di Fabric è quello in cima al PSD", () => {
    const psd = costruisciPsd(
      [nodo({ nome: "fondo" }), nodo({ nome: "sopra" })],
      800,
      600,
    );
    assert.deepEqual(psd.children?.map((l) => l.name), ["sopra", "fondo"]);
    assert.equal(psd.width, 800);
    assert.equal(psd.height, 600);
  });

  it("posizione, opacità, visibilità e box coerenti", () => {
    const psd = costruisciPsd(
      [nodo({ sinistra: 12, alto: 34, larghezza: 100, altezza: 50, opacita: 0.5, visibile: false })],
      800,
      600,
    );
    const l = psd.children![0];
    assert.equal(l.left, 12);
    assert.equal(l.top, 34);
    assert.equal(l.right, 112);
    assert.equal(l.bottom, 84);
    assert.equal(l.opacity, 0.5);
    assert.equal(l.hidden, true);
  });

  it("l'opacità sporca si blocca fra 0 e 1, i nomi ostili si puliscono", () => {
    const psd = costruisciPsd(
      [nodo({ opacita: 7, nome: "  nome\ncon\tsalto  " })],
      800,
      600,
    );
    assert.equal(psd.children![0].opacity, 1);
    assert.equal(psd.children![0].name, "nome con salto");
  });

  it("il testo è un layer di testo: contenuto, font, dimensione, colore", () => {
    const psd = costruisciPsd(
      [nodo({
        nome: "Titolo",
        testo: { contenuto: "Ciao", font: "Inter", dimensione: 48, colore: { r: 124, g: 58, b: 237 } },
      })],
      800,
      600,
    );
    const t = psd.children![0].text!;
    assert.equal(t.text, "Ciao");
    assert.equal(t.style?.font?.name, "Inter");
    assert.equal(t.style?.fontSize, 48);
    assert.deepEqual(t.style?.fillColor, { r: 124, g: 58, b: 237 });
    assert.ok(Array.isArray(t.transform), "il transform c'è: la base del testo sta dove stava");
  });

  it("i limiti valgono anche in scrittura: vuoto, troppi livelli, foglio enorme", () => {
    assert.throws(() => costruisciPsd([], 800, 600), PsdExportError);
    assert.throws(
      () =>
        costruisciPsd(
          Array.from({ length: PSD_EXPORT_LIMITI.maxLivelli + 1 }, () => nodo()),
          800,
          600,
        ),
      PsdExportError,
    );
    assert.throws(() => costruisciPsd([nodo()], 9000, 600), PsdExportError);
  });

  it("il colore si legge da hex corto, hex lungo e rgba; il resto è null", () => {
    assert.deepEqual(coloreBytes("#7C3AED"), { r: 124, g: 58, b: 237 });
    assert.deepEqual(coloreBytes("#f00"), { r: 255, g: 0, b: 0 });
    assert.deepEqual(coloreBytes("rgba(1, 2, 3, 0.5)"), { r: 1, g: 2, b: 3 });
    assert.equal(coloreBytes("non-un-colore"), null);
    assert.equal(coloreBytes(undefined), null);
  });

  it("testoDi riconosce un testo e ignora chi non lo è", () => {
    const testo = testoDi({
      text: "Salve",
      fontFamily: "Inter",
      fontSize: 32,
      fill: "#FF0000",
    } as never);
    assert.equal(testo?.contenuto, "Salve");
    assert.equal(testo?.dimensione, 32);
    assert.deepEqual(testo?.colore, { r: 255, g: 0, b: 0 });
    assert.equal(testoDi({ left: 5 } as never), undefined);
  });
});

describe("export psd (#240): il round-trip", () => {
  it("il file scritto da noi si rilegge: stessi nomi, stesso testo, stesso ordine", async () => {
    const psd = costruisciPsd(
      [
        nodo({ nome: "Fondo colorato" }),
        nodo({
          nome: "Titolo",
          sinistra: 40,
          alto: 30,
          larghezza: 200,
          altezza: 60,
          testo: {
            contenuto: "Benvenuto",
            font: "Helvetica",
            dimensione: 36,
            colore: { r: 0, g: 0, b: 0 },
          },
        }),
      ],
      400,
      300,
    );
    const buffer = writePsd(psd, { generateThumbnail: false });
    // La firma dei PSD: «8BPS», versione 1 — lo stesso controllo dell'import.
    const firma = String.fromCharCode(...new Uint8Array(buffer).subarray(0, 4));
    assert.equal(firma, "8BPS");

    const riletto: Psd = readPsd(buffer, {
      skipCompositeImageData: true,
      skipThumbnail: true,
    });
    assert.equal(riletto.width, 400);
    assert.equal(riletto.height, 300);
    assert.deepEqual(
      riletto.children?.map((l) => l.name),
      ["Titolo", "Fondo colorato"],
      "l'ordine PSD è dall'alto: il testo riconquista la cima",
    );
    const titolo = riletto.children?.[0];
    assert.equal(titolo?.text?.text, "Benvenuto");
    assert.ok((titolo?.left ?? -1) >= 0 && (titolo?.top ?? -1) >= 0);
  });
});
