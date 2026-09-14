import assert from "node:assert/strict";
import test, { describe } from "node:test";

import {
  riidrataCestino,
  separaScadute,
  SCADENZA_CESTINO_GIORNI,
  type EntrataCestino,
} from "../src/features/video/cestino-audio-deposito";
import { creaCestinoAudio } from "../src/features/video/cestino-audio";
import { riattaccaAudio, type TracciaAudio } from "../src/features/durata/audio";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 4 (396) — IL CICLO DI VITA DEL CESTINO PERSISTENTE.
//
// Sessione 1: la rimozione DEPOSITA la traccia (con la data). Sessione 2: il
// cestino nuovo si RI-IDRATA dal deposito — i byte tornano per assetId con un
// URL fresco, e l'«Annulla» ricostruito riattacca. La scadenza (sette giorni)
// e i byte persi si cancellano e si dicono: niente vivi finti.
// ─────────────────────────────────────────────────────────────────────────────

const traccia = (id: string, assetId: string): TracciaAudio => ({
  id,
  assetId,
  name: `${id}.wav`,
  start: 0,
  trimIn: 0,
  trimOut: 2,
  volume: 0.8,
  fadeIn: 0,
  fadeOut: 0,
});

const GIORNO = 24 * 60 * 60 * 1000;
const ADesso = 1_000_000_000;

const depositoFinto = () => {
  // le chiavi REALI: il cestino per traccia.id, i byte per assetId
  const righe = new Map<string, EntrataCestino>();
  const byte = new Map<string, Blob>();
  const cancellati: string[] = [];
  return {
    salva: (t: TracciaAudio, blob: Blob, entrata: EntrataCestino) => {
      righe.set(t.id, entrata);
      byte.set(t.assetId, blob);
    },
    byteDi: async (assetId: string) => byte.get(assetId) ?? null,
    entrate: (): EntrataCestino[] => [...righe.values()],
    cancellati,
    cancella: async (id: string) => {
      righe.delete(id);
      cancellati.push(id);
    },
  };
};

const creaUrlDi = (nome: string) => (blob: Blob) => `blob:fresco-${nome}`;

describe("396: la scadenza del cestino (sette giorni, dichiarata)", () => {
  test("SCADENZA_CESTINO_GIORNI è 7", () => {
    assert.equal(SCADENZA_CESTINO_GIORNI, 7);
  });

  test("una entrata di oggi è valida, una di otto giorni fa è scaduta", () => {
    const entrate: EntrataCestino[] = [
      { traccia: traccia("fresca", "a1"), durataSorgente: 4, cestinatoAt: ADesso - GIORNO },
      { traccia: traccia("vecchia", "a2"), durataSorgente: 4, cestinatoAt: ADesso - 8 * GIORNO },
    ];
    const { validi, scadute } = separaScadute(entrate, ADesso);
    assert.deepEqual(validi.map((e) => e.traccia.id), ["fresca"]);
    assert.deepEqual(scadute.map((e) => e.traccia.id), ["vecchia"]);
  });

  test("il confine è la scadenza esatta: alla stessa ora è già scaduta", () => {
    const { scadute } = separaScadute(
      [{ traccia: traccia("x", "a"), durataSorgente: 1, cestinatoAt: ADesso - 7 * GIORNO }],
      ADesso,
    );
    assert.equal(scadute.length, 1);
  });
});

describe("396: il ciclo di vita su due sessioni", () => {
  test("rimuovi → sessione muore → sessione nuova ri-idrata → l'Annulla ricostruito riattacca i byte", async () => {
    // SESSIONE 1: l'audio era nel deposito (voce 6), la rimozione lo cestina
    const deposito = depositoFinto();
    const t1 = traccia("a-uno", "a1");
    deposito.salva(t1, new Blob(["byte-di-prova"], { type: "audio/wav" }), {
      traccia: t1,
      durataSorgente: 4,
      cestinatoAt: ADesso - GIORNO,
    });

    // SESSIONE 2: il cestino di sessione nasce VUOTO — e si ri-idrata dal
    // deposito, con i byte presi per assetId e un URL fresco
    const cestino = creaCestinoAudio();
    const riaporato = await riidrataCestino(deposito.entrate(), deposito.byteDi, {
      adesso: ADesso,
      creaUrl: creaUrlDi("a-uno"),
    });
    for (const v of riaporato.vivi) cestino.metti(v);
    assert.equal(cestino.conta(), 1, "il cestino della sessione nuova ha il vivo");

    // l'«Annulla» ricostruito: il documento nomina la traccia → torna dai byte
    const attaccate = riattaccaAudio(
      [traccia("a-uno", "a1")],
      cestino.lista<ReturnType<typeof vivoDi>>(),
    );
    assert.equal(attaccate.length, 1);
    assert.equal(attaccate[0].url, "blob:fresco-a-uno", "i byte tornano con un URL vivo");
    assert.equal(attaccate[0].durataSorgente, 4);
  });

  test("i byte persi si dichiarano: il vivo non torna finto", async () => {
    const deposito = depositoFinto();
    deposito.salva(traccia("persa", "a-perso"), new Blob(["x"]), {
      traccia: traccia("persa", "a-perso"),
      durataSorgente: 3,
      cestinatoAt: ADesso - GIORNO,
    });
    const { vivi, perse } = await riidrataCestino(deposito.entrate(), async () => null, {
      adesso: ADesso,
    });
    assert.deepEqual(vivi, []);
    assert.equal(perse.length, 1);
    assert.equal(perse[0]?.traccia.id, "persa");
  });

  test("le scadute e le perse si cancellano dal deposito all'apertura", async () => {
    const deposito = depositoFinto();
    deposito.salva(traccia("scaduta", "a-scaduta"), new Blob(["x"]), {
      traccia: traccia("scaduta", "a-scaduta"),
      durataSorgente: 3,
      cestinatoAt: ADesso - 8 * GIORNO,
    });
    deposito.salva(traccia("persa", "a-persa"), new Blob(["x"]), {
      traccia: traccia("persa", "a-persa"),
      durataSorgente: 3,
      cestinatoAt: ADesso - GIORNO,
    });
    const { vivi, scadute, perse } = await riidrataCestino(deposito.entrate(), async (assetId) =>
      assetId === "a-persa" ? null : new Blob(["x"]),
    );
    assert.equal(vivi.length, 0);
    for (const e of [...scadute, ...perse]) await deposito.cancella(e.traccia.id);
    assert.deepEqual([...deposito.cancellati].sort(), ["persa", "scaduta"]);
  });
});

function vivoDi(t: TracciaAudio) {
  return {
    traccia: t,
    file: new File([], "x.wav"),
    url: `blob:${t.id}`,
    durataSorgente: 4,
  };
}
