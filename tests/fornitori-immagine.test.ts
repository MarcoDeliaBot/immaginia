// ─────────────────────────────────────────────────────────────────────────────
// LA MISURA CHIESTA ARRIVA AL FORNITORE — O NON SI PARTE (voce 106, 13/8).
//
// ⚠️ IL CONTROLLO POSITIVO È IL CUORE DI QUESTO FILE, non un contorno.
// Un finto fornitore riproduce il contratto vero di `fal-ai/flux/schnell`:
// legge SOLO `image_size` e, se non lo trova, produce il suo predefinito. Gli
// si passa prima il payload VECCHIO (`width`/`height`) e si pretende che sbagli
// la misura, poi quello nuovo e si pretende che la azzecchi.
//
// Senza il primo dei due, questo file sarebbe verde anche cancellando la
// correzione: proverebbe che `image_size` funziona, non che `width`/`height`
// non funzionava. Ed è quest'ultima la cosa che è costata la voce 106 due volte.
// ─────────────────────────────────────────────────────────────────────────────

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { IMAGE_RATIOS } from "@/lib/image-prompt";
import { confrontaProporzioni } from "@/lib/proporzioni-immagine";
import {
  FAL,
  FAL_LATO_MASSIMO,
  FORNITORI_SCARTATI,
  SPACE,
  rigaDiRegistro,
  type ContrattoFornitore,
} from "@/lib/fornitori-immagine";

// ── Il finto fornitore: il contratto di fal, e nient'altro ─────────────────
//
// Fedele a ciò che è scritto nello schema letto il 13/8: `image_size` è o una
// parola o un oggetto {width, height}; `width` e `height` in cima NON esistono,
// e un campo che non esiste non è un errore — è un campo scartato in silenzio.
const PREDEFINITO_FAL = { width: 1024, height: 768 }; // `landscape_4_3`

const PAROLE_FAL: Record<string, { width: number; height: number }> = {
  square_hd: { width: 1024, height: 1024 },
  square: { width: 512, height: 512 },
  portrait_4_3: { width: 768, height: 1024 },
  portrait_16_9: { width: 576, height: 1024 },
  landscape_4_3: { width: 1024, height: 768 },
  landscape_16_9: { width: 1024, height: 576 },
};

const fintoFal = (payload: Record<string, unknown>) => {
  const misura = payload.image_size;
  if (typeof misura === "string") return PAROLE_FAL[misura] ?? PREDEFINITO_FAL;
  if (
    misura &&
    typeof misura === "object" &&
    Number.isInteger((misura as { width?: unknown }).width) &&
    Number.isInteger((misura as { height?: unknown }).height)
  ) {
    const { width, height } = misura as { width: number; height: number };
    return { width, height };
  }
  return PREDEFINITO_FAL;
};

describe("il finto fornitore riproduce il contratto vero", () => {
  it("senza image_size produce il predefinito, qualunque altra cosa gli si dia", () => {
    assert.deepEqual(fintoFal({}), PREDEFINITO_FAL);
    assert.deepEqual(fintoFal({ prompt: "un gatto" }), PREDEFINITO_FAL);
  });

  it("con image_size a oggetto produce esattamente quella misura", () => {
    assert.deepEqual(
      fintoFal({ image_size: { width: 1216, height: 688 } }),
      { width: 1216, height: 688 },
    );
  });

  it("con image_size a parola produce la misura di quella parola", () => {
    assert.deepEqual(fintoFal({ image_size: "square_hd" }), { width: 1024, height: 1024 });
  });
});

