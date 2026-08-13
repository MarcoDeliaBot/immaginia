// ─────────────────────────────────────────────────────────────────────────────
// IL PERCORSO SERVER, PROVATO DAVVERO (voce 106, revisione Codex del 12/8).
//
// Le altre due prove unitarie coprono i pezzi separati — il misuratore legge il
// file, il confronto decide — ma nessuna diceva la cosa che conta: che la
// **risposta dell'API** porti le misure vere, che il 422 dipenda dal file
// ricevuto e non da un'etichetta, e che alla conservazione arrivino le misure
// vere e non quelle del preset. In browser quel pezzo è mockato, quindi lì non
// si vede; cercare stringhe nel sorgente non è una prova.
//
// ⚠️ IL MISURATORE È QUELLO VERO, non una finta. Se lo si sostituisse con una
// spia che «risponde 1232 × 688», la prova direbbe solo che le variabili
// vengono passate di mano. Qui entra il file, `sharp` lo misura come in
// produzione, e si guarda che cosa esce dall'altra parte.
// Si iniettano soltanto le due cose che vogliono il database — conservare e
// contare — e servono anche come **testimoni**: registrano con quali misure
// sono state chiamate, ed è lì che si vede se qualcuno ha rimesso il preset.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import type { Misura } from "../src/lib/proporzioni-immagine";
import { misuraImmagine } from "../src/lib/server/misura-immagine";
import {
  consegnaImmagine,
  type DipendenzeConsegna,
  type EsitoConsegna,
} from "../src/lib/server/consegna-immagine";

/**
 * Restringe il tipo a un rifiuto — e nel farlo **verifica** che lo sia.
 *
 * `assert.equal(esito.stato, "…")` non dice niente al compilatore: `messaggio` e
 * `error` vivono solo sul ramo del rifiuto, e senza questa funzione bisognerebbe
 * scrivere `as any` per leggerli. Un `as any` in una prova è il modo migliore
 * per non accorgersi che il ramo giusto non è mai stato preso.
 */
const rifiuto = (esito: EsitoConsegna) => {
  if (esito.stato === "consegnata") {
    throw new Error("atteso un rifiuto, ed è stata consegnata");
  }
  return esito;
};

const ORIZZONTALE = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;
const QUADRATO = IMAGE_RATIOS.find((r) => r.id === "quadrato")!;

const immagineVera = (width: number, height: number): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    .png()
    .toBuffer();

/** Le due dipendenze che toccano il database, sostituite da testimoni. */
const testimoni = (indirizzo: string | null = "/api/files/generate/u1/x.png") => {
  const conservazioni: Array<{ misura: Misura; contentType: string; byte: number }> = [];
  let conteggi = 0;
  const dip: DipendenzeConsegna = {
    misura: misuraImmagine,
    conserva: async (dati, contentType, _prompt, misura) => {
      conservazioni.push({ misura, contentType, byte: dati.length });
      return indirizzo;
    },
    conta: async () => {
      conteggi += 1;
    },
  };
  return { dip, conservazioni, conteggi: () => conteggi };
};

