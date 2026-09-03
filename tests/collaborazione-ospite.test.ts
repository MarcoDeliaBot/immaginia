import assert from "node:assert/strict";
import test from "node:test";

import {
  NOME_COOKIE_OSPITE,
  PREFISSO_OSPITE,
  eOspite,
  etichettaPresenzaOspite,
  identitaOspite,
  nomeOspite,
  nuovaSessioneOspite,
  sessioneOspiteValida,
  spaccaIdentitaOspite,
} from "@/features/collaborazione/ospite";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248, TRANCHE 1 — L'IDENTITÀ DELL'OSPITE, REGOLA PURA.
// `ospite:<link>:<sessione>`: la costruisce il server, si riconosce dal
// PREFISSO (mai dalla forma: la colonna è text, non uuid), e si scompone
// senza ambiguità anche se l'id del link contenesse due punti.
// ─────────────────────────────────────────────────────────────────────────────

test("l'identità porta il prefisso, il link e la sessione, e si scompone", () => {
  const sessione = nuovaSessioneOspite();
  const autore = identitaOspite("lnk-1", sessione);
  assert.equal(autore, `${PREFISSO_OSPITE}lnk-1:${sessione}`);
  assert.equal(eOspite(autore), true);
  assert.deepEqual(spaccaIdentitaOspite(autore), { linkId: "lnk-1", sessione });
});

test("un UUID utente NON è un ospite: si guarda il prefisso, non la forma", () => {
  assert.equal(eOspite("3f2a9c1e-1b2c-4d5e-8f90-1234567890ab"), false);
  assert.equal(eOspite(""), false);
  assert.equal(eOspite(null), false);
  assert.equal(eOspite(undefined), false);
  assert.equal(spaccaIdentitaOspite("3f2a9c1e-1b2c-4d5e-8f90-1234567890ab"), null);
});

test("la sessione è casuale, lunga 12, solo [a-z0-9], e due di seguito sono diverse", () => {
  const a = nuovaSessioneOspite();
  const b = nuovaSessioneOspite();
  assert.match(a, /^[a-z0-9]{12}$/);
  assert.notEqual(a, b);
  assert.equal(sessioneOspiteValida(a), true);
  for (const storta of ["", "ABCDEFGHIJKL", "abc", "abcdefghijkl-", undefined, null, "abcdefghijklm"]) {
    assert.equal(sessioneOspiteValida(storta as string), false, `«${String(storta)}» accettata`);
  }
});

test("una forma storta non si scompone: senza sessione, sessione non nostra, link vuoto", () => {
  assert.equal(spaccaIdentitaOspite("ospite:lnk-1"), null);
  assert.equal(spaccaIdentitaOspite("ospite:lnk-1:TROPPOCORTA"), null);
  assert.equal(spaccaIdentitaOspite(`ospite::${nuovaSessioneOspite()}`), null);
  // un id di link con i due punti dentro: la sessione è l'ULTIMO segmento
  const s = nuovaSessioneOspite();
  assert.deepEqual(spaccaIdentitaOspite(`ospite:a:b:${s}`), { linkId: "a:b", sessione: s });
});

test("il nome scelto: 2–80 caratteri, spazi ripuliti, altrimenti null", () => {
  assert.equal(nomeOspite("  Giulia   Rossi "), "Giulia Rossi");
  assert.equal(nomeOspite("G"), null);
  assert.equal(nomeOspite(" "), null);
  assert.equal(nomeOspite("x".repeat(81)), null);
  assert.equal(nomeOspite("x".repeat(80)), "x".repeat(80));
  assert.equal(nomeOspite(42), null);
  assert.equal(nomeOspite(undefined), null);
  assert.equal(etichettaPresenzaOspite("Giulia"), "Giulia (ospite)");
});

test("il cookie ha un nome suo, che non è quello della sessione utente", () => {
  assert.notEqual(NOME_COOKIE_OSPITE, "authjs.session-token");
  assert.match(NOME_COOKIE_OSPITE, /^[a-z_]+$/);
});
