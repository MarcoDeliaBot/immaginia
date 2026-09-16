import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { createElement } from "react";

import {
  annullaUltimo,
  libroConSovrascritti,
  NESSUNA_MODIFICA,
  type SovrascrittiPhotobook,
} from "../src/features/video/photobook-sovrascritti";
import { creaPhotobook, type FotoUtente } from "../src/features/video/photobook";
import { PhotobookVista } from "../src/features/video/photobook-vista";

// ─────────────────────────────────────────────────────────────────────────────
// PHOTOBOOK — IL SECONDO STADIO (voce 136): guardabile e modificabile.
//
// ⚠️ LA LEGGE CHE REGGE TUTTO: il determinismo dello stadio 1 non si perde.
// Nessun gesto → il libro è byte-identico a quello generato. Un gesto → è un
// DATO che sopravvive alla rigenerazione. Annullare → esattamente lo stato
// generato. Le prove qui sotto sono quelle tre frasi, una per una.
// ─────────────────────────────────────────────────────────────────────────────

const foto = (id: string, rapporto = 1): FotoUtente => ({ id, rapporto });
const FORMATO = { larghezza: 1240, altezza: 1748 };
const sette = [foto("a"), foto("b"), foto("c"), foto("d"), foto("e"), foto("f"), foto("g")];

const json = (pagine: unknown) => JSON.stringify(pagine);

describe("photobook stadio 2 — il determinismo non si perde", () => {
  it("due corse senza interventi: JSON identico (l'identità è il vuoto)", () => {
    const a = json(libroConSovrascritti(sette, FORMATO, NESSUNA_MODIFICA));
    const b = json(libroConSovrascritti(sette, FORMATO, NESSUNA_MODIFICA));
    assert.equal(a, b);
    // e il vuoto È il libro generato: byte per byte
    assert.equal(a, json(creaPhotobook(sette, FORMATO)));
  });
});

describe("photobook stadio 2 — le modifiche sono un dato che sopravvive", () => {
  it("spostare una foto: la scelta sopravvive alla rigenerazione", () => {
    const sov: SovrascrittiPhotobook = {
      gestite: [{ tipo: "sposta", fotoId: "a", da: 0, a: 1 }],
    };
    // il generatore RIGENERA da capo (nuova chiamata), poi il dato si applica:
    // la scelta dell'utente resta, perché è un dato, non un'incisione
    const prima = libroConSovrascritti(sette, FORMATO, sov);
    const rigenerato = libroConSovrascritti(sette, FORMATO, sov);
    assert.deepEqual(prima, rigenerato);
    const ids0 = prima[0].foto.map((f) => f.id);
    const ids1 = prima[1].foto.map((f) => f.id);
    assert.ok(!ids0.includes("a"), "la foto è uscita dalla prima pagina");
    assert.ok(ids1.includes("a"), "ed è sulla seconda");
    assert.equal(ids1[ids1.length - 1], "a", "in coda alla pagina d'arrivo");
  });

  it("cambiare il layout di una pagina: il gesto si applica e si vede nel JSON", () => {
    const sov: SovrascrittiPhotobook = {
      gestite: [{ tipo: "layout", pagina: 1, layoutId: "2x2" }],
    };
    const pagine = libroConSovrascritti(sette, FORMATO, sov);
    assert.equal(pagine[1].layout.id, "2x2");
    // le foto della pagina non cambiano: cambia solo la vestizione
    assert.equal(pagine[1].foto.length, 3);
  });

  it("un gesto impossibile si ignora in modo deterministico", () => {
    // la prima pagina ha 4 foto: un layout da 2 slot non le accoglie
    const sov: SovrascrittiPhotobook = {
      gestite: [{ tipo: "layout", pagina: 0, layoutId: "2x1" }],
    };
    const con = json(libroConSovrascritti(sette, FORMATO, sov));
    const senza = json(libroConSovrascritti(sette, FORMATO, NESSUNA_MODIFICA));
    assert.equal(con, senza, "il gesto rifiutato non lascia traccia");
  });

  it("annullare le modifiche: esattamente lo stato generato", () => {
    const conGesti: SovrascrittiPhotobook = {
      gestite: [
        { tipo: "layout", pagina: 1, layoutId: "2x2" },
        { tipo: "sposta", fotoId: "b", da: 0, a: 1 },
      ],
    };
    const conModifiche = libroConSovrascritti(sette, FORMATO, conGesti);
    assert.notEqual(
      json(conModifiche),
      json(creaPhotobook(sette, FORMATO)),
      "le modifiche si vedono",
    );
    // annullare UN gesto è indietro di UNA scelta esatta
    const dopoUno = libroConSovrascritti(sette, FORMATO, annullaUltimo(conGesti));
    assert.equal(
      json(dopoUno),
      json(libroConSovrascritti(sette, FORMATO, { gestite: conGesti.gestite.slice(0, 1) })),
      "un annulla = una scelta indietro, né più né meno",
    );
    // e annullare TUTTO riporta ESATTAMENTE al libro generato
    let stato = conGesti;
    while (stato.gestite.length) stato = annullaUltimo(stato);
    assert.equal(
      json(libroConSovrascritti(sette, FORMATO, stato)),
      json(creaPhotobook(sette, FORMATO)),
      "annullato tutto: byte-identico al libro generato",
    );
  });
});

describe("photobook stadio 2 — la vista guardabile", () => {
  const vista = (sov: SovrascrittiPhotobook) =>
    renderToString(
      createElement(PhotobookVista, {
        foto: sette,
        formato: FORMATO,
        sovrascritti: sov,
        onGesto: () => undefined,
        onAnnulla: () => undefined,
      }),
    );

  it("la vista mostra le pagine impaginate con i loro gesti", () => {
    const html = vista(NESSUNA_MODIFICA);
    assert.match(html, /photobook-pagina-0/);
    assert.match(html, /photobook-pagina-1/);
    assert.match(html, /photobook-foto-a/);
    assert.match(html, /photobook-sposta-a-avanti/);
    assert.match(html, /photobook-layout-1/);
  });

  it("«Annulla» è spento finché non c'è nulla da annullare", () => {
    const html = vista(NESSUNA_MODIFICA);
    assert.match(html, /photobook-annulla[^>]*disabled/, "il bottone spento si vede");
  });

  it("con una modifica il bottone «Annulla» si accende", () => {
    const html = vista({ gestite: [{ tipo: "sposta", fotoId: "a", da: 0, a: 1 }] });
    assert.doesNotMatch(html, /photobook-annulla[^>]*disabled/);
  });
});
