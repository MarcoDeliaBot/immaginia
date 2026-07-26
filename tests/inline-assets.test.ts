import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  findInlineImages,
  inlineMime,
  inlineReport,
  inlineWeight,
  replaceInlineImages,
  SOGLIA_INLINE,
} from "../src/lib/inline-assets";

/** Un data URL finto della lunghezza voluta. */
const finta = (lunghezza: number, seme = "A") =>
  `data:image/png;base64,${seme.repeat(Math.max(1, lunghezza))}`;

const grande = finta(SOGLIA_INLINE);
const grande2 = finta(SOGLIA_INLINE, "B");
const piccola = finta(20, "C");

describe("trovare le immagini dentro il progetto", () => {
  it("in cima", () => {
    assert.deepEqual(findInlineImages({ objects: [{ type: "image", src: grande }] }), [grande]);
  });

  it("dentro un gruppo, dentro una maschera, dentro un motivo", () => {
    // Fermarsi al primo livello vuol dire ripulire meta' progetto e credere di
    // aver finito. Queste sono le tre profondita' che il progetto usa davvero.
    const albero = {
      objects: [
        { type: "group", objects: [{ type: "image", src: grande }] },
        { type: "rect", clipPath: { type: "image", src: grande2 } },
        { type: "rect", fill: { source: finta(SOGLIA_INLINE, "D") } },
      ],
    };
    assert.equal(findInlineImages(albero).length, 3);
  });

  it("la stessa immagine ripetuta si conta UNA volta", () => {
    // Duecento pagine create in blocco portano la stessa foto duecento volte:
    // caricarla una volta sola e' la differenza fra due megabyte e quattrocento.
    const albero = { objects: Array.from({ length: 200 }, () => ({ src: grande })) };
    assert.deepEqual(findInlineImages(albero), [grande]);
  });

  it("gli URL veri non si toccano", () => {
    const albero = { objects: [{ src: "https://cdn.example.com/foto.png" }, { src: "/logo.svg" }] };
    assert.deepEqual(findInlineImages(albero), []);
  });

  it("le immagini piccole restano dove sono", () => {
    // Spostare un'icona da sei kilobyte costa una richiesta di rete e un file in
    // piu' che puo' non caricare, per un guadagno che non si misura.
    assert.deepEqual(findInlineImages({ src: piccola }), []);
  });

  it("albero vuoto o strano: nessun crollo", () => {
    for (const caso of [null, undefined, 42, "testo", [], {}]) {
      assert.deepEqual(findInlineImages(caso), []);
    }
  });
});

describe("rimettere gli URL al posto delle immagini", () => {
  it("sostituisce a qualunque profondita' e conta quante", () => {
    const albero: Record<string, unknown> = {
      objects: [
        { src: grande },
        { objects: [{ src: grande2 }] },
      ],
    };
    const n = replaceInlineImages(albero, { [grande]: "https://s/1.png", [grande2]: "https://s/2.png" });
    assert.equal(n, 2);
    assert.equal((albero.objects as any[])[0].src, "https://s/1.png");
    assert.equal((albero.objects as any[])[1].objects[0].src, "https://s/2.png");
  });

  it("quello che NON e' nella mappa resta com'era", () => {
    // La scelta prudente: se un caricamento fallisce, meglio un progetto
    // pesante che un progetto con un buco al posto della foto. Il peso si
    // recupera al salvataggio dopo; un'immagine persa non torna.
    const albero: Record<string, unknown> = { objects: [{ src: grande }, { src: grande2 }] };
    const n = replaceInlineImages(albero, { [grande]: "https://s/1.png" });
    assert.equal(n, 1);
    assert.equal((albero.objects as any[])[1].src, grande2);
  });

  it("la stessa immagine ripetuta viene sostituita ovunque", () => {
    const albero: Record<string, unknown> = {
      objects: Array.from({ length: 50 }, () => ({ src: grande })),
    };
    assert.equal(replaceInlineImages(albero, { [grande]: "https://s/1.png" }), 50);
    assert.ok((albero.objects as any[]).every((o) => o.src === "https://s/1.png"));
  });

  it("mappa vuota: non tocca niente e non esplode", () => {
    const albero = { objects: [{ src: grande }] };
    assert.equal(replaceInlineImages(albero, {}), 0);
  });
});

describe("quanto pesa davvero", () => {
  it("dal base64 ai byte", () => {
    // "AAAA" -> 3 byte. E' il conto che permette di dire "4,2 MB" invece di
    // "pesante".
    assert.equal(inlineWeight("data:image/png;base64,AAAA"), 3);
    assert.equal(inlineWeight("data:image/png;base64,AAA="), 2);
    assert.equal(inlineWeight("data:image/png;base64,AA=="), 1);
  });

  it("stringa senza virgola: zero, non NaN", () => {
    assert.equal(inlineWeight("non-un-data-url"), 0);
  });

  it("il tipo si legge, e solo se e' un'immagine", () => {
    assert.equal(inlineMime("data:image/webp;base64,AAAA"), "image/webp");
    assert.equal(inlineMime("data:application/pdf;base64,AAAA"), null);
    assert.equal(inlineMime("https://esempio/x.png"), null);
  });

  it("il rapporto conta immagini distinte e byte totali", () => {
    const albero = { objects: [{ src: grande }, { src: grande }, { src: grande2 }] };
    const r = inlineReport(albero);
    assert.equal(r.immagini, 2, "la stessa immagine due volte pesa una volta sola");
    assert.ok(r.byte > 0);
  });
});
