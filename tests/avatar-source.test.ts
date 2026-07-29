// Prove della regola sull'AVATAR (30/7, voce D4).
//
// Perche' questa regola esiste, in una riga: il 22/7 un avatar data URL dentro
// il token JWT ha fatto rispondere 494 a TUTTO il sito per l'utente che lo
// aveva, a ogni accesso. Allora si e' tolta l'immagine dal token; la causa —
// un'immagine intera dentro un campo di testo — e' rimasta fino a oggi, e
// l'audit del traffico database la segnalava da giorni.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  MAX_LUNGHEZZA_AVATAR,
  controllaAvatar,
  valoreAvatar,
} from "../src/lib/avatar-source";

test("un indirizzo nostro passa", () => {
  const e = controllaAvatar("/api/files/uploads/u1/1234-abcd.jpg");
  assert.equal(e.ok, true);
  assert.equal(e.motivo, undefined);
});

test("un https passa: gli avatar di Google e GitHub arrivano da fuori", () => {
  assert.equal(controllaAvatar("https://lh3.googleusercontent.com/a/abc123").ok, true);
  assert.equal(controllaAvatar("https://avatars.githubusercontent.com/u/42").ok, true);
});

test("un data URL viene RIFIUTATO, ed e' il punto di tutta la voce", () => {
  const e = controllaAvatar("data:image/jpeg;base64,/9j/4AAQSkZJRg" + "A".repeat(20_000));
  assert.equal(e.ok, false);
  assert.equal(e.motivo, "data-url");
  assert.ok((e.lunghezza ?? 0) > 20_000, "e si dice quanto era lungo");
});

test("un data URL CORTO viene rifiutato per quello che e', non per la lunghezza", () => {
  // Un GIF trasparente da un pixel sta in poche decine di caratteri. Rifiutarlo
  // dicendo «troppo lungo» manderebbe a cercare la cosa sbagliata.
  const e = controllaAvatar("data:image/gif;base64,R0lGODlhAQABAAAAACw=");
  assert.equal(e.ok, false);
  assert.equal(e.motivo, "data-url");
});

test("le maiuscole non aggirano il controllo", () => {
  assert.equal(controllaAvatar("DATA:image/png;base64,AAA").motivo, "data-url");
  assert.equal(controllaAvatar("  data:image/png;base64,AAA  ").motivo, "data-url");
});

test("togliere l'immagine si deve poter fare", () => {
  for (const vuoto of [null, undefined, "", "   "]) {
    assert.equal(controllaAvatar(vuoto).ok, true, JSON.stringify(vuoto));
  }
  assert.equal(valoreAvatar(""), null);
  assert.equal(valoreAvatar("   "), null);
  assert.equal(valoreAvatar(null), null);
});

test("un indirizzo troppo lungo si rifiuta, col numero", () => {
  const lungo = "https://esempio.test/" + "a".repeat(MAX_LUNGHEZZA_AVATAR);
  const e = controllaAvatar(lungo);
  assert.equal(e.ok, false);
  assert.equal(e.motivo, "troppo-lungo");
  assert.equal(e.lunghezza, lungo.length);
});

test("esattamente al limite passa: la soglia e' inclusiva", () => {
  const esatto = "https://e.test/" + "a".repeat(MAX_LUNGHEZZA_AVATAR - 15);
  assert.equal(esatto.length, MAX_LUNGHEZZA_AVATAR);
  assert.equal(controllaAvatar(esatto).ok, true);
});

test("gli schemi che non sono ne' nostri ne' https si rifiutano", () => {
  // `javascript:` e `http:` non hanno niente a che fare con un'immagine di
  // profilo, e uno dei due e' un vettore.
  for (const brutto of [
    "javascript:alert(1)",
    "http://esempio.test/a.jpg",
    "file:///C:/a.jpg",
    "uploads/u1/a.jpg",
  ]) {
    assert.equal(controllaAvatar(brutto).motivo, "schema-non-ammesso", brutto);
  }
});

test("un valore che non e' una stringa non passa", () => {
  assert.equal(controllaAvatar(42).ok, false);
  assert.equal(controllaAvatar({}).ok, false);
});

test("il limite e' il numero dichiarato, e resta provato", () => {
  assert.equal(MAX_LUNGHEZZA_AVATAR, 512);
});
