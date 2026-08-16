import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { leggiTutti, riempiCelle } from "../src/features/editor/utils/frame-fill-run";
import {
  clampFocus,
  coverScale,
  fotoNellaCornice,
  frameTransform,
  initialPlacement,
  panPlacement,
  refitPlacement,
  zoomOf,
  zoomPlacement,
  type Box,
  type FramePlacement,
} from "../src/features/editor/utils/frame-fit";

/**
 * L'unica invariante che conta davvero: dentro la cornice non deve MAI
 * comparire un pezzo scoperto. Ogni test qui sotto, alla fine, chiede questo.
 */
const copreTutto = (frame: Box, image: Box, placement: FramePlacement) => {
  const { scale, tx, ty } = frameTransform(frame, image, placement);
  const w = image.width * scale;
  const h = image.height * scale;
  assert.ok(tx <= 1e-9, `bordo sinistro scoperto (tx=${tx})`);
  assert.ok(ty <= 1e-9, `bordo alto scoperto (ty=${ty})`);
  assert.ok(tx + w >= frame.width - 1e-9, `bordo destro scoperto (tx+w=${tx + w})`);
  assert.ok(ty + h >= frame.height - 1e-9, `bordo basso scoperto (ty+h=${ty + h})`);
};

describe("copri tutto, mai un buco", () => {
  it("prende il rapporto maggiore, non il minore", () => {
    // Foto panoramica in una cornice quadrata: deve riempire l'altezza e
    // sbordare di lato. Col minimo starebbe dentro lasciando due bande vuote.
    assert.equal(coverScale({ width: 100, height: 100 }, { width: 400, height: 200 }), 0.5);
    assert.equal(coverScale({ width: 100, height: 100 }, { width: 200, height: 400 }), 0.5);
  });

  it("il primo inserimento centra la foto", () => {
    const frame = { width: 200, height: 200 };
    const image = { width: 800, height: 400 };
    const placement = initialPlacement(frame, image);
    const { tx, ty } = frameTransform(frame, image, placement);
    // Alta 400 × 0.5 = 200: esatta in altezza, quindi nessuno spostamento.
    assert.equal(ty, 0);
    // Larga 800 × 0.5 = 400 in una cornice da 200: sborda 100 per parte.
    assert.equal(tx, -100);
    copreTutto(frame, image, placement);
  });

  it("cornice e foto con le stesse proporzioni: combacia esatta", () => {
    const frame = { width: 300, height: 150 };
    const image = { width: 1200, height: 600 };
    const t = frameTransform(frame, image, initialPlacement(frame, image));
    assert.equal(t.tx, 0);
    assert.equal(t.ty, 0);
  });

  it("misure assurde non producono NaN nella matrice", () => {
    // Un'immagine ancora senza dimensioni naturali arriva a zero: se questa
    // funzione tornasse NaN, Fabric disegnerebbe il nulla senza un errore.
    const t = frameTransform({ width: 0, height: 0 }, { width: 0, height: 0 }, {
      scale: 0,
      focusX: 0.5,
      focusY: 0.5,
    });
    assert.ok(Number.isFinite(t.scale) && Number.isFinite(t.tx) && Number.isFinite(t.ty));
  });
});

