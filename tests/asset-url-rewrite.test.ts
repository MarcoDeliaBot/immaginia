import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { riscriviJson, senzaBarra } from "../src/lib/server/asset-url-rewrite";

const DA = "https://acc.r2.cloudflarestorage.com/immaginia/";
const A = "https://pub-0b7e.r2.dev/";

describe("Riparazione dei link delle immagini", () => {
  it("sostituisce ogni occorrenza e le conta", () => {
    const json = JSON.stringify({
      objects: [
        { type: "image", src: `${DA}assets/p1/aaa.jpg` },
        { type: "image", src: `${DA}assets/p1/bbb.png` },
      ],
    });
    const esito = riscriviJson(json, DA, A);
    assert.equal(esito.sostituiti, 2);
    assert.ok(esito.json.includes(`${A}assets/p1/aaa.jpg`));
    assert.ok(!esito.json.includes("cloudflarestorage"));
  });

  it("funziona anche dentro le pagine annidate, che sono JSON dentro JSON", () => {
    // È il motivo per cui si lavora sul TESTO e non sull'albero: qui i
    // caratteri sono protetti, e aprire le pagine una per una servirebbe solo
    // a sbagliare di più.
    const pagina = JSON.stringify({ objects: [{ type: "image", src: `${DA}x.jpg` }] });
    const deck = JSON.stringify({ v: 2, pages: [{ id: "p1", json: pagina }] });
    const esito = riscriviJson(deck, DA, A);
    assert.equal(esito.sostituiti, 1);
    assert.ok(esito.json.includes("pub-0b7e"));
  });

  it("non tocca un documento che non contiene quell'indirizzo", () => {
    const json = JSON.stringify({ objects: [{ type: "image", src: "data:image/png;base64,AA" }] });
    const esito = riscriviJson(json, DA, A);
    assert.equal(esito.sostituiti, 0);
    assert.equal(esito.json, json);
  });

  it("non fa niente se manca un pezzo o se i due indirizzi coincidono", () => {
    assert.equal(riscriviJson("x", "", A).sostituiti, 0);
    assert.equal(riscriviJson("x", DA, "").sostituiti, 0);
    assert.equal(riscriviJson(DA, DA, DA).sostituiti, 0);
  });

  it("la barra finale non cambia il risultato", () => {
    assert.equal(senzaBarra("https://a/"), "https://a");
    assert.equal(senzaBarra("https://a///"), "https://a");
    assert.equal(senzaBarra("https://a"), "https://a");
  });
});