// ── IL CONTROLLO POSITIVO ──────────────────────────────────────────────────
describe("il payload vecchio sbagliava la misura, quello nuovo la azzecca", () => {
  for (const preset of IMAGE_RATIOS) {
    const chiesta = { width: preset.width, height: preset.height };

    it(`«${preset.label}»: width/height in cima venivano scartati`, () => {
      // Esattamente ciò che la rotta mandava fino al 13/8.
      const vecchio = { num_inference_steps: 4, width: preset.width, height: preset.height };
      const ricevuta = fintoFal(vecchio);
      assert.deepEqual(
        ricevuta,
        PREDEFINITO_FAL,
        "il fornitore ha usato il predefinito: i due campi non sono mai arrivati",
      );
      // ⚠️ E QUI SI VEDE PERCHÉ IL CONTROLLO A VALLE NON BASTAVA.
      // Su quattro preset su cinque il rifiuto sarebbe scattato. Su
      // «Cartolina 4:3» no: 1184 × 896 è rapporto 1,3214 e il predefinito
      // `landscape_4_3` è 1024 × 768, cioè 1,3333 — scarto 0,90 %, dentro la
      // tolleranza del 5 %. La verifica a byte confronta le PROPORZIONI, non le
      // misure: avrebbe consegnato un'immagine più piccola di quella chiesta
      // senza dire niente a nessuno.
      //
      // Un controllo che guarda la forma non può accorgersi di una taglia
      // sbagliata. È la ragione per cui la correzione sta a monte, nella
      // richiesta, e non in un rifiuto più severo.
      assert.equal(
        confrontaProporzioni(chiesta, ricevuta).ok,
        preset.id === "cartolina",
        preset.id === "cartolina"
          ? "il rapporto combacia per caso: il rifiuto NON scatta, e l'immagine sbagliata passa"
          : "la proporzione ricevuta non è quella chiesta, quindi il rifiuto scatta",
      );
    });

    it(`«${preset.label}»: image_size arriva, e la misura è esatta`, () => {
      const parametri = FAL.misuraIn(chiesta);
      assert.ok(parametri, "fal-ai sa esprimere questo preset");
      const ricevuta = fintoFal(parametri);
      assert.deepEqual(ricevuta, chiesta, "misura ricevuta identica a quella chiesta");
      assert.equal(confrontaProporzioni(chiesta, ricevuta).ok, true);
    });
  }
});

describe("il buco che il controllo a valle non vede", () => {
  it("«Cartolina 4:3» col predefinito ha lo stesso rapporto ma non la stessa taglia", () => {
    const chiesta = { width: 1184, height: 896 };
    const esito = confrontaProporzioni(chiesta, PREDEFINITO_FAL);
    assert.equal(esito.ok, true, "la forma combacia");
    assert.ok(esito.scarto < 0.01, "lo scarto è sotto l'1 %");
    assert.notDeepEqual(
      PREDEFINITO_FAL,
      chiesta,
      "…ma l'immagine è 1024 × 768 invece di 1184 × 896: un terzo di pixel in meno",
    );
  });
});

describe("il contratto di fal-ai", () => {
  it("non nomina mai width/height in cima: sono i campi che non esistono", () => {
    for (const preset of IMAGE_RATIOS) {
      const parametri = FAL.misuraIn({ width: preset.width, height: preset.height });
      assert.ok(parametri);
      assert.equal("width" in parametri, false, `«${preset.label}» non deve portare width in cima`);
      assert.equal("height" in parametri, false, `«${preset.label}» non deve portare height in cima`);
      assert.deepEqual(parametri, {
        image_size: { width: preset.width, height: preset.height },
      });
    }
  });

  it("rifiuta le misure che lo schema non accetta, invece di provarci", () => {
    assert.equal(FAL.misuraIn({ width: 0, height: 1024 }), null);
    assert.equal(FAL.misuraIn({ width: -1216, height: 688 }), null);
    assert.equal(FAL.misuraIn({ width: 1216.5, height: 688 }), null);
    assert.equal(FAL.misuraIn({ width: Number.NaN, height: 688 }), null);
    assert.equal(FAL.misuraIn({ width: FAL_LATO_MASSIMO + 1, height: 688 }), null);
    assert.notEqual(FAL.misuraIn({ width: FAL_LATO_MASSIMO, height: 688 }), null);
  });
});

describe("tutte e due le strade sanno fare tutti i preset", () => {
  const strade: ContrattoFornitore[] = [FAL, SPACE];
  for (const strada of strade) {
    for (const preset of IMAGE_RATIOS) {
      it(`${strada.id} sa esprimere «${preset.label}»`, () => {
        assert.notEqual(
          strada.misuraIn({ width: preset.width, height: preset.height }),
          null,
          "un preset che una strada non sa esprimere non va offerto nell'interfaccia",
        );
      });
    }
  }

  it("lo Space parla per posizione, quindi width/height sono giusti PROPRIO lì", () => {
    assert.deepEqual(SPACE.misuraIn({ width: 688, height: 1216 }), {
      width: 688,
      height: 1216,
    });
  });
});

