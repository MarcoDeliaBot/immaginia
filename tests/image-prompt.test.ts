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

  RITMO_GENERAZIONE,
} from "../src/lib/image-prompt";
import { TETTO_IMMAGINI_PRO } from "../src/lib/immagini-tenute";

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
  it("sono presenti e parlano di quota e velocità", () => {
    const text = IMAGE_LIMITS.join(" ").toLowerCase();
    assert.ok(IMAGE_LIMITS.length >= 3);
    assert.ok(text.includes("gratuito"));
    assert.ok(
      text.includes(`${RITMO_GENERAZIONE.quante} immagini ogni ${RITMO_GENERAZIONE.ogniMinuti} minuti`),
      "il ritmo dichiarato deve essere quello applicato",
    );
  });

  // ── LA CONSERVAZIONE SI DICHIARA PER INTERO (voce 58, 7/8) ────────────────
  // ⚠️ Questa prova pretendeva `non vengono salvate`, cioè la frase esatta di
  // quando le immagini si perdevano per TUTTI. Dal momento in cui il Pro le
  // conserva, quella frase è diventata falsa per metà delle persone — e la
  // prova sarebbe caduta sulla PAROLA invece che sul fatto: rossa per una cosa
  // giusta. È la stessa famiglia dell'`aria-label="menu"` del 27/7.
  //
  // Adesso pretende che siano dichiarati **entrambi** i casi. Il motivo non è
  // simmetria: questa lista vive sotto il titolo «Che cosa aspettarsi,
  // onestamente», e dichiararne uno solo è esattamente il difetto — chi paga
  // leggerebbe che perde le sue immagini mentre il server gliele conserva.
  it("dice che cosa succede SENZA abbonamento e che cosa succede CON", () => {
    const text = IMAGE_LIMITS.join(" ").toLowerCase();
    assert.ok(
      text.includes("non restano sui nostri server"),
      "manca il caso di chi non paga",
    );
    assert.ok(text.includes("con il pro le teniamo noi"), "manca il caso del Pro");
    // Il numero non si scrive a mano in due posti: se il tetto cambia, questa
    // riga deve cadere invece di lasciare una promessa vecchia in pagina.
    assert.ok(
      text.includes(`ultime ${TETTO_IMMAGINI_PRO}`),
      `la frase deve nominare il tetto vero (${TETTO_IMMAGINI_PRO})`,
    );
  });
});
