// ─────────────────────────────────────────────────────────────────────────────
// LA CHIAVE DELLA RIPROVA NON BASTA: CONTA ANCHE IL **TIPO** (voce 131, 15/8).
//
// ── IL DIFETTO CHE QUESTO FILE INCHIODA ──
// L'idempotenza della riprova è appesa a una frase che si legge in tre punti —
// `riprova-conservazione.ts`, `immagini-generate.ts` e la prova che li
// accompagna: «da lei [la chiave] discende il nome dell'oggetto su R2, quindi
// due riprove sulla stessa chiave scrivono lo stesso file, non due».
//
// **Non è vero.** Il nome dell'oggetto è
// `generate/<utente>/<chiave>.<estensione>` (`chiaveGenerata`), e l'estensione
// la decide `estensione(contentType)` — cioè il **tipo dichiarato**, non la
// chiave. Nella riprova quel tipo arriva dall'intestazione del data URL che
// manda il browser, che è roba di fuori: la stessa immagine, con la stessa
// chiave, rimandata come `image/jpeg` invece che `image/png`, produce una
// SECONDA chiave — quindi un secondo oggetto su R2, una seconda prenotazione di
// byte e una seconda riga nell'elenco, perché `ON CONFLICT ("chiave") DO
// NOTHING` non scatta mai su due chiavi diverse.
//
// ── PERCHÉ SI PROVA QUI, E NON DAVANTI A R2 ──
// Perché è una decisione, non una scrittura: quale tipo si porta dietro
// l'immagine quando si conserva. `consegnaImmagine` e `riprovaConservazione`
// sono le due porte da cui quel tipo passa, tutte e due prendono chi conserva
// come parametro, e il testimone vede esattamente ciò che vedrebbe R2.
//
// ⚠️ I BYTE SONO VERI. Li fa `sharp`, come in produzione: una finta che
// «dichiara di essere un PNG» proverebbe soltanto che le variabili si passano
// di mano. Qui entra un PNG vero, lo si rimanda dicendo che è un JPEG, e si
// guarda che cosa arriva a chi scrive il file.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import {
  tipoImmagineDaiByte,
  tipoImmagineReale,
  type EsitoConservazione,
} from "../src/lib/conservazione-generata";
import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import type { Misura } from "../src/lib/proporzioni-immagine";
import { misuraImmagine } from "../src/lib/server/misura-immagine";
import { consegnaImmagine } from "../src/lib/server/consegna-immagine";
import { riprovaConservazione } from "../src/lib/server/riprova-conservazione";

const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";
const ORIZZONTALE = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

const tela = () =>
  sharp({
    create: {
      width: ORIZZONTALE.width,
      height: ORIZZONTALE.height,
      channels: 3,
      background: { r: 12, g: 24, b: 48 },
    },
  });

const pngVero = () => tela().png().toBuffer();
const jpegVero = () => tela().jpeg().toBuffer();
const webpVero = () => tela().webp().toBuffer();

/** Registra il tipo con cui l'immagine è arrivata a chi la scrive davvero. */
const testimone = () => {
  const tipi: string[] = [];
  const conserva = async (r: {
    readonly dati: Buffer;
    readonly contentType: string;
    readonly prompt: string;
    readonly misura: Misura;
    readonly chiave: string;
  }): Promise<EsitoConservazione> => {
    tipi.push(r.contentType);
    return { stato: "conservata", indirizzo: `/api/files/generate/u1/${r.chiave}` };
  };
  return { tipi, conserva };
};

// ─────────────────────────────────────────────────────────────────────────────

