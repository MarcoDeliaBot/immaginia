import assert from "node:assert/strict";
import test from "node:test";

import {
  ERRORE_LINK_EDITOR_SPENTO,
  ERRORE_PIANO_NON_LEGGIBILE,
  ERRORE_PIANO_RICHIESTO,
  NOME_COOKIE_OSPITE,
  PREFISSO_OSPITE,
  decidiIngressoOspite,
  eOspite,
  etichettaPresenzaOspite,
  identitaOspite,
  nomeOspite,
  nuovaSessioneOspite,
  sessioneOspiteValida,
  spaccaIdentitaOspite,
  tipoImmagineDaiByte,
} from "@/features/collaborazione/ospite";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248 — L'IDENTITÀ DELL'OSPITE E L'INGRESSO, REGOLE PURE.
// `ospite:<link>:<sessione>`: la costruisce il server, si riconosce dal
// PREFISSO (mai dalla forma: la colonna è text, non uuid), e si scompone
// senza ambiguità anche se l'id del link contenesse due punti. L'ingresso è
// UNA decisione per tutte le porte (operazioni, progetto, caricamento), e le
// immagini dell'ospite le riconoscono i BYTE, non il nome.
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

// ── L'INGRESSO ───────────────────────────────────────────────────────────────

test("l'ingresso decide nell'ordine: gettone → ruolo → interruttore → piano", () => {
  const editor = { role: "editor" };
  assert.deepEqual(decidiIngressoOspite({ link: null, accesa: true, piano: "pro" }), { ok: false, stato: 404, errore: "expired" });
  assert.deepEqual(decidiIngressoOspite({ link: { role: "approver" }, accesa: true, piano: "pro" }), { ok: false, stato: 403, errore: "forbidden" });
  assert.deepEqual(decidiIngressoOspite({ link: editor, accesa: false, piano: "pro" }), { ok: false, stato: 403, errore: ERRORE_LINK_EDITOR_SPENTO });
  assert.deepEqual(decidiIngressoOspite({ link: editor, accesa: true, piano: null }), { ok: false, stato: 503, errore: ERRORE_PIANO_NON_LEGGIBILE });
  assert.deepEqual(decidiIngressoOspite({ link: editor, accesa: true, piano: "gratis" }), { ok: false, stato: 403, errore: ERRORE_PIANO_RICHIESTO });
  assert.deepEqual(decidiIngressoOspite({ link: editor, accesa: true, piano: "pro" }), { ok: true });
  assert.deepEqual(decidiIngressoOspite({ link: editor, accesa: true, piano: "ultra" }), { ok: true });
  // un gettone morto vince su tutto: nemmeno l'interruttore spento si vede
  assert.equal(decidiIngressoOspite({ link: null, accesa: false, piano: null }).ok === false && (decidiIngressoOspite({ link: null, accesa: false, piano: null }) as { stato: number }).stato, 404);
});

// ── LE IMMAGINI DELL'OSPITE: LO DICONO I BYTE ───────────────────────────────

const byte = (...b: number[]) => new Uint8Array(b);

test("png, jpeg, gif e webp si riconoscono dai primi byte", () => {
  assert.equal(tipoImmagineDaiByte(byte(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0)), "image/png");
  assert.equal(tipoImmagineDaiByte(byte(0xff, 0xd8, 0xff, 0xe0, 0, 0)), "image/jpeg");
  assert.equal(tipoImmagineDaiByte(byte(0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0)), "image/gif");
  assert.equal(tipoImmagineDaiByte(byte(0x47, 0x49, 0x46, 0x38, 0x37, 0x61, 0)), "image/gif");
  assert.equal(tipoImmagineDaiByte(byte(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0)), "image/webp");
});

test("⚠️ un file che DICE di essere un'immagine ma non lo è nei byte viene respinto", () => {
  // un html, un pdf, un mp4, uno svg, un file vuoto, un png troncato
  assert.equal(tipoImmagineDaiByte(new TextEncoder().encode("<html><script>alert(1)</script>")), null);
  assert.equal(tipoImmagineDaiByte(new TextEncoder().encode("%PDF-1.4")), null);
  assert.equal(tipoImmagineDaiByte(byte(0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d)), null);
  assert.equal(tipoImmagineDaiByte(new TextEncoder().encode("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>")), null);
  assert.equal(tipoImmagineDaiByte(byte()), null);
  assert.equal(tipoImmagineDaiByte(byte(0x89, 0x50, 0x4e, 0x47)), null);
  // RIFF che non è WEBP (un wav)
  assert.equal(tipoImmagineDaiByte(byte(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45)), null);
});
