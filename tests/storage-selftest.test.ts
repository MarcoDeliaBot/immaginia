import assert from "node:assert/strict";
import test from "node:test";

import {
  CHIAVE_PROVA,
  classifyStorageError,
  rawErrorCode,
  STORAGE_CHECK_HINT,
} from "../src/lib/storage/selftest";

test("riconosce le credenziali rifiutate — il caso di chi aggiorna una chiave sola", () => {
  // È il difetto piu' probabile: si crea un token nuovo su Cloudflare e si
  // aggiorna solo il secret, lasciando il vecchio Access Key ID.
  assert.equal(
    classifyStorageError(new Error("SignatureDoesNotMatch: The request signature we calculated does not match")),
    "credenziali-rifiutate",
  );
  assert.equal(classifyStorageError({ Code: "InvalidAccessKeyId" }), "credenziali-rifiutate");
});

test("distingue «non puo' scrivere» da «chiave sbagliata»", () => {
  // Due rimedi diversi: una spunta su Cloudflare contro un token nuovo. Dire
  // «non ha funzionato» manderebbe a rifare tutto da capo.
  assert.equal(classifyStorageError({ Code: "AccessDenied" }), "senza-permesso-scrittura");
  assert.equal(classifyStorageError(new Error("403 Forbidden")), "senza-permesso-scrittura");
});

test("riconosce il bucket irraggiungibile", () => {
  assert.equal(classifyStorageError({ Code: "NoSuchBucket" }), "bucket-irraggiungibile");
  assert.equal(classifyStorageError(new TypeError("fetch failed")), "bucket-irraggiungibile");
  assert.equal(classifyStorageError(new Error("getaddrinfo ENOTFOUND x.r2.dev")), "bucket-irraggiungibile");
});

test("la causa vera puo' stare annidata sotto un errore generico", () => {
  const dentro = new Error("AccessDenied");
  const fuori = new Error("upload failed");
  (fuori as { cause?: unknown }).cause = dentro;
  assert.equal(classifyStorageError(fuori), "senza-permesso-scrittura");
});

test("una catena di cause circolare non manda in ciclo infinito", () => {
  const a = new Error("x");
  const b = new Error("y");
  (a as { cause?: unknown }).cause = b;
  (b as { cause?: unknown }).cause = a;
  assert.equal(classifyStorageError(a), "errore-sconosciuto");
});

test("un errore che non dice niente non viene classificato a caso", () => {
  assert.equal(classifyStorageError(null), "errore-sconosciuto");
  assert.equal(classifyStorageError(new Error("")), "errore-sconosciuto");
  assert.equal(classifyStorageError(new Error("boh")), "errore-sconosciuto");
});

test("la chiave di prova e' fissa e riconoscibile: ripeterla non riempie il bucket", () => {
  assert.ok(CHIAVE_PROVA.startsWith("_diagnostica/"), "deve stare in una cartella sua");
  assert.ok(!CHIAVE_PROVA.includes("{"), "niente parti variabili: sarebbe un file nuovo ogni volta");
});

test("ogni esito ha una frase che dice cosa fare, non solo cosa e' successo", () => {
  for (const [esito, frase] of Object.entries(STORAGE_CHECK_HINT)) {
    assert.ok(frase.length > 30, `${esito}: troppo corta per spiegare qualcosa`);
    assert.ok(!frase.includes("undefined"), `${esito}: frase incompleta`);
  }
  // Le due che portano a un rimedio devono NOMINARE il rimedio.
  assert.match(STORAGE_CHECK_HINT["senza-permesso-scrittura"], /Object Read & Write/);
  assert.match(STORAGE_CHECK_HINT["credenziali-rifiutate"], /Access Key ID/);
});

test("il codice grezzo distingue i due guasti che «credenziali-rifiutate» confonde", () => {
  // Stesso esito classificato, rimedi diversi: uno vuole entrambe le chiavi
  // nuove, l'altro solo il Secret. Senza il codice si tira a indovinare.
  assert.equal(rawErrorCode({ Code: "InvalidAccessKeyId" }), "InvalidAccessKeyId");
  assert.equal(rawErrorCode({ Code: "SignatureDoesNotMatch" }), "SignatureDoesNotMatch");
});

test("il codice si pesca anche annidato, e «Error» generico non conta", () => {
  const dentro = { Code: "AccessDenied" };
  const fuori = new Error("upload failed");
  (fuori as { cause?: unknown }).cause = dentro;
  assert.equal(rawErrorCode(fuori), "AccessDenied");
  // `name: "Error"` e' il nome di default di ogni Error: non dice niente.
  assert.equal(rawErrorCode(new Error("boom")), null);
});

test("dal codice non esce niente che non sia un nome d'errore", () => {
  // Da un guasto di rete puo' arrivare di tutto: indirizzi, host, stringhe di
  // connessione. Su una rotta pubblica esce solo cio' che e' un nome.
  assert.equal(rawErrorCode({ code: "ENOTFOUND 889dfb.r2.cloudflarestorage.com" }), null);
  assert.equal(rawErrorCode({ Code: "a" }), null);
  assert.equal(rawErrorCode({ Code: "X".repeat(60) }), null);
  assert.equal(rawErrorCode(null), null);
});