describe("spostare la foto dentro la cornice", () => {
  const frame = { width: 200, height: 200 };
  const image = { width: 800, height: 400 };

  it("si sposta, e la cornice resta coperta", () => {
    const start = initialPlacement(frame, image);
    const moved = panPlacement(frame, image, start, 40, 0);
    assert.ok(moved.focusX < start.focusX, "trascinando a destra si vede la parte sinistra");
    copreTutto(frame, image, moved);
  });

  it("non si può trascinare oltre il bordo", () => {
    // Diecimila pixel: molto più della foto. Deve fermarsi al bordo, non
    // uscire lasciando metà cornice vuota. Trascinando a destra si arriva al
    // bordo SINISTRO della foto, cioè tx = 0.
    const destra = panPlacement(frame, image, initialPlacement(frame, image), 10_000, 10_000);
    copreTutto(frame, image, destra);
    assert.equal(frameTransform(frame, image, destra).tx, 0);

    const sinistra = panPlacement(frame, image, initialPlacement(frame, image), -10_000, 0);
    copreTutto(frame, image, sinistra);
    const t = frameTransform(frame, image, sinistra);
    assert.equal(t.tx + image.width * t.scale, frame.width);
  });

  it("sul lato in cui la foto combacia non ci si muove per niente", () => {
    // Alta esatta: qualunque spostamento verticale scoprirebbe il bordo.
    const start = initialPlacement(frame, image);
    const su = panPlacement(frame, image, start, 0, 60);
    assert.equal(su.focusY, start.focusY);
  });

  it("cento piccoli spostamenti valgono uno grande: nessuna deriva", () => {
    // È il motivo per cui si salva il punto a fuoco e non i pixel: sommando
    // spostamenti si accumulerebbe l'errore, e la foto scivolerebbe da sola.
    let a = initialPlacement(frame, image);
    for (let i = 0; i < 100; i++) a = panPlacement(frame, image, a, 0.5, 0);
    const b = panPlacement(frame, image, initialPlacement(frame, image), 50, 0);
    assert.ok(Math.abs(a.focusX - b.focusX) < 1e-9, `${a.focusX} vs ${b.focusX}`);
  });
});

describe("ingrandire la foto dentro la cornice", () => {
  const frame = { width: 200, height: 200 };
  const image = { width: 800, height: 400 };

  it("il fattore 1 vuol dire «coperta esatta», su qualunque foto", () => {
    const uno = zoomPlacement(frame, image, initialPlacement(frame, image), 1);
    assert.equal(zoomOf(frame, image, uno), 1);
    const altra = { width: 137, height: 991 };
    const uno2 = zoomPlacement(frame, altra, initialPlacement(frame, altra), 1);
    assert.equal(zoomOf(frame, altra, uno2), 1);
  });

  it("sotto 1 non si scende: sarebbe un buco", () => {
    const stretta = zoomPlacement(frame, image, initialPlacement(frame, image), 0.2);
    assert.equal(zoomOf(frame, image, stretta), 1);
    copreTutto(frame, image, stretta);
  });

  it("ingrandendo si guadagna margine anche sul lato che combaciava", () => {
    const grande = zoomPlacement(frame, image, initialPlacement(frame, image), 2);
    const mosso = panPlacement(frame, image, grande, 0, 30);
    assert.notEqual(mosso.focusY, grande.focusY);
    copreTutto(frame, image, mosso);
  });
});