describe("un'immagine giusta arriva intera fino alla risposta", () => {
  it("misure vere nella risposta, misure vere nella conservazione", async () => {
    // ⚠️ RISCRITTA IL 14/8, e la versione di prima diceva una cosa che oggi è
    // FALSA. Usava 1232 × 688 per un 1216 × 688 chiesto — un quanto di
    // arrotondamento, rapporto dentro tolleranza — e pretendeva «consegnata».
    // Adesso quel caso è un RIFIUTO: si chiedono pixel, non una forma
    // (`confrontaMisure`). La prova non è stata ammorbidita per farla passare:
    // il caso da cui nasceva è sceso di sotto, dove i due numeri differiscono
    // ancora, ed è lì che continua a fare il suo mestiere.
    const dati = await immagineVera(ORIZZONTALE.width, ORIZZONTALE.height);
    const { dip, conservazioni, conteggi } = testimoni();
    const esito = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "un faro", chiesta: ORIZZONTALE },
      dip,
    );

    assert.equal(esito.stato, "consegnata");
    assert.equal(esito.codice, 200);
    assert.equal(esito.corpo.width, 1216);
    assert.equal(esito.corpo.height, 688);
    assert.equal(esito.corpo.rapporto, 1.7674);

    // La conservazione riceve le misure lette sul FILE: è la riga che finisce
    // nel database e che domani l'elenco delle immagini ripete.
    assert.equal(conservazioni.length, 1);
    assert.deepEqual(conservazioni[0].misura, { width: 1216, height: 688 });
    assert.equal(conservazioni[0].byte, dati.length);
    assert.equal(conteggi(), 1);

    // E il `data` non è una stringa qualunque: contiene proprio quei byte, e
    // rimisurandolo si ritrovano le stesse misure. Senza questo, una risposta
    // con le misure giuste e l'immagine sbagliata passerebbe.
    const [, base64] = /^data:image\/png;base64,([\s\S]+)$/.exec(
      (esito.corpo as { data: string }).data,
    )!;
    const tornato = Buffer.from(base64, "base64");
    assert.ok(tornato.equals(dati));
    assert.deepEqual(await misuraImmagine(tornato), { width: 1216, height: 688 });
  });

  it("un quanto di arrotondamento NON è più «abbastanza vicino»", async () => {
    // Il caso della vecchia prova, spostato dove adesso appartiene. È anche
    // l'unico posto in cui misura chiesta e misura vera DIFFERISCONO, quindi
    // l'unico in cui si può ancora dimostrare che la risposta riporta il file e
    // non il preset: chi rimettesse `chiesta` al posto di `vera` scriverebbe
    // 1216, e queste due righe cadrebbero.
    const dati = await immagineVera(1232, 688);
    const { dip, conservazioni, conteggi } = testimoni();
    const esito = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "un faro", chiesta: ORIZZONTALE },
      dip,
    );

    assert.equal(esito.stato, "taglia-sbagliata");
    assert.equal(esito.codice, 422);
    const corpo = esito.corpo as {
      width?: number;
      height?: number;
      chieste?: { width: number; height: number };
    };
    assert.equal(corpo.width, 1232);
    assert.notEqual(corpo.width, ORIZZONTALE.width);
    assert.deepEqual(corpo.chieste, { width: 1216, height: 688 });

    // Rifiutata vuol dire NON conservata — e contata lo stesso, perché il
    // fornitore ha prodotto e il costo c'è già stato.
    assert.equal(conservazioni.length, 0);
    assert.equal(conteggi(), 1);
  });

  it("l'indirizzo della copia conservata esce solo se è stata conservata", async () => {
    const dati = await immagineVera(1216, 688);
    const conservata = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "x", chiesta: ORIZZONTALE },
      testimoni("/api/files/k.png").dip,
    );
    assert.equal((conservata.corpo as { tenuta?: string }).tenuta, "/api/files/k.png");

    // `null` non è un errore: vuol dire «questa persona non ha il Pro». Il
    // campo sparisce invece di comparire vuoto.
    const senza = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "x", chiesta: ORIZZONTALE },
      testimoni(null).dip,
    );
    assert.equal("tenuta" in senza.corpo, false);
  });

  it("tutti i preset: quello che entra è quello che esce", async () => {
    for (const preset of IMAGE_RATIOS) {
      const dati = await immagineVera(preset.width, preset.height);
      const { dip, conservazioni } = testimoni();
      const esito = await consegnaImmagine(
        { dati, contentType: "image/png", prompt: "x", chiesta: preset },
        dip,
      );
      assert.equal(esito.stato, "consegnata", preset.id);
      assert.equal(esito.corpo.width, preset.width, preset.id);
      assert.equal(esito.corpo.height, preset.height, preset.id);
      assert.deepEqual(conservazioni[0].misura, {
        width: preset.width,
        height: preset.height,
      });
    }
  });
});