describe("le prove sono scritte, non ricordate", () => {
  for (const fornitore of [FAL, SPACE]) {
    it(`${fornitore.id} porta l'indirizzo e la data di ciò che dichiara`, () => {
      assert.match(fornitore.prova, /https?:\/\//, "c'è l'indirizzo da rileggere");
      assert.match(fornitore.prova, /\d{1,2}\/\d{1,2}\/20\d\d/, "c'è il giorno in cui è stato letto");
    });
  }

  it("gli scartati dicono se sono stati misurati o soltanto sospettati", () => {
    assert.ok(FORNITORI_SCARTATI.length >= 5);
    for (const scartato of FORNITORI_SCARTATI) {
      assert.match(
        scartato.perche,
        /^(MISURATO|NON VERIFICATO):/,
        `«${scartato.id}» deve dire da quale delle due parti sta`,
      );
    }
  });

  it("«auto» è fra gli scartati, ed è misurato", () => {
    const auto = FORNITORI_SCARTATI.find((f) => f.id === "auto");
    assert.ok(auto, "«auto» non deve tornare per distrazione");
    assert.match(auto.perche, /^MISURATO:/);
  });
});

describe("la riga di registro", () => {
  it("porta chi ha risposto, che cosa è stato chiesto e che cosa è arrivato", () => {
    const riga = rigaDiRegistro(FAL, { width: 1216, height: 688 }, { width: 1024, height: 1024 });
    assert.match(riga, /fornitore=fal-ai/);
    assert.match(riga, /modello=black-forest-labs\/FLUX\.1-schnell/);
    assert.match(riga, /chiesta=1216x688/);
    assert.match(riga, /ricevuta=1024x1024/);
  });

  it("dice «non-misurabile» invece di inventare due numeri", () => {
    const riga = rigaDiRegistro(SPACE, { width: 896, height: 1184 }, null);
    assert.match(riga, /ricevuta=non-misurabile/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO SULLA ROTTA.
//
// Tutto ciò che sta sopra prova un modulo puro, e resterebbe verde anche se
// domani qualcuno riscrivesse la rotta com'era il 12/8: `provider: "auto"` e i
// due parametri generici. È successo davvero, ed è il motivo per cui la voce
// 106 è stata aperta due volte.
//
// Qui si guarda il sorgente della rotta. È una misura grossolana — legge del
// testo, non esegue niente — ma è l'unica che vede *quel* ritorno indietro,
// perché la prova in browser finge la rotta a livello di rete e quindi il
// corpo mandato al fornitore non lo attraversa mai.
//
// ⚠️ L'ultimo caso è il CONTROLLO POSITIVO: se il filtro smettesse di trovare
// anche una stringa che c'è di sicuro, i due divieti qui sopra passerebbero per
// il motivo sbagliato — «non l'ho trovata» invece di «non c'è».
// ─────────────────────────────────────────────────────────────────────────────
const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SORGENTE_ROTTA = readFileSync(
  path.join(RADICE, "src", "app", "api", "[[...route]]", "ai.ts"),
  "utf8",
);

describe("la rotta chiede la misura nella lingua del fornitore", () => {
  it("il modello è quello vero e nessun ponte morto è tornato", () => {
    // 17/8: il fornitore non si inchioda più da nessuna parte. Il ponte
    // fal-ai è morto il 16/8 e «auto» scritto a mano delega a un'impostazione
    // fuori dal repository: entrambe le forme restano vietate. Quel che la
    // rotta DEVE continuare a fare è nominare il modello VERO (quello del
    // contratto) e passare i parametri del contratto, non i suoi.
    assert.ok(
      SORGENTE_ROTTA.includes("model: FAL.modello"),
      "la rotta deve usare il modello del contratto",
    );
    assert.equal(
      SORGENTE_ROTTA.includes("provider:"),
      false,
      "né il ponte fal-ai né «auto»: il router sceglie il trasporto VIVO",
    );
  });

  it("passa dal contratto, invece di costruire i parametri a mano", () => {
    assert.ok(SORGENTE_ROTTA.includes("FAL.misuraIn"), "la misura viene dal contratto");
    assert.ok(SORGENTE_ROTTA.includes("SPACE.misuraIn"), "anche il ripiego passa di lì");
  });

  it("non manda più width/height come parametri al modello", () => {
    assert.equal(
      SORGENTE_ROTTA.includes("width: size.width"),
      false,
      "`width` non esiste nello schema del fornitore: mandarlo è il difetto della voce 106",
    );
    assert.equal(SORGENTE_ROTTA.includes("height: size.height"), false);
  });

  it("il filtro sa vedere: una stringa che c'è di sicuro viene trovata", () => {
    assert.ok(
      SORGENTE_ROTTA.includes("generate-image"),
      "se questo caso è rosso, i tre qui sopra non provano niente",
    );
  });
});
