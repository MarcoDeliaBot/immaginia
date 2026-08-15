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

import type { EsitoConservazione } from "../src/lib/conservazione-generata";
import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import type { Misura } from "../src/lib/proporzioni-immagine";
import { misuraImmagine } from "../src/lib/server/misura-immagine";
import {
  consegnaImmagine,
  type DipendenzeConsegna,
  type EsitoConsegna,
} from "../src/lib/server/consegna-immagine";

/** La chiave con cui questa immagine si conserva, e con cui si riprova. */
const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";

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
const testimoni = (
  esito: EsitoConservazione = {
    stato: "conservata",
    indirizzo: "/api/files/generate/u1/x.png",
  },
) => {
  const conservazioni: Array<{
    misura: Misura;
    contentType: string;
    byte: number;
    chiave: string;
  }> = [];
  let conteggi = 0;
  const dip: DipendenzeConsegna = {
    misura: misuraImmagine,
    conserva: async ({ dati, contentType, misura, chiave }) => {
      conservazioni.push({ misura, contentType, byte: dati.length, chiave });
      return esito;
    },
    conta: async () => {
      conteggi += 1;
    },
    // Voce 131 (15/8): la firma della ricevuta. Qui basta una costante — che
    // cosa viene firmato lo prova il blocco dedicato in fondo al file.
    firmaRicevuta: () => "RICEVUTA-FINTA",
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
      { dati, contentType: "image/png", prompt: "un faro", chiesta: ORIZZONTALE, chiaveConservazione: CHIAVE },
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
      {
        dati,
        contentType: "image/png",
        prompt: "un faro",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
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
      {
        dati,
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      testimoni({ stato: "conservata", indirizzo: "/api/files/k.png" }).dip,
    );
    assert.equal((conservata.corpo as { tenuta?: string }).tenuta, "/api/files/k.png");

    // «Non prevista» non è un errore: vuol dire «questa persona non ha il Pro».
    // Il campo sparisce invece di comparire vuoto.
    const senza = await consegnaImmagine(
      {
        dati,
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      testimoni({ stato: "non-prevista" }).dip,
    );
    assert.equal("tenuta" in senza.corpo, false);
  });

  it("⚠️ la chiave della conservazione arriva intatta a chi conserva", async () => {
    // È da lei che discende il nome dell'oggetto su R2, ed è lei che rende una
    // riprova la RIPETIZIONE dello stesso salvataggio invece di uno nuovo. Se
    // qualcuno la rigenerasse qui in mezzo, riprovare produrrebbe un secondo
    // file, prenoterebbe una seconda volta i byte e aggiungerebbe una seconda
    // riga all'elenco.
    const { dip, conservazioni } = testimoni();
    await consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      dip,
    );
    assert.equal(conservazioni[0].chiave, CHIAVE);
  });

  it("tutti i preset: quello che entra è quello che esce", async () => {
    for (const preset of IMAGE_RATIOS) {
      const dati = await immagineVera(preset.width, preset.height);
      const { dip, conservazioni } = testimoni();
      const esito = await consegnaImmagine(
        { dati, contentType: "image/png", prompt: "x", chiesta: preset, chiaveConservazione: CHIAVE },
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
      { dati, contentType: "image/png", prompt: "un faro", chiesta: ORIZZONTALE, chiaveConservazione: CHIAVE },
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
      { dati, contentType: "image/png", prompt: "x", chiesta: QUADRATO, chiaveConservazione: CHIAVE },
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
        chiaveConservazione: CHIAVE,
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
        chiaveConservazione: CHIAVE,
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
          chiaveConservazione: CHIAVE,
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
        chiaveConservazione: CHIAVE,
      },
      {
        misura: misuraImmagine,
        conserva: async () => ({ stato: "fallita", motivo: "spazio-pieno" }),
        conta: async () => {
          conteggi += 1;
        },
        firmaRicevuta: () => "RICEVUTA-FINTA",
      },
    );
    assert.equal(esito.stato, "consegnata");
    assert.equal(conteggi, 1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 131 — LA CONSEGNA NON DIPENDE DA COM'È ANDATA LA CONSERVAZIONE.
//
// Il requisito, testualmente: «la generazione riuscita va sempre consegnata
// anche se la conservazione fallisce». Qui si verifica sul corpo della
// risposta, non sull'intenzione: che i byte ci siano, che siano gli STESSI, e
// che le misure non cambino — in tutti e quattro gli esiti.
// ─────────────────────────────────────────────────────────────────────────────
describe("l'immagine esce comunque, e si dice che cosa è successo al salvataggio", () => {
  const ESITI: EsitoConservazione[] = [
    { stato: "conservata", indirizzo: "/api/files/k.png" },
    { stato: "non-prevista" },
    { stato: "non-autorizzata" },
    { stato: "fallita", motivo: "spazio-pieno" },
  ];

  it("⚠️ i byte consegnati sono identici, qualunque cosa faccia la conservazione", async () => {
    const dati = await immagineVera(1216, 688);
    const corpi = [];
    for (const esito of ESITI) {
      const r = await consegnaImmagine(
        {
          dati,
          contentType: "image/png",
          prompt: "x",
          chiesta: ORIZZONTALE,
          chiaveConservazione: CHIAVE,
        },
        testimoni(esito).dip,
      );
      assert.equal(r.stato, "consegnata", esito.stato);
      corpi.push(r.corpo as { data: string; width: number; height: number });
    }
    // Stessa immagine, stesse misure, in tutti e quattro i casi: se un giorno
    // qualcuno facesse dipendere la consegna dal salvataggio, questa cade.
    const primo = corpi[0];
    for (const c of corpi) {
      assert.equal(c.data, primo.data);
      assert.equal(c.width, 1216);
      assert.equal(c.height, 688);
      assert.ok(c.data.startsWith("data:image/png;base64,"));
    }
  });

  it("fallita: esce l'avviso con la RICEVUTA, e NON esce `tenuta`", async () => {
    const esito = await consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      testimoni({ stato: "fallita", motivo: "spazio-non-risponde" }).dip,
    );
    const corpo = esito.corpo as {
      tenuta?: string;
      conservazione?: { stato: string; motivo?: string; ricevuta?: string; riprova?: string };
    };
    assert.equal("tenuta" in corpo, false);
    assert.equal(corpo.conservazione?.stato, "fallita");
    assert.equal(corpo.conservazione?.motivo, "spazio-non-risponde");
    // ⚠️ Una RICEVUTA firmata, e NON piu' la chiave in chiaro (15/8): quella
    // chiave era l'autorizzazione, e bastava averne una della forma giusta.
    assert.equal(corpo.conservazione?.ricevuta, "RICEVUTA-FINTA");
    assert.equal(corpo.conservazione?.riprova, undefined);
    assert.equal(JSON.stringify(corpo.conservazione).includes(CHIAVE), false);
  });

  it("⚠️ non prevista: si dice, ma senza ricevuta — nessun falso errore", async () => {
    // Chi usa il piano gratuito non deve trovarsi un pulsante «riprova» che
    // promette una cosa che non succederà mai.
    const esito = await consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      testimoni({ stato: "non-prevista" }).dip,
    );
    const corpo = esito.corpo as {
      conservazione?: { stato: string; ricevuta?: string };
    };
    assert.equal(corpo.conservazione?.stato, "non-prevista");
    assert.equal(corpo.conservazione?.ricevuta, undefined);
  });

  it("conservata: nessun avviso, solo l'indirizzo", async () => {
    const esito = await consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      testimoni({ stato: "conservata", indirizzo: "/api/files/k.png" }).dip,
    );
    const corpo = esito.corpo as { tenuta?: string; conservazione?: unknown };
    assert.equal(corpo.tenuta, "/api/files/k.png");
    assert.equal("conservazione" in corpo, false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 131, GIRO CORRETTIVO — LA RICEVUTA SI EMETTE SOLO QUANDO SERVE.
//
// La riprova non e' piu' offerta con una chiave in chiaro: e' offerta con una
// RICEVUTA FIRMATA, e solo nel caso in cui riprovare abbia senso. Le altre tre
// uscite non devono produrne nessuna — una ricevuta emessa per una
// conservazione RIUSCITA sarebbe un permesso di scrittura regalato senza motivo.
// ─────────────────────────────────────────────────────────────────────────────
describe("la ricevuta della riprova: quando si emette, e quando no", () => {
  const conFirma = (esito: EsitoConservazione, ricevuta: string | null = "RICEVUTA-FINTA") => {
    const firme: Array<{ chiave: string; contentType: string; misura: Misura }> = [];
    const dip: DipendenzeConsegna = {
      misura: misuraImmagine,
      conserva: async () => esito,
      conta: async () => {},
      firmaRicevuta: (info) => {
        firme.push({ chiave: info.chiave, contentType: info.contentType, misura: info.misura });
        return ricevuta;
      },
    };
    return { dip, firme };
  };

  const consegna = async (dip: DipendenzeConsegna) =>
    consegnaImmagine(
      {
        dati: await immagineVera(1216, 688),
        contentType: "image/png",
        prompt: "x",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      dip,
    );

  it("⚠️ «fallita»: la ricevuta esce, e la chiave in chiaro NON esce piu'", async () => {
    const { dip, firme } = conFirma({ stato: "fallita", motivo: "spazio-pieno" });
    const esito = await consegna(dip);
    const corpo = esito.corpo as {
      conservazione?: { stato: string; ricevuta?: string; riprova?: string; chiave?: string };
    };
    assert.equal(corpo.conservazione?.stato, "fallita");
    assert.equal(corpo.conservazione?.ricevuta, "RICEVUTA-FINTA");
    assert.equal(corpo.conservazione?.riprova, undefined, "niente chiave in chiaro");
    assert.equal(corpo.conservazione?.chiave, undefined, "niente chiave in chiaro");
    assert.equal(firme.length, 1);
    assert.equal(firme[0].chiave, CHIAVE);
    assert.equal(firme[0].contentType, "image/png", "si firma il tipo VERO dei byte");
    assert.deepEqual(firme[0].misura, { width: 1216, height: 688 });
  });

  for (const esito of [
    { stato: "conservata", indirizzo: "/api/files/k.png" },
    { stato: "non-prevista" },
    { stato: "non-autorizzata" },
  ] as EsitoConservazione[]) {
    it(`⚠️ «${esito.stato}»: nessuna ricevuta, e non si firma nemmeno`, async () => {
      const { dip, firme } = conFirma(esito);
      const risposta = await consegna(dip);
      const corpo = risposta.corpo as { conservazione?: { ricevuta?: string } };
      assert.equal(corpo.conservazione?.ricevuta, undefined, esito.stato);
      assert.equal(firme.length, 0, "firmare qui sarebbe regalare un permesso di scrittura");
    });
  }

  it("⚠️ firma non disponibile: l'immagine esce lo stesso, senza riprova", async () => {
    // Il segreto manca. La generazione e' gia' stata pagata: non si ritira
    // l'immagine, e non si offre una riprova che nessuno saprebbe verificare.
    const { dip } = conFirma({ stato: "fallita", motivo: "imprevisto" }, null);
    const esito = await consegna(dip);
    assert.equal(esito.stato, "consegnata");
    const corpo = esito.corpo as {
      data: string;
      conservazione?: { stato: string; motivo?: string; ricevuta?: string };
    };
    assert.ok(corpo.data.startsWith("data:image/png;base64,"), "l'immagine c'e'");
    assert.equal(corpo.conservazione?.stato, "fallita", "e si dice che non e' stata messa via");
    assert.equal(corpo.conservazione?.ricevuta, undefined, "ma senza riprova offerta");
  });
});
