import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { contaBuchi, ricollega } from "../src/lib/server/relink-images";

const img = (src?: unknown) =>
  src === undefined ? { type: "image", left: 1 } : { type: "image", left: 1, src };

describe("Rimettere le immagini: trovare i buchi", () => {
  it("vede il src vuoto E il src mancante", () => {
    // Il conteggio in SQL cercava `"src":""` e diceva ZERO su un progetto in
    // cui una foto mancava davvero: un'immagine puo' essere serializzata
    // SENZA il campo del tutto.
    assert.equal(contaBuchi({ objects: [img(""), img(undefined), img("   ")] }), 3);
  });

  it("non conta le immagini sane", () => {
    assert.equal(contaBuchi({ objects: [img("https://x/a.jpg"), img("data:image/png;base64,A")] }), 0);
  });

  it("guarda dentro le pagine annidate", () => {
    const pagina = JSON.stringify({ objects: [img("")] });
    assert.equal(contaBuchi({ v: 2, pages: [{ id: "p1", json: pagina }] }), 1);
  });
});

describe("Rimettere le immagini: ricollegare", () => {
  it("assegna l'indirizzo al livello vuoto", () => {
    const albero = { objects: [img(""), img("https://x/ok.jpg")] };
    assert.equal(ricollega(albero, ["https://x/donna.jpg"]), 1);
    assert.equal((albero.objects[0] as unknown as { src: string }).src, "https://x/donna.jpg");
  });

  it("riscrive la pagina annidata al suo posto, non una copia", () => {
    // Sistemare una copia e non rimetterla indietro sarebbe il modo piu'
    // silenzioso di non fare niente.
    const albero = {
      v: 2,
      pages: [{ id: "p1", json: JSON.stringify({ objects: [img("")] }) }],
    };
    assert.equal(ricollega(albero, ["https://x/a.jpg"]), 1);
    assert.ok(albero.pages[0].json.includes("https://x/a.jpg"));
  });

  it("non tocca niente se non ci sono indirizzi disponibili", () => {
    const albero = { objects: [img("")] };
    assert.equal(ricollega(albero, []), 0);
    assert.equal((albero.objects[0] as unknown as { src?: string }).src, "");
  });

  it("assegna al massimo quanti indirizzi ha", () => {
    const albero = { objects: [img(""), img(""), img("")] };
    assert.equal(ricollega(albero, ["https://x/1.jpg"]), 1);
  });
});
