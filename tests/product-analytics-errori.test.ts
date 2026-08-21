import assert from "node:assert/strict";
import test from "node:test";

import {
  ANTIRIMBALZO_MS,
  creaStatoClientError,
  decideClientError,
  MAX_CLIENT_ERROR_SESSIONE,
} from "../src/lib/product-analytics";

// ── IL CANCELLINO DEI client_error (voce 181, 18/8) ──────────────────────────
//
// Il difetto di produzione: con un endpoint 503 o una rete lenta il browser
// genera un flusso perpetuo di eventi client_error — nessun tetto, nessun
// antirimbalzo, e gli errori della spedizione stessa rientravano dalla
// finestra. La cura e' una funzione pura: qui si prova con un orologio finto,
// senza browser e senza dover sporgere davvero un endpoint guasto.

const T0 = 1_800_000_000_000;

test("il tetto si ferma a dieci eventi per pagina, e lo dice", () => {
  const stato = creaStatoClientError();
  for (let i = 0; i < MAX_CLIENT_ERROR_SESSIONE; i += 1) {
    const decisione = decideClientError(stato, { kind: "error", messaggio: `errore ${i}` }, T0 + i);
    assert.equal(decisione.spedisci, true, `l'errore ${i} deve partire`);
  }
  const oltre = decideClientError(stato, { kind: "error", messaggio: "l'undicesimo" }, T0 + 100);
  assert.deepEqual(oltre, { spedisci: false, motivo: "tetto" });
});

test("lo stesso errore identico non riparte per trenta secondi, uno diverso si", () => {
  const stato = creaStatoClientError();
  const primo = decideClientError(stato, { kind: "error", messaggio: "stesso guasto" }, T0);
  assert.equal(primo.spedisci, true);
  const ripetuto = decideClientError(stato, { kind: "error", messaggio: "stesso guasto" }, T0 + 1_000);
  assert.deepEqual(ripetuto, { spedisci: false, motivo: "antirimbalzo" });
  const altro = decideClientError(stato, { kind: "error", messaggio: "un altro guasto" }, T0 + 2_000);
  assert.equal(altro.spedisci, true, "un errore DIVERSO non e' un rimbalzo");
  const dopoCongedo = decideClientError(
    stato,
    { kind: "error", messaggio: "stesso guasto" },
    T0 + ANTIRIMBALZO_MS + 1,
  );
  assert.equal(dopoCongedo.spedisci, true, "passati trenta secondi lo stesso errore riparte");
});

test("cio' che riguarda la spedizione stessa non rientra dalla finestra", () => {
  const stato = creaStatoClientError();
  const dalMessaggio = decideClientError(stato, {
    kind: "unhandledrejection",
    messaggio: "fetch failed POST /api/analytics/events",
  }, T0);
  assert.deepEqual(dalMessaggio, { spedisci: false, motivo: "auto-esclusione" });
  const dallaRisorsa = decideClientError(stato, {
    kind: "error",
    origine: "https://www.immaginia.com/api/analytics/events",
  }, T0);
  assert.deepEqual(dallaRisorsa, { spedisci: false, motivo: "auto-esclusione" });
  // e l'auto-esclusione non consuma nemmeno il tetto
  assert.equal(stato.spediti, 0);
});

test("un pezzo che non arriva non e' un difetto: non parte e non consuma il tetto", () => {
  const stato = creaStatoClientError();
  // Il messaggio VERO, copiato da una corsa della suite Community del 21/8.
  const dalWorker = decideClientError(
    stato,
    {
      kind: "error",
      messaggio:
        "Uncaught NetworkError: Failed to execute 'importScripts' on 'WorkerGlobalScope': The script at 'http://localhost:3100/_next/static/chunks/7246.e75561dffa7d2903.js' failed to load.",
    },
    T0,
  );
  assert.deepEqual(dalWorker, { spedisci: false, motivo: "caricamento-mancato" });
  // E la formula di webpack, che dice lo stesso fatto con altre parole.
  const dalChunk = decideClientError(
    stato,
    { kind: "error", messaggio: "ChunkLoadError: Loading chunk 5509 failed." },
    T0 + 1,
  );
  assert.deepEqual(dalChunk, { spedisci: false, motivo: "caricamento-mancato" });
  assert.equal(stato.spediti, 0, "un trasporto interrotto non consuma il tetto");
  // ⚠️ IL CONTROLLO CHE CONTA: il cerchio e' STRETTO. Un'eccezione vera —
  // quella che ha davvero bisogno di essere vista — continua a partire.
  const vera = decideClientError(
    stato,
    { kind: "error", messaggio: "x is not a function" },
    T0 + 2,
  );
  assert.equal(vera.spedisci, true, "un'eccezione VERA continua a partire");
});

test("il tetto precede la mappa: dieci chiavi al massimo, e restano contabili", () => {
  const stato = creaStatoClientError();
  for (let i = 0; i < 80; i += 1) {
    decideClientError(stato, { kind: "error", messaggio: `errore numero ${i}` }, T0 + i * 1_000);
  }
  // Dieci spediti, e la mappa contiene esattamente quelli: la pulizia non
  // serve perche' il tetto arriva PRIMA di ogni crescita della mappa.
  assert.equal(stato.spediti, MAX_CLIENT_ERROR_SESSIONE);
  assert.equal(stato.ultimi.size, MAX_CLIENT_ERROR_SESSIONE);
  // e dopo il congedo dell'antirimbalzo il tetto resta: il gocciolio e' chiuso
  const dopo = decideClientError(
    stato,
    { kind: "error", messaggio: "errore numero 0" },
    T0 + 10 * ANTIRIMBALZO_MS,
  );
  assert.deepEqual(dopo, { spedisci: false, motivo: "tetto" });
});
