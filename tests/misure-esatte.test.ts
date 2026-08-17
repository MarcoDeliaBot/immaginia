// ─────────────────────────────────────────────────────────────────────────────
// I PIXEL CHIESTI, NON SOLO LA FORMA (P1 della rilettura di Marco, 14/8).
//
// Ogni riga di questo file è una misura che **passa il controllo sul rapporto**
// e deve essere respinta lo stesso. Sono i quasi-centri: stessa forma, taglia
// diversa.
//
// ⚠️ Le due righe con scarto ZERO — metà e doppio esatti — sono le più
// importanti del file. Un controllo sul rapporto non può vederle nemmeno in
// linea di principio, per quanto si stringa la tolleranza: sono la
// dimostrazione che il rimedio è una domanda diversa, non un numero più piccolo.
// ─────────────────────────────────────────────────────────────────────────────

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { IMAGE_RATIOS } from "@/lib/image-prompt";
import {
  TOLLERANZA_RAPPORTO,
  confrontaMisure,
  confrontaProporzioni,
  spiegaTagliaSbagliata,
} from "@/lib/proporzioni-immagine";
import { consegnaImmagine, type DipendenzeConsegna } from "@/lib/server/consegna-immagine";
import { misureDelloEsito } from "@/lib/server/genera-immagine";

const preset = (id: string) => IMAGE_RATIOS.find((r) => r.id === id)!;

/** I quasi-centri: chiesta, ricevuta, e perché passavano prima. */
const QUASI_CENTRI = [
  { id: "orizzontale", ricevuta: { width: 1024, height: 576 }, nota: "16:9 più piccolo" },
  { id: "ritratto", ricevuta: { width: 768, height: 1024 }, nota: "3:4 più piccolo" },
  { id: "cartolina", ricevuta: { width: 1024, height: 768 }, nota: "4:3 più piccolo" },
  { id: "cartolina", ricevuta: { width: 592, height: 448 }, nota: "4:3 metà esatta" },
  { id: "cartolina", ricevuta: { width: 2368, height: 1792 }, nota: "4:3 doppio esatto" },
] as const;

describe("i quasi-centri passavano il controllo sul rapporto", () => {
  for (const caso of QUASI_CENTRI) {
    const chiesta = preset(caso.id);
    it(`${caso.nota}: ${chiesta.width}×${chiesta.height} contro ${caso.ricevuta.width}×${caso.ricevuta.height}`, () => {
      const solaForma = confrontaProporzioni(chiesta, caso.ricevuta);
      assert.equal(
        solaForma.ok,
        true,
        `sarebbe stata accettata: scarto ${(solaForma.scarto * 100).toFixed(3)} % ` +
          `contro una tolleranza del ${(TOLLERANZA_RAPPORTO * 100).toFixed(0)} %`,
      );
    });
  }
});

describe("…e adesso vengono respinti, uno per uno", () => {
  for (const caso of QUASI_CENTRI) {
    const chiesta = preset(caso.id);
    it(`${caso.nota}: respinta come taglia-diversa`, () => {
      const esito = confrontaMisure(chiesta, caso.ricevuta);
      assert.equal(esito.stato, "taglia-diversa");
      // ⚠️ NON «forma-diversa»: la forma è giusta, ed è tutto il punto.
      // Confonderle manderebbe a cercare un difetto che non c'è.
      assert.notEqual(esito.stato, "forma-diversa");
    });
  }

  it("le due con scarto ZERO sono quelle che una tolleranza non prende mai", () => {
    const c = preset("cartolina");
    for (const ricevuta of [
      { width: 592, height: 448 },
      { width: 2368, height: 1792 },
    ]) {
      assert.equal(confrontaProporzioni(c, ricevuta).scarto, 0, "rapporto identico");
      assert.equal(confrontaMisure(c, ricevuta).stato, "taglia-diversa");
    }
  });
});