describe("la cornice cambia misura: taglia, non tira", () => {
  const image = { width: 800, height: 400 };

  it("rimpicciolendo la cornice la foto resta grande uguale", () => {
    const prima = { width: 200, height: 200 };
    const posata = initialPlacement(prima, image);
    const dopo = refitPlacement({ width: 100, height: 100 }, image, posata);
    assert.equal(dopo.scale, posata.scale, "la foto non deve rimpicciolire con la cornice");
    copreTutto({ width: 100, height: 100 }, image, dopo);
  });

  it("allargando oltre quanto la foto copre, l'ingrandimento sale del minimo", () => {
    const prima = { width: 200, height: 200 };
    const posata = initialPlacement(prima, image);
    const grande = { width: 1600, height: 1600 };
    const dopo = refitPlacement(grande, image, posata);
    assert.ok(dopo.scale > posata.scale, "senza crescere comparirebbe il buco");
    assert.equal(dopo.scale, coverScale(grande, image), "cresce del minimo, non a caso");
    copreTutto(grande, image, dopo);
  });

  it("dopo il taglio il punto a fuoco rientra da solo", () => {
    const largo = { width: 400, height: 100 };
    const spostata = panPlacement(largo, image, initialPlacement(largo, image), 10_000, 0);
    // La cornice diventa alta e stretta: il vecchio punto a fuoco sarebbe
    // fuori, e senza rientro si vedrebbe il bordo destro scoperto.
    const stretto = { width: 100, height: 400 };
    copreTutto(stretto, image, refitPlacement(stretto, image, spostata));
  });

  it("clampFocus non tocca un piazzamento già valido", () => {
    const frame = { width: 200, height: 200 };
    const posata = initialPlacement(frame, image);
    assert.deepEqual(clampFocus(frame, image, posata), posata);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LA FOTO E' DAVVERO ENTRATA NELLA CORNICE? (voce 95)
//
// ⚠️ E' LA DECISIONE CHE `fillFrameWithImage` PRENDEVA E NON DICEVA A NESSUNO.
// Quella funzione tornava `true` **subito dopo aver messo in coda** il
// caricamento (`fabric.util.loadImage`), e il suo callback, davanti a un
// caricamento fallito, faceva un `return` nudo: niente disegno, niente
// salvataggio, niente messaggio. `true` voleva dire «c'e' una cornice e ho
// cominciato», ma il tipo diceva `boolean` e chi chiamava leggeva «fatto» —
// lo stesso difetto che la voce 95 aveva chiuso su `addImage`.
//
// La parte che si puo' provare senza un browser e' questa: dato il risultato
// del caricamento, la foto entra o no, e con che posa. `fabric` qui non c'e',
// ed e' il motivo per cui questa decisione vive in `frame-fit.ts` — il file
// puro — invece che dentro il callback.
//
// ⚠️ SI GUARDANO ENTRAMBI I LATI, non solo la larghezza: il callback
// controllava `!image?.width`, ma `paint()` rifiutava anche altezza zero
// (`if (!size.width || !size.height) return false`) e quel `false` non lo
// leggeva nessuno. Le due guardie erano due, e la risposta era una sola:
// silenzio.
// ─────────────────────────────────────────────────────────────────────────────
describe("la foto caricata dentro la cornice (voce 95)", () => {
  const cornice: Box = { width: 200, height: 100 };

  it("un caricamento fallito non entra: `null` non e' una foto", () => {
    assert.deepEqual(fotoNellaCornice(null, cornice), { entra: false });
    assert.deepEqual(fotoNellaCornice(undefined, cornice), { entra: false });
  });

  it("larghezza zero non entra: era il ramo che tornava in silenzio", () => {
    assert.deepEqual(fotoNellaCornice({ width: 0, height: 80 }, cornice), {
      entra: false,
    });
  });

  it("altezza zero non entra: `paint` la rifiutava e nessuno lo diceva", () => {
    assert.deepEqual(fotoNellaCornice({ width: 120, height: 0 }, cornice), {
      entra: false,
    });
  });

  it("una foto vera entra, e porta con se' la misura e la posa iniziale", () => {
    const esito = fotoNellaCornice({ width: 400, height: 400 }, cornice);
    assert.equal(esito.entra, true);
    if (!esito.entra) return;
    assert.deepEqual(esito.misura, { width: 400, height: 400 });
    // La posa e' quella di sempre: la decisione estratta non ne inventa una
    // nuova, altrimenti le foto gia' dentro le cornici si sposterebbero.
    assert.deepEqual(
      esito.placement,
      initialPlacement(cornice, { width: 400, height: 400 }),
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// RIEMPIRE LE CELLE DI UN COLLAGE, E DIRE LA VERITA' SU QUANTE (voce 95)
//
// ⚠️ IL NUMERO ERA DECISO PRIMA CHE PARTISSE UN SOLO CARICAMENTO.
// `fillEmptyFrames` calcolava `count = Math.min(celle, urls)` e tornava QUELLO,
// subito, in modo sincrono. Il pannello lo stampava come «{n} foto inserite».
// Dentro il callback, una foto illeggibile faceva `finish(); return;` — cioe'
// contava lo stesso verso il salvataggio — quindi con tre foto di cui due rotte
// si leggeva «3 foto inserite» davanti a un collage con una foto sola.
//
// Era stato dichiarato come permesso nel censimento, con un commento che
// spiegava il difetto invece di chiuderlo: un permesso cosi' rende VERDE una
// prova su un guasto noto, ed e' peggio del guasto — perche' toglie anche
// l'unica cosa che lo avrebbe fatto ricomparire.
//
// Qui si prova la corsa, non la geometria: `dipingi` e' iniettabile, quindi il
// comportamento — quante entrano, quando si salva, cosa succede se una solleva
// — si guarda senza un browser. Il disegno vero e' provato in `e2e`.
// ─────────────────────────────────────────────────────────────────────────────
describe("riempire le celle di un collage (voce 95)", () => {
  it("torna quante foto sono ENTRATE, non quante ne ha cominciate", async () => {
    const esito = await riempiCelle({
      celle: ["a", "b", "c"],
      urls: ["1", "2", "3"],
      dipingi: async (_cella, url) => url !== "2",
      salva: () => {},
    });
    assert.deepEqual(esito, { entrate: 2, tentate: 3 });
  });

  it("se non entra NESSUNA foto non si dichiara nessun successo", async () => {
    let salvato = 0;
    const esito = await riempiCelle({
      celle: ["a"],
      urls: ["1"],
      dipingi: async () => false,
      salva: () => {
        salvato += 1;
      },
    });
    assert.deepEqual(esito, { entrate: 0, tentate: 1 });
    assert.equal(salvato, 0, "niente e' cambiato: non si scrive un passo di Annulla per nulla");
  });

  it("un caricamento che SOLLEVA conta come non entrata, e non ferma gli altri", async () => {
    const esito = await riempiCelle({
      celle: ["a", "b"],
      urls: ["1", "2"],
      dipingi: async (_cella, url) => {
        if (url === "1") throw new Error("rete caduta");
        return true;
      },
      salva: () => {},
    });
    assert.deepEqual(esito, { entrate: 1, tentate: 2 });
  });

  it("il salvataggio arriva DOPO che tutti i caricamenti sono rientrati", async () => {
    const sblocca: ((entrata: boolean) => void)[] = [];
    let salvato = 0;
    const corsa = riempiCelle({
      celle: ["a", "b"],
      urls: ["1", "2"],
      dipingi: () =>
        new Promise<boolean>((r) => {
          sblocca.push(r);
        }),
      salva: () => {
        salvato += 1;
      },
    });
    for (let giro = 0; giro < 10; giro += 1) await Promise.resolve();
    assert.equal(sblocca.length, 2, "partono tutte e due");
    sblocca[0](true);
    for (let giro = 0; giro < 10; giro += 1) await Promise.resolve();
    assert.equal(salvato, 0, "col secondo ancora per strada non si salva");
    sblocca[1](true);
    assert.deepEqual(await corsa, { entrate: 2, tentate: 2 });
    assert.equal(salvato, 1, "e si salva UNA volta sola, non una per foto");
  });

  it("senza celle o senza foto non succede niente, e non si salva", async () => {
    let salvato = 0;
    const salva = () => {
      salvato += 1;
    };
    assert.deepEqual(
      await riempiCelle({ celle: [], urls: ["1"], dipingi: async () => true, salva }),
      { entrate: 0, tentate: 0 },
    );
    assert.deepEqual(
      await riempiCelle({ celle: ["a"], urls: [], dipingi: async () => true, salva }),
      { entrate: 0, tentate: 0 },
    );
    assert.equal(salvato, 0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LA FASE DI LETTURA: UN CONTATORE CHE POTEVA NON ARRIVARE MAI A ZERO (voce 95)
//
// ⚠️ IL DIFETTO, TROVATO IN REVISIONE DA MARCO. `onPickMany` teneva
// `let pending = files.length` e lo scalava **solo** dentro `reader.onload`;
// `onerror` e `onabort` non esistevano in tutto il file. Bastava un file che
// `FileReader` non riusciva a leggere e `pending` non arrivava a zero: il ramo
// che riempie le celle non partiva, quindi non partiva NEMMENO lo stato «sto
// lavorando» — che sta dentro quel ramo. Tre stati su tre assenti, e nessun
// modo di distinguerlo dal non aver cliccato.
//
// ⚠️ E UN GUASTO DI `FileReader` NON E' UN GUASTO DI FABRIC. La prova in
// browser che era verde usava un file «rotto» che si legge benissimo — un PNG
// che non e' un PNG — e falliva piu' avanti, dentro `fabric.util.loadImage`.
// Copriva la seconda fase e non la prima: due guasti diversi, e uno solo
// provato.
//
// ── COSA SI PROVA QUI ──
// Il contatore sparisce e al suo posto c'e' `Promise.all` su un lettore che
// **non rifiuta mai**: non e' una guardia in piu' sullo stesso disegno, e' un
// disegno in cui «non arrivare a zero» non e' rappresentabile. E un file
// illeggibile diventa un `null` CONTATO — sta in `tentate`, non in `entrate` —
// invece di sparire da un `filter(Boolean)` e far dire un numero piu' piccolo
// di quello che la persona ha scelto.
// ─────────────────────────────────────────────────────────────────────────────
describe("leggere i file scelti, comunque vada (voce 95)", () => {
  it("un file che va in errore diventa `null`, e la fila si chiude lo stesso", async () => {
    const letti = await leggiTutti(["a", "rotto", "c"], async (f) =>
      f === "rotto" ? null : `dati:${f}`,
    );
    assert.deepEqual(letti, ["dati:a", null, "dati:c"]);
  });

  it("la lunghezza si conserva: un buco non e' un file in meno", async () => {
    // ⚠️ È la differenza fra «tre file, uno non entrato» e «due file»: il
    // secondo è il numero che il pannello diceva prima, ed era più piccolo di
    // quello che la persona aveva scelto.
    const letti = await leggiTutti([1, 2, 3, 4], async (n) => (n % 2 ? null : `d${n}`));
    assert.equal(letti.length, 4);
    assert.deepEqual(letti, [null, "d2", null, "d4"]);
  });

  it("un risultato che non e' una stringa e' un file non letto, non una stringa strana", async () => {
    // `reader.result` può essere un ArrayBuffer: prima finiva in un buco muto.
    const letti = await leggiTutti(["x"], async () => 42 as unknown as string);
    assert.deepEqual(letti, [null]);
  });

  it("un lettore che SOLLEVA non blocca la fila, e non esce dalla funzione", async () => {
    // ⚠️ È il cuore della controprova: col vecchio contatore un guasto qui non
    // scalava niente e la corsa restava appesa per sempre. Se questa prova
    // tornasse a bloccarsi, andrebbe in timeout — rossa, come deve.
    const letti = await leggiTutti(["a", "b"], async (f) => {
      if (f === "a") throw new Error("FileReader esploso");
      return "dati:b";
    });
    assert.deepEqual(letti, [null, "dati:b"]);
  });

  it("se falliscono TUTTI si chiude comunque, con tutti i buchi al loro posto", async () => {
    const letti = await leggiTutti(["a", "b", "c"], async () => null);
    assert.deepEqual(letti, [null, null, null]);
  });

  it("nessun file, nessuna lettura", async () => {
    let chiamate = 0;
    const letti = await leggiTutti([], async () => {
      chiamate += 1;
      return "x";
    });
    assert.deepEqual(letti, []);
    assert.equal(chiamate, 0);
  });
});

describe("un file illeggibile viene CONTATO, non fatto sparire (voce 95)", () => {
  it("il buco sta in `tentate` e non in `entrate`, e non si prova a disegnarlo", async () => {
    const disegnate: string[] = [];
    const esito = await riempiCelle({
      celle: ["cellaA", "cellaB"],
      urls: [null, "dati:b"],
      dipingi: async (cella, url) => {
        disegnate.push(`${cella}:${url}`);
        return true;
      },
      salva: () => {},
    });
    assert.deepEqual(esito, { entrate: 1, tentate: 2 });
    assert.deepEqual(
      disegnate,
      ["cellaB:dati:b"],
      "su un file non letto non si chiama Fabric: non c'e' niente da caricare",
    );
  });

  it("se non si legge NIENTE non si salva, e il conto lo dice", async () => {
    let salvato = 0;
    const esito = await riempiCelle({
      celle: ["a", "b"],
      urls: [null, null],
      dipingi: async () => {
        throw new Error("non deve essere chiamata");
      },
      salva: () => {
        salvato += 1;
      },
    });
    assert.deepEqual(esito, { entrate: 0, tentate: 2 });
    assert.equal(salvato, 0, "niente e' cambiato sul foglio: nessun passo di Annulla");
  });
});
