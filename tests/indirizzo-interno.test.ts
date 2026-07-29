import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  indirizzoInterno,
  jsonConIndirizziInterni,
} from "../src/lib/storage/indirizzo-interno";

describe("Gli indirizzi del bucket diventano nostri", () => {
  it("riscrive un indirizzo pubblico di R2", () => {
    assert.equal(
      indirizzoInterno("https://pub-0b7e9d4d208f412bb5fda229dbe704e5.r2.dev/uploads/a.png"),
      "/api/files/uploads/a.png",
    );
  });

  it("non tocca quello che non è del bucket", () => {
    // Le foto di Pexels e i data: URL non c'entrano: riscriverli li romperebbe.
    const fuori = "https://images.pexels.com/photos/1.jpg";
    assert.equal(indirizzoInterno(fuori), fuori);
    assert.equal(indirizzoInterno("data:image/png;base64,AAA"), "data:image/png;base64,AAA");
    assert.equal(indirizzoInterno("/api/files/uploads/gia-nostro.png"), "/api/files/uploads/gia-nostro.png");
  });

  it("dentro un documento li prende TUTTI, anche nelle pagine annidate", () => {
    // Le pagine di un progetto multipagina sono JSON dentro il JSON: lavorare
    // sul testo li raggiunge, percorrere l'albero ne dimenticherebbe qualcuno.
    const doc = JSON.stringify({
      objects: [{ type: "image", src: "https://pub-abc123.r2.dev/x/1.png" }],
      pages: [
        JSON.stringify({ objects: [{ type: "image", src: "https://pub-abc123.r2.dev/y/2.jpg" }] }),
      ],
    });
    const dopo = jsonConIndirizziInterni(doc);
    assert.equal(dopo.includes("r2.dev"), false);
    assert.equal((dopo.match(/\/api\/files\//g) ?? []).length, 2);
  });
});
