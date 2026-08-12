// ─────────────────────────────────────────────────────────────────────────────
// LE MISURE SI LEGGONO DAL FILE (voce 106, 12/8) — provato su file veri.
//
// La prova non finge un'immagine: la **fabbrica**, con `sharp`, alle misure
// esatte dei cinque preset e nei tre formati che i due fornitori restituiscono
// davvero (PNG dal principale, WebP dal ripiego su Space, JPEG per completezza).
//
// ⚠️ E NON È «SHARP CHE CONFERMA SHARP». Per il PNG le misure attese non
// arrivano dal lettore che stiamo provando: si leggono **a mano** dai byte 16-23
// dell'intestazione IHDR, che sono undici righe di specifica e nessuna
// dipendenza. Se un giorno `sharp` sbagliasse, o se qualcuno sostituisse il
// lettore con qualcosa che torna il preset, questi due numeri non
// combacerebbero più. Una sonda che si conferma da sola non è una sonda.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import { confrontaProporzioni } from "../src/lib/proporzioni-immagine";
import { misuraImmagine } from "../src/lib/server/misura-immagine";

/** Un'immagine vera, tinta unita, alle misure chieste. */
const immagineVera = (
  width: number,
  height: number,
  formato: "png" | "jpeg" | "webp",
): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    [formato]()
    .toBuffer();

/**
 * Le misure scritte nell'intestazione IHDR di un PNG, lette senza librerie.
 *
 * Firma (8 byte) · lunghezza del blocco (4) · nome del blocco «IHDR» (4) ·
 * larghezza (4, big-endian) · altezza (4). È il controllo indipendente.
 */
const misureDallIntestazionePng = (png: Buffer) => {
  assert.equal(
    png.subarray(0, 8).toString("hex"),
    "89504e470d0a1a0a",
    "il file fabbricato non è un PNG",
  );
  assert.equal(png.subarray(12, 16).toString("ascii"), "IHDR", "IHDR non è il primo blocco");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

describe("misuraImmagine legge il file, non l'etichetta", () => {
  for (const preset of IMAGE_RATIOS) {
    for (const formato of ["png", "jpeg", "webp"] as const) {
      it(`${preset.id} in ${formato}: ${preset.width}×${preset.height}`, async () => {
        const dati = await immagineVera(preset.width, preset.height, formato);
        const misura = await misuraImmagine(dati);
        assert.deepEqual(misura, { width: preset.width, height: preset.height });
      });
    }
  }

  it("e per il PNG le misure attese non le dà il lettore che stiamo provando", async () => {
    for (const preset of IMAGE_RATIOS) {
      const dati = await immagineVera(preset.width, preset.height, "png");
      const aMano = misureDallIntestazionePng(dati);
      const misurata = await misuraImmagine(dati);
      assert.deepEqual(misurata, aMano, `${preset.id}: lettore e intestazione non combaciano`);
      // E il controllo positivo del controllo: l'intestazione deve dire
      // davvero quello che abbiamo chiesto, altrimenti staremmo confrontando
      // due errori uguali.
      assert.deepEqual(aMano, { width: preset.width, height: preset.height });
    }
  });

  it("un WebP senza perdita si misura come uno con perdita", async () => {
    // Il ripiego su Space restituisce WebP, e le due varianti hanno
    // intestazioni diverse (VP8L e VP8): misurarne una sola non basterebbe.
    const senzaPerdita = await sharp({
      create: { width: 1216, height: 688, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .webp({ lossless: true })
      .toBuffer();
    assert.deepEqual(await misuraImmagine(senzaPerdita), { width: 1216, height: 688 });
  });
});

describe("un file che non si può misurare lo dice, invece di inventare", () => {
  for (const [nome, dati] of [
    ["byte a caso", Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05])],
    ["buffer vuoto", Buffer.alloc(0)],
    ["testo", Buffer.from("questa non è un'immagine", "utf8")],
    ["PNG troncato", Buffer.from("89504e470d0a1a0a", "hex")],
  ] as const) {
    it(`${nome} → null`, async () => {
      assert.equal(await misuraImmagine(dati), null);
    });
  }
});

describe("l'orientamento EXIF conta: valgono le misure che vede il browser", () => {
  it("un JPEG 1216×688 ruotato di un quarto di giro si misura 688×1216", async () => {
    const dati = await sharp({
      create: { width: 1216, height: 688, channels: 3, background: { r: 7, g: 7, b: 7 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    // Nel file resta 1216×688 — è il controllo che la prova stia provando
    // qualcosa: senza, uno scambio mancato passerebbe inosservato.
    const grezzo = await sharp(dati).metadata();
    assert.equal(grezzo.width, 1216);
    assert.equal(grezzo.height, 688);
    assert.equal(grezzo.orientation, 6);
    // Ma sullo schermo è verticale, e sono quelle le misure che devono finire
    // nel progetto: altrimenti l'editor apre una pagina orizzontale intorno a
    // un'immagine verticale.
    assert.deepEqual(await misuraImmagine(dati), { width: 688, height: 1216 });
  });
});

describe("la prova che diventa rossa se si torna a fidarsi del preset", () => {
  const orizzontale = IMAGE_RATIOS.find((preset) => preset.id === "orizzontale")!;

  it("un quadrato ricevuto per una richiesta 16:9 si misura quadrato e viene rifiutato", async () => {
    const dati = await immagineVera(1024, 1024, "png");
    const misura = await misuraImmagine(dati);
    assert.deepEqual(misura, { width: 1024, height: 1024 });
    // ⚠️ La riga che conta: chi si fidasse del preset scriverebbe qui
    // 1216×688 — le misure CHIESTE — e il confronto sotto passerebbe sempre.
    assert.notDeepEqual(misura, { width: orizzontale.width, height: orizzontale.height });
    assert.equal(confrontaProporzioni(orizzontale, misura!).ok, false);
  });

  it("e un 16:9 vero, per la stessa richiesta, passa", async () => {
    const dati = await immagineVera(orizzontale.width, orizzontale.height, "png");
    const misura = await misuraImmagine(dati);
    assert.deepEqual(misura, { width: 1216, height: 688 });
    assert.ok(confrontaProporzioni(orizzontale, misura!).ok);
  });
});
