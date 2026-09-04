// INCARICO 95 — LA MISURA: tre testi (titolo, paragrafo, con effetto) →
// costruisciPsd → writePsd → readPsd. Sono layer di testo o raster?
import assert from "node:assert/strict";
import { it } from "node:test";

import {
  costruisciPsd,
  testoDi,
  type NodoLivello,
} from "../src/features/editor/utils/psd-export";
import { writePsd, readPsd } from "ag-psd";

const nodoTesto = (
  nome: string,
  testo: string,
  font = "Anton",
  dimensione = 48,
  colore = "#1a2b3c" as const,
): NodoLivello => {
  const finto = { text: testo, fontFamily: font, fontSize: dimensione, fill: colore };
  return {
    nome,
    sinistra: 20,
    alto: 30,
    larghezza: 300,
    altezza: dimensione + 10,
    opacita: 1,
    visibile: true,
    testo: testoDi(finto as never),
  };
};

it("misura: titolo, paragrafo e testo con effetto — text o raster?", () => {
  const psd = costruisciPsd(
    [
      nodoTesto("Titolo", "Benvenuto ad Immaginia", "Anton", 72),
      nodoTesto("Paragrafo", "Prima riga\nseconda riga\nthird", "Inter", 24, "#333333"),
      nodoTesto("Con effetto", "SOTTO LINEA", "Montserrat", 48, "#c2410c"),
    ],
    800,
    600,
  );
  const buffer = writePsd(psd, { generateThumbnail: false, invalidateTextLayers: false });
  const letto = readPsd(buffer, { skipCompositeImageData: true, skipThumbnail: true });
  const nomi = (letto.children ?? []).map((l) => ({ nome: l.name, testo: !!l.text }));
  console.log("MISURA:", JSON.stringify(nomi));
  const perNome = (n: string) => (letto.children ?? []).find((l) => l.name === n);
  for (const n of ["Titolo", "Paragrafo", "Con effetto"]) {
    const l = perNome(n);
    assert.ok(l, `${n} non è nel file`);
    assert.ok(l.text, `${n}: il livello NON è di testo — è raster`);
    assert.ok(l.text!.text.trim().length > 0, `${n}: il layer di testo è vuoto`);
  }
  assert.equal(perNome("Titolo")!.text!.text, "Benvenuto ad Immaginia");
  assert.equal(perNome("Paragrafo")!.text!.text.includes("seconda riga"), true);
});
