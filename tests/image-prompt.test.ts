import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  IMAGE_LIMITS,
  IMAGE_RATIOS,
  IMAGE_STYLES,
  buildImagePrompt,
  canGenerate,
  isImageRatio,
  isImageStyle,
  promptAdvice,
  ratioSize,
} from "../src/lib/image-prompt";

describe("proporzioni", () => {
  it("hanno lati multipli di 16, come pretende il modello", () => {
    for (const ratio of IMAGE_RATIOS) {
      assert.equal(ratio.width % 16, 0, `larghezza di ${ratio.id}`);
      assert.equal(ratio.height % 16, 0, `altezza di ${ratio.id}`);
    }
  });

  it("restano entro una misura ragionevole per il servizio gratuito", () => {
    for (const ratio of IMAGE_RATIOS) {
      assert.ok(ratio.width * ratio.height <= 1_400_000, ratio.id);
    }
  });

  it("un id sconosciuto non rompe niente: torna il quadrato", () => {
    assert.equal(ratioSize("inventato").id, "quadrato");
    assert.equal(ratioSize("verticale").height, 1216);
  });

  it("riconosce solo gli id veri", () => {
    assert.ok(isImageRatio("orizzontale"));
    assert.ok(!isImageRatio("panoramico"));
    assert.ok(!isImageRatio(null));
  });
});

describe("costruzione del testo", () => {
  it("mette lo stile in coda, non in testa", () => {
    const out = buildImagePrompt("un gatto sul davanzale", "acquerello");
    assert.ok(out.startsWith("un gatto sul davanzale"));
    assert.ok(out.includes("watercolour"));
  });

  it("senza stile lascia il testo com'è", () => {
    assert.equal(
      buildImagePrompt("  un   gatto  ", "nessuno"),
      "un gatto",
    );
  });

  it("normalizza gli spazi doppi e i ritorni a capo", () => {
    assert.equal(buildImagePrompt("a\n\nb   c", "nessuno"), "a b c");
  });

  it("uno stile inesistente non aggiunge niente", () => {
    assert.equal(buildImagePrompt("una casa", "sconosciuto"), "una casa");
  });

  it("ogni stile dichiarato ha un'etichetta italiana", () => {
    for (const style of IMAGE_STYLES) {
      assert.ok(style.label.length > 3, style.id);
    }
    assert.ok(isImageStyle("foto"));
    assert.ok(!isImageStyle("polaroid"));
  });
});

describe("consigli sul testo", () => {
  it("segnala una descrizione di due parole", () => {
    const advice = promptAdvice("un gatto");
    assert.equal(advice.length, 1);
    assert.match(advice[0], /breve/i);
  });

  it("tace su una descrizione ricca", () => {
    assert.deepEqual(
      promptAdvice("un gatto arancione sul davanzale al tramonto, luce calda"),
      [],
    );
  });

  it("avverte quando si chiede di scrivere qualcosa dentro l'immagine", () => {
    const advice = promptAdvice(
      "una locandina con la scritta Buon compleanno in alto",
    );
    assert.ok(advice.some((line) => /scritte/i.test(line)));
  });

  it("avverte quando la descrizione è lunghissima", () => {
    const advice = promptAdvice("parola ".repeat(200));
    assert.ok(advice.some((line) => /lunga/i.test(line)));
  });

  it("su testo vuoto non dà consigli: non c'è ancora niente da giudicare", () => {
    assert.deepEqual(promptAdvice("   "), []);
  });
});

describe("soglia di generazione", () => {
  it("blocca il vuoto e i testi di una lettera", () => {
    assert.ok(!canGenerate(""));
    assert.ok(!canGenerate("  a "));
    assert.ok(canGenerate("mare"));
  });
});

describe("limiti dichiarati", () => {
  it("sono presenti e parlano di quota, velocità e nessun salvataggio", () => {
    const text = IMAGE_LIMITS.join(" ").toLowerCase();
    assert.ok(IMAGE_LIMITS.length >= 3);
    assert.ok(text.includes("gratuito"));
    assert.ok(text.includes("8 immagini al minuto"));
    assert.ok(text.includes("non vengono salvate"));
  });
});