describe("la misura giusta passa, per tutti e cinque i preset", () => {
  for (const p of IMAGE_RATIOS) {
    it(`«${p.label}» esatta`, () => {
      assert.equal(
        confrontaMisure(p, { width: p.width, height: p.height }).stato,
        "esatta",
      );
    });
  }
});

describe("la forma sbagliata resta forma sbagliata", () => {
  it("1024×1024 per un 16:9 chiesto", () => {
    const esito = confrontaMisure(preset("orizzontale"), { width: 1024, height: 1024 });
    assert.equal(esito.stato, "forma-diversa");
  });

  it("le misure impossibili non diventano «taglia diversa»", () => {
    for (const ricevuta of [
      { width: 0, height: 688 },
      { width: -1216, height: 688 },
      { width: Number.NaN, height: 688 },
    ]) {
      assert.equal(confrontaMisure(preset("orizzontale"), ricevuta).stato, "forma-diversa");
    }
  });
});

describe("la frase dice i due numeri, e non accusa la proporzione", () => {
  it("nomina ricevuta e chiesta, e non dice «proporzioni»", () => {
    const frase = spiegaTagliaSbagliata(preset("cartolina"), { width: 1024, height: 768 });
    assert.match(frase, /1024×768/);
    assert.match(frase, /1184×896/);
    assert.doesNotMatch(frase, /non ha le proporzioni/);
  });
});

// ═══ La consegna: 422 con la parola in codice giusta, e si conta lo stesso ══
/** La chiave con cui l'immagine si conserva, e con cui si riprova (voce 131). */
const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";

const bancoConsegna = (vera: { width: number; height: number }) => {
  const chiamate = { conta: 0, conserva: 0 };
  const dipendenze: DipendenzeConsegna = {
    misura: async () => vera,
    conserva: async () => {
      chiamate.conserva += 1;
      // Voce 131: chi conserva torna un ESITO, non un indirizzo — «non
      // conservata» aveva tre significati diversi e uno solo merita una riprova.
      return { stato: "conservata", indirizzo: "/api/files/x.png" } as const;
    },
    conta: async () => {
      chiamate.conta += 1;
    },
    firmaRicevuta: () => "RICEVUTA-FINTA",
  };
  return { dipendenze, chiamate };
};