describe("il tipo di un'immagine si legge sui byte, non su chi la manda", () => {
  it("riconosce PNG, JPEG e WebP veri dai loro byte", async () => {
    assert.equal(tipoImmagineDaiByte(await pngVero()), "image/png");
    assert.equal(tipoImmagineDaiByte(await jpegVero()), "image/jpeg");
    assert.equal(tipoImmagineDaiByte(await webpVero()), "image/webp");
  });

  it("⚠️ un tipo dichiarato che mente NON vince sui byte", async () => {
    const png = await pngVero();
    assert.equal(tipoImmagineReale(png, "image/jpeg"), "image/png");
    assert.equal(tipoImmagineReale(png, "image/webp"), "image/png");
    // E il caso onesto resta identico: nessun cambio di comportamento.
    assert.equal(tipoImmagineReale(png, "image/png"), "image/png");
  });

  it("su byte che non si riconoscono si tiene il dichiarato, non si inventa", () => {
    // Un formato che non sappiamo annusare non deve diventare un rifiuto: la
    // conservazione continua a funzionare com'è sempre stata.
    const ignoti = Buffer.from("non sono un'immagine conosciuta", "utf8");
    assert.equal(tipoImmagineDaiByte(ignoti), null);
    assert.equal(tipoImmagineReale(ignoti, "image/png"), "image/png");
  });

  it("un buffer vuoto o troncato non fa esplodere niente", () => {
    assert.equal(tipoImmagineDaiByte(Buffer.alloc(0)), null);
    assert.equal(tipoImmagineDaiByte(Buffer.from([0x89])), null);
    // I primi quattro byte di un RIFF senza il "WEBP" che viene dopo.
    assert.equal(tipoImmagineDaiByte(Buffer.from("RIFF", "utf8")), null);
  });
});

describe("⚠️ due riprove della STESSA immagine finiscono sullo stesso oggetto", () => {
  it("il tipo dichiarato dal browser non cambia il nome del file", async () => {
    const png = await pngVero();
    const { tipi, conserva } = testimone();
    const dipendenze = { misura: misuraImmagine, conserva };

    // Primo tentativo: il fornitore ha detto la verità.
    await riprovaConservazione(
      { dati: png, contentType: "image/png", prompt: "p", chiave: CHIAVE },
      dipendenze,
    );
    // Seconda riprova, stessa chiave, stessi byte — ma il data URL che torna
    // dal browser dichiara un altro tipo. È il caso che oggi produce un SECONDO
    // file su R2 e una SECONDA riga nell'elenco.
    await riprovaConservazione(
      { dati: png, contentType: "image/jpeg", prompt: "p", chiave: CHIAVE },
      dipendenze,
    );

    assert.deepEqual(
      tipi,
      ["image/png", "image/png"],
      "stessa immagine e stessa chiave: a chi scrive deve arrivare lo stesso tipo, " +
        "o l'estensione cambia e con lei il nome dell'oggetto",
    );
  });

  it("e vale anche per WebP: si riconosce il RIFF, non l'etichetta", async () => {
    const webp = await webpVero();
    const { tipi, conserva } = testimone();
    await riprovaConservazione(
      { dati: webp, contentType: "image/png", prompt: "p", chiave: CHIAVE },
      { misura: misuraImmagine, conserva },
    );
    assert.deepEqual(tipi, ["image/webp"]);
  });
});

describe("la consegna e la riprova dichiarano lo stesso tipo", () => {
  it("⚠️ altrimenti la PRIMA scrittura e la riprova usano due nomi diversi", async () => {
    const png = await pngVero();
    const consegna = testimone();
    const riprova = testimone();

    const esito = await consegnaImmagine(
      {
        dati: png,
        // Il fornitore dichiara male: succede, e non deve costare un doppione.
        contentType: "image/jpeg",
        prompt: "p",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      { misura: misuraImmagine, conserva: consegna.conserva, conta: async () => {}, firmaRicevuta: () => null },
    );
    assert.equal(esito.stato, "consegnata");

    await riprovaConservazione(
      { dati: png, contentType: "image/png", prompt: "p", chiave: CHIAVE },
      { misura: misuraImmagine, conserva: riprova.conserva },
    );

    assert.deepEqual(
      [consegna.tipi[0], riprova.tipi[0]],
      ["image/png", "image/png"],
      "consegna e riprova devono concordare, o la riprova crea un secondo oggetto",
    );
  });

  it("e il data URL consegnato dice il tipo VERO, così quello che torna combacia", async () => {
    const png = await pngVero();
    const { conserva } = testimone();
    const esito = await consegnaImmagine(
      {
        dati: png,
        contentType: "image/jpeg",
        prompt: "p",
        chiesta: ORIZZONTALE,
        chiaveConservazione: CHIAVE,
      },
      { misura: misuraImmagine, conserva, conta: async () => {}, firmaRicevuta: () => null },
    );
    if (esito.stato !== "consegnata") throw new Error("attesa una consegna");
    assert.ok(
      esito.corpo.data.startsWith("data:image/png;base64,"),
      "il data URL deve dichiarare i byte veri, non l'etichetta del fornitore " +
        `(${esito.corpo.data.slice(0, 32)})`,
    );
  });
});