describe("un'immagine con la proporzione sbagliata si ferma qui", () => {
  it("quadrato ricevuto per un 16:9: 422, e niente finisce nel database", async () => {
    const dati = await immagineVera(1024, 1024);
    const { dip, conservazioni, conteggi } = testimoni();
    const esito = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "un faro", chiesta: ORIZZONTALE },
      dip,
    );

    assert.equal(esito.stato, "proporzione-sbagliata");
    assert.equal(esito.codice, 422);
    assert.equal(esito.corpo.data, "");
    // Le misure vere escono anche nel rifiuto, per chi legge i registri.
    assert.equal(esito.corpo.width, 1024);
    assert.equal(esito.corpo.height, 1024);
    assert.deepEqual(esito.corpo.chieste, { width: 1216, height: 688 });
    // ⚠️ NIENTE conservazione: un'immagine storta non deve ritrovarsi domani
    // nell'elenco, con lo stesso difetto e senza più nessuno che lo spieghi.
    assert.equal(conservazioni.length, 0);
    // ⚠️ MA IL CONTEGGIO SÌ: il fornitore ha lavorato e ci ha già addebitato.
    assert.equal(conteggi(), 1);
  });

  it("e al contrario: un 16:9 ricevuto per un quadrato è altrettanto rifiutato", async () => {
    const dati = await immagineVera(1216, 688);
    const { dip, conservazioni } = testimoni();
    const esito = await consegnaImmagine(
      { dati, contentType: "image/png", prompt: "x", chiesta: QUADRATO },
      dip,
    );
    assert.equal(esito.stato, "proporzione-sbagliata");
    assert.equal(conservazioni.length, 0);
  });

  it("un file illeggibile è un esito diverso, con un messaggio diverso", async () => {
    const { dip, conservazioni, conteggi } = testimoni();
    const esito = await consegnaImmagine(
      {
        dati: Buffer.from("questa non è un'immagine", "utf8"),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
      },
      dip,
    );
    assert.equal(esito.stato, "non-misurabile");
    assert.equal(esito.codice, 422);
    assert.equal(conservazioni.length, 0);
    assert.equal(conteggi(), 1);
    // Le due frasi non possono essere la stessa: sono due cose diverse per chi
    // legge e due azioni diverse per chi riprova.
    const sbagliata = await consegnaImmagine(
      {
        dati: await immagineVera(1024, 1024),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
      },
      testimoni().dip,
    );
    assert.notEqual(rifiuto(esito).corpo.messaggio, rifiuto(sbagliata).corpo.messaggio);
    assert.notEqual(rifiuto(esito).corpo.error, rifiuto(sbagliata).corpo.error);
  });
});

describe("il conteggio segue l'immagine ottenuta, non l'esito del controllo", () => {
  // ⚠️ REGOLA DECISA DA CODEX IL 12/8, e la prima versione faceva il contrario.
  // L'unità venduta è «operazioni AI» (pagina dei prezzi, scheda in /account) e
  // il numero è derivato dal NOSTRO costo: quando il fornitore ha prodotto
  // un'immagine il costo c'è già stato, e non contarlo aprirebbe un buco —
  // chiedere una proporzione che il fornitore non rispetta costerebbe a noi e
  // niente a chi la chiede.
  for (const [nome, larghezza, altezza] of [
    ["consegnata", 1216, 688],
    ["rifiutata per il rapporto", 1024, 1024],
  ] as const) {
    it(`${nome}: un'immagine, un conteggio`, async () => {
      const { dip, conteggi } = testimoni();
      await consegnaImmagine(
        {
          dati: await immagineVera(larghezza, altezza),
          contentType: "image/png",
          prompt: "x",
          chiesta: ORIZZONTALE,
        },
        dip,
      );
      assert.equal(conteggi(), 1);
    });
  }

  it("e si conta anche se il conservare va storto", async () => {
    // Conservare non deve poter cambiare né la consegna né il conto: sono tre
    // cose separate, e l'unica che la persona vede è la prima.
    let conteggi = 0;
    const esito = await consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
      },
      {
        misura: misuraImmagine,
        conserva: async () => null,
        conta: async () => {
          conteggi += 1;
        },
      },
    );
    assert.equal(esito.stato, "consegnata");
    assert.equal(conteggi, 1);
  });
});
