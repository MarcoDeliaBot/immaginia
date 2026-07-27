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

describe("campi che portano immagini in linea", () => {
  it("trova le immagini anche nei campi NOSTRI, non solo in quelli di Fabric", () => {
    // Il buco trovato il 27/7 dai numeri della bonifica: 16 progetti contenevano
    // `data:image/` e ne veniva estratta UNA. Mancavano i due campi nostri.
    const foto = finta(SOGLIA_INLINE + 10, "A");
    const logo = finta(SOGLIA_INLINE + 10, "B");
    const progetto = {
      objects: [
        { type: "rect", frameImageSrc: foto },
        { type: "image", src: finta(SOGLIA_INLINE + 10, "C") },
      ],
      watermarkConfig: { kind: "logo", logoDataUrl: logo },
    };
    const trovate = findInlineImages(progetto);
    assert.ok(trovate.includes(foto), "la foto dentro una cornice deve essere trovata");
    assert.ok(trovate.includes(logo), "il logo della filigrana deve essere trovato");
    assert.equal(trovate.length, 3);
  });

  it("e le sostituisce, altrimenti trovarle non servirebbe a niente", () => {
    const foto = finta(SOGLIA_INLINE + 10, "A");
    const logo = finta(SOGLIA_INLINE + 10, "B");
    const progetto = {
      objects: [{ type: "rect", frameImageSrc: foto }],
      watermarkConfig: { logoDataUrl: logo },
    };
    const quante = replaceInlineImages(progetto, {
      [foto]: "https://cdn/foto.png",
      [logo]: "https://cdn/logo.jpg",
    });
    assert.equal(quante, 2);
    assert.equal(progetto.objects[0].frameImageSrc, "https://cdn/foto.png");
    assert.equal(progetto.watermarkConfig.logoDataUrl, "https://cdn/logo.jpg");
  });

  it("ogni campo dichiarato in JSON_KEYS che porta immagini è coperto", () => {
    // Il difetto vero non è stato dimenticare due campi: è stato non avere niente
    // che se ne accorgesse. Se domani qualcuno aggiunge un campo che può
    // contenere un `data:` URL e non lo copre, questo test glielo dice.
    const noti = ["src", "source", "frameImageSrc", "logoDataUrl"];
    for (const campo of noti) {
      const url = finta(SOGLIA_INLINE + 10, "Z");
      const trovate = findInlineImages({ objects: [{ [campo]: url }] });
      assert.deepEqual(trovate, [url], `il campo "${campo}" non viene guardato`);
    }
  });

  it("entra nelle pagine di un progetto MULTIPAGINA, che sono stringhe", () => {
    // Il buco piu' grosso: `{v:2, pages:[{json:"…"}]}` — quel `json` e' una
    // STRINGA, e chi percorre gli oggetti dentro non ci entra mai. Tutte le
    // immagini dei deck e delle pagine create in blocco erano invisibili.
    const foto = finta(SOGLIA_INLINE + 10, "P");
    const progetto = {
      v: 2,
      pages: [
        { id: "p1", name: "Uno", json: JSON.stringify({ objects: [{ src: foto }] }) },
        { id: "p2", name: "Due", json: "" },
      ],
    };
    assert.deepEqual(findInlineImages(progetto), [foto]);
  });

  it("e riscrive la pagina, altrimenti la sostituzione andrebbe persa", () => {
    // Sostituire dentro una copia e non rimetterla al suo posto sarebbe il modo
    // piu' silenzioso di non fare niente: il conteggio direbbe «fatto» e il
    // database resterebbe identico.
    const foto = finta(SOGLIA_INLINE + 10, "P");
    const progetto = {
      v: 2,
      pages: [{ id: "p1", json: JSON.stringify({ objects: [{ src: foto }] }) }],
    };
    const quante = replaceInlineImages(progetto, { [foto]: "https://cdn/f.png" });
    assert.equal(quante, 1);
    const dentro = JSON.parse(progetto.pages[0].json) as {
      objects: { src: string }[];
    };
    assert.equal(dentro.objects[0].src, "https://cdn/f.png");
    assert.ok(!progetto.pages[0].json.includes("data:image/"), "il base64 deve sparire");
  });

  it("una stringa che somiglia a JSON ma non lo e' non manda in errore", () => {
    const progetto = { nota: '{ questo non e" JSON data:image/png }' };
    assert.deepEqual(findInlineImages(progetto), []);
    assert.equal(replaceInlineImages(progetto, {}), 0);
  });

  it("non prova ad aprire le stringhe che non contengono immagini", () => {
    // Senza questa condizione si tenterebbe di interpretare ogni stringa lunga
    // del progetto: su un disegno con molto testo, lavoro sprecato a ogni
    // salvataggio.
    const testoLungo = `{${"parole ".repeat(2000)}}`;
    assert.deepEqual(findInlineImages({ testo: testoLungo }), []);
  });
});
