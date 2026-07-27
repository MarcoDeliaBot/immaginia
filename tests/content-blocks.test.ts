import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  addMyBlock,
  CONTENT_BLOCKS,
  getContentBlock,
  isValidSavedBlock,
  MY_BLOCKS_MAX,
  parseMyBlocks,
  removeMyBlock,
  type SavedBlock,
} from "../src/features/editor/utils/content-blocks";

const blocco = (name: string, savedAt = 1): SavedBlock => ({
  id: `id-${name}`,
  name,
  json: '[{"type":"rect"}]',
  savedAt,
});

describe("i blocchi pronti", () => {
  it("sono pochi e scelti: davanti a quaranta si prova il primo e si chiude", () => {
    assert.ok(CONTENT_BLOCKS.length >= 3 && CONTENT_BLOCKS.length <= 12);
  });

  it("ognuno dice a cosa serve, o sono tutti «un rettangolo grigio»", () => {
    for (const b of CONTENT_BLOCKS) {
      assert.ok(b.label.trim(), `nome mancante: ${b.id}`);
      assert.ok(b.hint.trim(), `spiegazione mancante: ${b.id}`);
      assert.ok(b.objects.length > 0, `blocco vuoto: ${b.id}`);
      assert.ok(b.width > 0 && b.height > 0, `misure non valide: ${b.id}`);
    }
  });

  it("ogni testo porta `styles`, o al ricaricamento il progetto si rompe", () => {
    // E' la prima riga dei gotcha del progetto, pagata una volta.
    for (const b of CONTENT_BLOCKS) {
      for (const o of b.objects) {
        if (o.type === "textbox") {
          assert.ok("styles" in o, `${b.id}: textbox senza styles`);
        }
      }
    }
  });

  it("nessun id ripetuto", () => {
    const ids = CONTENT_BLOCKS.map((b) => b.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("un id inventato non trova niente", () => {
    assert.equal(getContentBlock("non-esiste"), undefined);
  });
});

describe("quello che arriva dal browser non e' dato nostro", () => {
  it("una voce senza i campi giusti viene scartata", () => {
    for (const rotto of [
      null,
      42,
      {},
      { id: "x" },
      { id: "x", name: "  ", json: "[]", savedAt: 1 },
      { id: "x", name: "n", json: "", savedAt: 1 },
      { id: "x", name: "n", json: "[{}]", savedAt: "ieri" },
      { id: "x", name: "n", json: "[{}]", savedAt: Number.NaN },
    ]) {
      assert.equal(isValidSavedBlock(rotto), false, JSON.stringify(rotto));
    }
  });

  it("una voce buona passa", () => {
    assert.equal(isValidSavedBlock(blocco("Intestazione")), true);
  });

  it("stringa non leggibile: elenco vuoto, non un errore", () => {
    for (const grezzo of [null, "", "{", "non json", '"stringa"', "42"]) {
      assert.deepEqual(parseMyBlocks(grezzo), []);
    }
  });

  it("UNA voce rotta non fa perdere le altre nove", () => {
    // Chi ha salvato dieci pezzi in sei mesi non deve perderli perche' uno si
    // e' scritto male.
    const misto = JSON.stringify([blocco("a"), { id: "x" }, blocco("b"), null]);
    const letti = parseMyBlocks(misto);
    assert.equal(letti.length, 2);
    assert.deepEqual(letti.map((b) => b.name), ["a", "b"]);
  });

  it("non si legge oltre il tetto, anche se il browser ne contiene di piu'", () => {
    const tanti = JSON.stringify(
      Array.from({ length: MY_BLOCKS_MAX + 10 }, (_, i) => blocco(`b${i}`)),
    );
    assert.equal(parseMyBlocks(tanti).length, MY_BLOCKS_MAX);
  });
});

describe("salvare un blocco proprio", () => {
  it("va in cima: l'ultimo salvato e' quello che si sta per riusare", () => {
    const dopo = addMyBlock([blocco("vecchio")], {
      id: "n",
      name: "nuovo",
      json: "[{}]",
      savedAt: 2,
    });
    assert.equal(dopo[0].name, "nuovo");
    assert.equal(dopo.length, 2);
  });

  it("lo stesso nome SOSTITUISCE, non aggiunge", () => {
    // Chi salva due volte «Intestazione» sta correggendo la prima, non
    // creandone una seconda identica da distinguere a occhio.
    const dopo = addMyBlock([blocco("Intestazione", 1)], {
      id: "n2",
      name: "  intestazione  ",
      json: '[{"type":"text"}]',
      savedAt: 9,
    });
    assert.equal(dopo.length, 1);
    assert.equal(dopo[0].id, "n2");
    assert.equal(dopo[0].name, "intestazione", "il nome viene ripulito");
  });

  it("un nome vuoto o un blocco vuoto non entrano", () => {
    const prima = [blocco("a")];
    assert.deepEqual(addMyBlock(prima, { id: "x", name: "   ", json: "[{}]", savedAt: 1 }), prima);
    assert.deepEqual(addMyBlock(prima, { id: "x", name: "ok", json: "", savedAt: 1 }), prima);
  });

  it("oltre il tetto esce il piu' vecchio, non il piu' nuovo", () => {
    const pieno = Array.from({ length: MY_BLOCKS_MAX }, (_, i) => blocco(`b${i}`));
    const dopo = addMyBlock(pieno, { id: "n", name: "nuovo", json: "[{}]", savedAt: 99 });
    assert.equal(dopo.length, MY_BLOCKS_MAX);
    assert.equal(dopo[0].name, "nuovo");
    assert.ok(!dopo.some((b) => b.name === `b${MY_BLOCKS_MAX - 1}`));
  });

  it("togliere uno lascia gli altri", () => {
    const elenco = [blocco("a"), blocco("b")];
    const dopo = removeMyBlock(elenco, "id-a");
    assert.deepEqual(dopo.map((b) => b.name), ["b"]);
  });

  it("togliere un id che non c'e' non tocca niente", () => {
    const elenco = [blocco("a")];
    assert.deepEqual(removeMyBlock(elenco, "boh"), elenco);
  });
});
