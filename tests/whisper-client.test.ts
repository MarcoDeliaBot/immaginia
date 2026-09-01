import assert from "node:assert/strict";
import test from "node:test";

import {
  trascriviConServizio,
  type SegmentoVoce,
} from "../src/lib/server/whisper-client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 256 — IL CLIENT DEL SERVIZIO, PROVATO SENZA RETE (tranche 1).
//
// La rete entra come parametro (la strada di flux-space): le prove decodono
// che cosa risponde il «servizio» e QUANDO. Il capitolato nomina tre casi —
// risposta buona, lenta, rotta — e qui ognuno ha la sua prova, più le rotte
// che nessuno nomina ma che arrivano uguale: JSON straniero, campi mancanti,
// numeri rotti. Una risposta che non si capisce diventa `risposta-rotta`,
// mai un mezzo sottotitolo.
// ─────────────────────────────────────────────────────────────────────────────

const AUDIO = new Uint8Array([1, 2, 3, 4]);

const risposta = (corpo: unknown, stato = 200): Response =>
  new Response(JSON.stringify(corpo), {
    status: stato,
    headers: { "Content-Type": "application/json" },
  });

test("risposta buona: i segmenti arrivano con i tempi, l'audio è nella richiesta", async () => {
  const segmenti: SegmentoVoce[] = [
    { inizio: 0.5, fine: 2, testo: "Benvenuto in Immaginia" },
    { inizio: 2, fine: 4, testo: "I sottotitoli si scrivono qui" },
  ];
  const registro: { corpo: FormData | null; indirizzo: string } = {
    corpo: null,
    indirizzo: "",
  };
  const fetchFinto = (async (indirizzo: string | URL, init?: RequestInit) => {
    registro.indirizzo = String(indirizzo);
    registro.corpo = init?.body as FormData;
    return risposta({ segmenti });
  }) as unknown as typeof fetch;

  const esito = await trascriviConServizio({
    endpoint: "http://whisper.interno:9000",
    audio: AUDIO,
    fetchImpl: fetchFinto,
  });

  assert.deepEqual(esito, { ok: true, segmenti });
  assert.equal(registro.indirizzo, "http://whisper.interno:9000");
  assert.ok(registro.corpo instanceof FormData, "il corpo è multipart");
  const audio = registro.corpo.get("audio");
  assert.ok(audio instanceof Blob && audio.size === AUDIO.length, "l'audio viaggia intero");
  assert.equal(registro.corpo.get("lingua"), "it");
});

test("una fine mancante sull'ultimo segmento è lecita (la sistema chunksToCues)", async () => {
  const fetchFinto = (async () =>
    risposta({
      segmenti: [{ inizio: 0, fine: 1.5, testo: "prima" }, { inizio: 1.5, fine: null, testo: "ultima" }],
    })) as unknown as typeof fetch;
  const esito = await trascriviConServizio({ endpoint: "http://x", audio: AUDIO, fetchImpl: fetchFinto });
  assert.ok(esito.ok);
  assert.equal(esito.ok && esito.segmenti[1].fine, null);
});

test("risposta lenta: oltre il limite smette e dice «timeout», non resta appesa", async () => {
  const fetchFinto = (async (_: string | URL, init?: RequestInit) => {
    // una risposta che non arriva mai, ma si ferma col segnale del client.
    // VOCE 281: un socket VERO, mentre è aperto, tiene sveglio il ciclo degli
    // eventi (è `ref`); il finto qui sotto non aveva nulla di ref, quindi il
    // ciclo si svuotava prima che scattasse il timer `unref` di
    // AbortSignal.timeout: la promessa restava appesa e il corridore uccideva
    // tutto quello che veniva dopo. Questo timer è la simulazione del socket:
    // tiene il ciclo vivo per il tempo dell'attesa e viene pulito all'abort —
    // la prova continua a promettere esattamente quello che prometteva.
    return new Promise<Response>((_, reject) => {
      const socketFinto = setTimeout(() => {}, 10_000);
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(socketFinto);
        const e = new Error("The operation was aborted.");
        e.name = "AbortError";
        reject(e);
      });
    });
  }) as unknown as typeof fetch;
  const esito = await trascriviConServizio({
    endpoint: "http://x",
    audio: AUDIO,
    fetchImpl: fetchFinto,
    timeoutMs: 30,
  });
  assert.deepEqual(esito, { ok: false, motivo: "timeout" });
});

test("risposta rotta: HTTP 500 → motivo «http» col codice, zero segmenti", async () => {
  const fetchFinto = (async () => risposta({ errore: "GPU giù" }, 500)) as unknown as typeof fetch;
  const esito = await trascriviConServizio({ endpoint: "http://x", audio: AUDIO, fetchImpl: fetchFinto });
  assert.deepEqual(esito, { ok: false, motivo: "http", stato: 500 });
});

test("risposta rotta: JSON straniero o campi rotti → «risposta-rotta», mai mezzo sottotitolo", async () => {
  const casi: unknown[] = [
    { segmenti: "tre" }, // non è un elenco
    { segmenti: [{ tempo: 1, testo: "senza inizio" }] }, // campo mancante
    { segmenti: [{ inizio: Number.NaN, fine: null, testo: "inizio rotto" }] }, // numero rotto
    { segmenti: [{ inizio: 0, fine: 1 }] }, // senza testo
    { qui: "non c'entrano" }, // JSON legittimo ma straniero
  ];
  for (const corpo of casi) {
    const fetchFinto = (async () => risposta(corpo)) as unknown as typeof fetch;
    const esito = await trascriviConServizio({ endpoint: "http://x", audio: AUDIO, fetchImpl: fetchFinto });
    assert.deepEqual(
      esito,
      { ok: false, motivo: "risposta-rotta" },
      `il corpo ${JSON.stringify(corpo)} doveva essere rifiutato`,
    );
  }
});

test("rete rotta: il fetch che lancia → motivo «rete»", async () => {
  const fetchFinto = (async () => {
    throw new Error("ECONNREFUSED (finto)");
  }) as unknown as typeof fetch;
  const esito = await trascriviConServizio({ endpoint: "http://x", audio: AUDIO, fetchImpl: fetchFinto });
  assert.deepEqual(esito, { ok: false, motivo: "rete" });
});
