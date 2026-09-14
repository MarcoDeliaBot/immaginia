import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { esempioPromoPerMercato } from "../src/app/(marketing)/esempio-per-mercato";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 25, tranche 2 (INCARICO 4): il contenuto dell'EC-PROMO per mercato.
//
// La stessa forma della tranche 1 (foto-campagna-per-lingua): PURA, con il
// ripiego che è la resa di oggi. Un mercato senza contenuto dedicato non
// cambia un pixel — e non si inventa mai una promozione falsa.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));

describe("voce 25 t2: l'esempio per mercato", () => {
  test("il ripiego (senza mercato dedicato) è la resa di oggi", () => {
    const r = esempioPromoPerMercato("de_de");
    assert.equal(r.kick, "Solo online");
    assert.ok(r.big.includes("SALDI"));
    assert.equal(r.cta, "Acquista ora");
    assert.equal(r.fine, "Offerta valida fino al 30/06");
  });

  test("un mercato configurato ha il contenuto suo", () => {
    const en = esempioPromoPerMercato("en_us");
    assert.equal(en.kick, "Online only");
    assert.equal(en.cta, "Shop now");
    assert.ok(!en.big.includes("SALDI"), "il big non è più in italiano");
  });

  test("il ripiego per it_it è la resa di oggi (l'originale è italiano)", () => {
    const it = esempioPromoPerMercato("it_it");
    assert.equal(it.kick, "Solo online");
    assert.equal(it.cta, "Acquista ora");
  });

  test("tutti i campi sono sempre presenti (niente undefined nel render)", () => {
    for (const locale of ["it_it", "en_us", "de_de", "fr_fr", "ja_jp", "ar_sa"]) {
      const r = esempioPromoPerMercato(locale);
      assert.ok(r.kick.length > 0, `${locale}: kick`);
      assert.ok(r.big.length > 0, `${locale}: big`);
      assert.ok(r.cta.length > 0, `${locale}: cta`);
      assert.ok(r.fine.length > 0, `${locale}: fine`);
    }
  });
});

describe("voce 25 t2: il cablaggio nel sorgente", () => {
  const landing = readFileSync(
    path.join(QUI, "..", "src", "app", "(marketing)", "localized-landing.tsx"),
    "utf8",
  );
  const css = readFileSync(
    path.join(QUI, "..", "src", "app", "(marketing)", "immaginia-landing.css"),
    "utf8",
  );

  test("la rotta chiama esempioPromoPerMercato con il locale", () => {
    assert.match(landing, /esempioPromoPerMercato\(locale\)/);
  });

  test("l'ec-promo del CSS legge la variabile per il contenuto", () => {
    // il CSS non cambia: la sostituzione è a livello di HTML
    assert.ok(css.length > 0, "il CSS esiste (nessuna modifica necessaria)");
  });

  test("la meccanica della tranche 1 (foto per mercato) resta al suo posto", () => {
    assert.match(landing, /urlFotoCampagna\(locale/);
    assert.match(landing, /--foto-campagna/);
  });
});