describe("la consegna separa i due rifiuti", () => {
  it("taglia diversa: 422 «taglia-sbagliata», e NON si conserva", async () => {
    const { dipendenze, chiamate } = bancoConsegna({ width: 1024, height: 768 });
    const esito = await consegnaImmagine(
      {
        dati: Buffer.from("x"),
        contentType: "image/png",
        prompt: "una cartolina",
        chiesta: preset("cartolina"),
        chiaveConservazione: CHIAVE,
      },
      dipendenze,
    );
    assert.equal(esito.stato, "taglia-sbagliata");
    assert.equal(esito.codice, 422);
    assert.equal((esito.corpo as { error: string }).error, "taglia-sbagliata");
    assert.equal(chiamate.conserva, 0, "un'immagine rifiutata non si conserva");
    // ⚠️ Si conta lo stesso: il fornitore ha prodotto, quindi il costo c'è già
    // stato. È la stessa regola dell'altro rifiuto, e sta in consegna-immagine.
    assert.equal(chiamate.conta, 1);
  });

  it("le misure vere e quelle chieste escono entrambe nel rifiuto", async () => {
    const { dipendenze } = bancoConsegna({ width: 592, height: 448 });
    const esito = await consegnaImmagine(
      {
        dati: Buffer.from("x"),
        contentType: "image/png",
        prompt: "una cartolina",
        chiesta: preset("cartolina"),
        chiaveConservazione: CHIAVE,
      },
      dipendenze,
    );
    const corpo = esito.corpo as {
      width?: number;
      height?: number;
      chieste?: { width: number; height: number };
    };
    assert.deepEqual({ width: corpo.width, height: corpo.height }, { width: 592, height: 448 });
    assert.deepEqual(corpo.chieste, { width: 1184, height: 896 });
  });

  it("forma diversa: resta «proporzione-sbagliata», il nome non cambia", async () => {
    const { dipendenze } = bancoConsegna({ width: 1024, height: 1024 });
    const esito = await consegnaImmagine(
      {
        dati: Buffer.from("x"),
        contentType: "image/png",
        prompt: "un faro",
        chiesta: preset("orizzontale"),
        chiaveConservazione: CHIAVE,
      },
      dipendenze,
    );
    assert.equal(esito.stato, "proporzione-sbagliata");
    assert.equal((esito.corpo as { error: string }).error, "proporzione-sbagliata");
  });

  it("la misura esatta si consegna e si conserva", async () => {
    const p = preset("cartolina");
    const { dipendenze, chiamate } = bancoConsegna({ width: p.width, height: p.height });
    const esito = await consegnaImmagine(
      {
        dati: Buffer.from("x"),
        contentType: "image/png",
        prompt: "una cartolina",
        chiesta: p,
        chiaveConservazione: CHIAVE,
      },
      dipendenze,
    );
    assert.equal(esito.stato, "consegnata");
    assert.equal(chiamate.conserva, 1);
    assert.equal(chiamate.conta, 1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LE MISURE ARRIVANO AL REGISTRO PER **OGNI** STATO CHE NE HA.
//
// ⚠️ Nasce da un difetto vero: la rotta pescava le misure da un elenco di stati
// scritto a mano, e quando è nato `taglia-sbagliata` nessuno l'ha aggiunto. Un
// rifiuto che porta misure verissime veniva registrato «non-misurabile» — cioè
// il registro diceva il falso proprio sul caso nuovo.
//
// Qui si prova la funzione che ha sostituito quell'elenco, su tutti e quattro
// gli stati. Uno stato nuovo che porti misure non ha bisogno di essere aggiunto
// da nessuna parte: la funzione nomina i due che misure non ne hanno mai.
// ─────────────────────────────────────────────────────────────────────────────
describe("le misure escono dall'esito, qualunque sia lo stato", () => {
  it("consegnata: ci sono", () => {
    assert.deepEqual(
      misureDelloEsito({
        stato: "consegnata",
        codice: 200,
        da: "principale",
        corpo: { data: "x", width: 1216, height: 688, rapporto: 1.7674 },
      }),
      { width: 1216, height: 688 },
    );
  });

  it("⚠️ taglia-sbagliata: ci sono — è il caso che veniva perso", () => {
    assert.deepEqual(
      misureDelloEsito({
        stato: "taglia-sbagliata",
        codice: 422,
        da: "principale",
        corpo: {
          data: "",
          error: "taglia-sbagliata",
          messaggio: "…",
          width: 1024,
          height: 768,
          chieste: { width: 1184, height: 896 },
        },
      }),
      { width: 1024, height: 768 },
    );
  });

  it("proporzione-sbagliata: ci sono", () => {
    assert.deepEqual(
      misureDelloEsito({
        stato: "proporzione-sbagliata",
        codice: 422,
        da: "ripiego",
        corpo: {
          data: "",
          error: "proporzione-sbagliata",
          messaggio: "…",
          width: 1024,
          height: 1024,
        },
      }),
      { width: 1024, height: 1024 },
    );
  });

  it("non-misurabile: non ce ne sono, e si dice", () => {
    assert.equal(
      misureDelloEsito({
        stato: "non-misurabile",
        codice: 422,
        da: "principale",
        corpo: { data: "", error: "non-misurabile", messaggio: "…" },
      }),
      null,
    );
  });

  it("nessuna-immagine: non ce ne sono", () => {
    assert.equal(
      misureDelloEsito({
        stato: "nessuna-immagine",
        codice: 200,
        corpo: { data: "", error: "caduto" },
        motivo: "esito-ambiguo",
      }),
      null,
    );
  });
});
