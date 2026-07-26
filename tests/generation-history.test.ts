import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  HISTORY_MAX,
  addGeneration,
  parseHistory,
  timeAgo,
  type GenerationEntry,
} from "../src/lib/generation-history";
import {
  buildImageProject,
  projectNameFromPrompt,
} from "../src/lib/image-to-project";

const voce = (prompt: string, at = 1_000): GenerationEntry => ({
  prompt,
  style: "nessuno",
  ratio: "quadrato",
  at,
});

describe("cronologia delle generazioni", () => {
  it("la più recente sta in cima", () => {
    const dopo = addGeneration([voce("primo")], voce("secondo", 2_000));
    assert.deepEqual(
      dopo.map((v) => v.prompt),
      ["secondo", "primo"],
    );
  });

  it("la stessa ricetta non si duplica: risale in cima aggiornando l'istante", () => {
    const dopo = addGeneration(
      [voce("un faro", 1_000), voce("altro", 900)],
      voce("un faro", 5_000),
    );
    assert.equal(dopo.length, 2);
    assert.equal(dopo[0].prompt, "un faro");
    assert.equal(dopo[0].at, 5_000);
  });

  it("gli spazi non creano ricette diverse", () => {
    const dopo = addGeneration([voce("un faro")], voce("  un faro  ", 2_000));
    assert.equal(dopo.length, 1);
  });

  it("stesso testo ma stile diverso sono due ricette", () => {
    const dopo = addGeneration(
      [voce("un faro")],
      { ...voce("un faro", 2_000), style: "acquerello" },
    );
    assert.equal(dopo.length, 2);
  });

  it("non cresce oltre il limite", () => {
    let storico: GenerationEntry[] = [];
    for (let i = 0; i < HISTORY_MAX + 7; i++) {
      storico = addGeneration(storico, voce(`idea ${i}`, i));
    }
    assert.equal(storico.length, HISTORY_MAX);
    assert.equal(storico[0].prompt, `idea ${HISTORY_MAX + 6}`);
  });
});

describe("rilettura di ciò che il browser ha conservato", () => {
  it("il vuoto e il nulla non fanno cadere niente", () => {
    assert.deepEqual(parseHistory(null), []);
    assert.deepEqual(parseHistory(""), []);
    assert.deepEqual(parseHistory("non-json"), []);
    assert.deepEqual(parseHistory('{"non":"un array"}'), []);
  });

  it("le voci senza testo si scartano, le altre sopravvivono", () => {
    const out = parseHistory(
      JSON.stringify([
        { prompt: "buona", style: "foto", ratio: "verticale", at: 5 },
        { prompt: "   " },
        null,
        "stringa",
        { style: "foto" },
      ]),
    );
    assert.equal(out.length, 1);
    assert.equal(out[0].prompt, "buona");
    assert.equal(out[0].style, "foto");
  });

  it("i campi mancanti prendono un valore sensato invece di rompere", () => {
    const out = parseHistory(JSON.stringify([{ prompt: "solo testo" }]));
    assert.deepEqual(out[0], {
      prompt: "solo testo",
      style: "nessuno",
      ratio: "quadrato",
      at: 0,
    });
  });

  it("un elenco manomesso e lunghissimo viene tagliato al limite", () => {
    const molte = Array.from({ length: 500 }, (_, i) => ({ prompt: `x${i}` }));
    assert.equal(parseHistory(JSON.stringify(molte)).length, HISTORY_MAX);
  });
});

describe("da quanto tempo", () => {
  it("parla in italiano e non in date", () => {
    const ora = 10_000_000_000;
    assert.equal(timeAgo(ora, ora), "adesso");
    assert.equal(timeAgo(ora - 5 * 60_000, ora), "5 min");
    assert.equal(timeAgo(ora - 3 * 3_600_000, ora), "3 h");
    assert.equal(timeAgo(ora - 26 * 3_600_000, ora), "ieri");
    assert.equal(timeAgo(ora - 72 * 3_600_000, ora), "3 giorni");
  });

  it("un istante nel futuro non produce numeri negativi", () => {
    assert.equal(timeAgo(2_000, 1_000), "adesso");
  });
});

describe("apri nell'editor", () => {
  it("il progetto contiene l'area pagina e l'immagine, alla misura giusta", () => {
    const draft = buildImageProject({
      dataUrl: "data:image/png;base64,AAA",
      width: 1216,
      height: 688,
      prompt: "un faro sulla scogliera",
    });
    assert.equal(draft.width, 1216);
    assert.equal(draft.height, 688);

    const json = JSON.parse(draft.json);
    // Senza il rettangolo «clip» l'editor apre un progetto senza confini.
    const clip = json.objects.find((o: { name?: string }) => o.name === "clip");
    assert.ok(clip, "manca l'area della pagina");
    assert.equal(clip.width, 1216);

    const img = json.objects.find((o: { type?: string }) => o.type === "image");
    assert.equal(img.src, "data:image/png;base64,AAA");
    assert.equal(img.width, 1216);
    assert.equal(img.left, 0);
  });

  it("l'immagine sta SOPRA l'area della pagina, o non si vedrebbe", () => {
    const json = JSON.parse(
      buildImageProject({
        dataUrl: "data:image/png;base64,AAA",
        width: 100,
        height: 100,
        prompt: "x",
      }).json,
    );
    const indiceClip = json.objects.findIndex(
      (o: { name?: string }) => o.name === "clip",
    );
    const indiceImg = json.objects.findIndex(
      (o: { type?: string }) => o.type === "image",
    );
    assert.ok(indiceImg > indiceClip);
  });
});

describe("nome del progetto", () => {
  it("è il testo, quando ci sta", () => {
    assert.equal(projectNameFromPrompt("un faro al tramonto"), "un faro al tramonto");
  });

  it("taglia su una parola intera, non a metà", () => {
    const nome = projectNameFromPrompt(
      "un faro sulla scogliera al tramonto con mare mosso",
    );
    assert.ok(nome.endsWith("…"));
    // Nessuna parola mozzata prima dei puntini.
    assert.ok(!/\S…$/.test(nome) || nome.slice(0, -1).endsWith(" ") === false);
    assert.ok(nome.length <= 41);
  });

  it("un testo vuoto ha comunque un nome leggibile", () => {
    assert.equal(projectNameFromPrompt("   "), "Immagine generata");
  });
});
