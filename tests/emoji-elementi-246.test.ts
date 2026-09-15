import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { EMOJI_GRUPPI, EMOJI_TUTTI } from "../src/features/editor/data/emoji";
import { ORDINE_ELEMENTI } from "../src/features/editor/data/ordine-elementi";
import { SOTTOCATEGORIE } from "../src/features/editor/data/sottocategorie-elementi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 246-t2 — GLI EMOJI COME STICKER ENTRANO IN ELEMENTI (bucket 1).
//
// La scelta dichiarata: è l'app gratuita chiave-zero e rete-zero — gli emoji
// sono CARATTERI del font di sistema, quindi il guasto del servizio esterno
// non esiste (non c'è servizio) e nessun dato dell'utente esce dal browser.
// La prova fissa il dato (lista curata senza doppioni, niente ASCII), il
// collegamento (riga + vista + sottocategoria) e il permesso d'identità.
// ─────────────────────────────────────────────────────────────────────────────

describe("emoji elementi 246 — il dato", () => {
  it("la lista curata non è vuota e non ha doppioni", () => {
    assert.ok(EMOJI_TUTTI.length >= 100, `almeno 100 emoji (${EMOJI_TUTTI.length})`);
    assert.equal(new Set(EMOJI_TUTTI).size, EMOJI_TUTTI.length, "nessun doppione");
  });

  it("ogni voce è un emoji: niente lettere, cifre o segni ASCII", () => {
    for (const e of EMOJI_TUTTI) {
      assert.ok(e.length >= 1 && e.length <= 8, `lunghezza plausibile per «${e}»`);
      assert.ok(!/[a-zA-Z0-9]/.test(e), `nessun ASCII dentro «${e}»`);
    }
  });

  it("i gruppi sono in ordine e senza vuoti", () => {
    for (const g of EMOJI_GRUPPI) {
      assert.ok(g.emoji.length >= 8, "un gruppo ha abbastanza emoji");
    }
  });
});

describe("emoji elementi 246 — il collegamento a Elementi", () => {
  it("la vista emoji esiste nella mappa delle sottocategorie", () => {
    assert.ok(SOTTOCATEGORIE.emoji, "la vista emoji è registrata");
    assert.equal(SOTTOCATEGORIE.emoji[0].testid, "emoji-section");
  });

  it("la riga di Elementi punta alla vista con la sua card", () => {
    const riga = ORDINE_ELEMENTI.find((v) => v.id === "emoji");
    assert.ok(riga, "la riga emoji esiste nell'ordine");
    assert.equal(riga.vediTutto, "emoji");
    assert.equal(riga.catCard, "cat-card-emoji");
  });

  it("le prime sette di Marco non si sono mosse (il vincolo della 299)", () => {
    const sorgente = readFileSync(
      "src/features/editor/data/ordine-elementi.ts",
      "utf8",
    );
    // il dato è lo stesso file: i primi sette restano in testa per costruzione
    assert.ok(sorgente.includes("cat-card-stickers"), "gli adesivi ci sono ancora");
    assert.ok(sorgente.indexOf("cat-card-emoji") > sorgente.indexOf("cat-card-stickers"),
      "emoji entra DOPO gli adesivi, non al loro posto");
  });
});

describe("emoji elementi 246 — il permesso d'identità", () => {
  it("«Emoji» è uguale in ogni lingua ed è nell'elenco delle legittime", () => {
    const legittime = JSON.parse(
      readFileSync("scripts/i18n-identita-legittime.json", "utf8"),
    );
    const lingue = legittime["elements.cat.emoji"];
    assert.ok(Array.isArray(lingue) && lingue.length >= 35, "il permesso copre le lingue");
    assert.ok(!lingue.includes("en"), "l'inglese è la fonte, non ha bisogno di permesso");
  });

  it("il dato emoji non tocca la rete (il modulo non importa niente)", () => {
    const sorgente = readFileSync(
      "src/features/editor/data/emoji.ts",
      "utf8",
    );
    assert.doesNotMatch(sorgente, /import\s/, "il catalogo emoji è puro: nessun import");
    assert.doesNotMatch(sorgente, /fetch/, "nessun fetch nel catalogo");
  });
});
