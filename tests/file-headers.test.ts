// Prove delle intestazioni con cui si servono i FILE DEGLI UTENTI (29/7).
//
// Perche' contano: dal 29/7 i file caricati vivono su www.immaginia.com, quindi
// un file di un utente e' una pagina nostra. Un SVG e' XML e puo' contenere
// `<script>`; la CSP globale del sito ha `script-src 'self' 'unsafe-inline'`,
// che quello script lo AUTORIZZA perche' arriva dalla nostra origine. Queste
// intestazioni sono l'unica cosa fra un file caricato e una pagina di phishing
// col nostro dominio nella barra.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CSP_FILE_UTENTE, intestazioniFile } from "../src/lib/server/file-headers";

test("ogni file dell'utente porta la sua CSP, non solo quella globale", () => {
  // Due CSP si applicano ENTRAMBE e vince la piu' restrittiva: e' cosi' che
  // questa riga protegge anche i file gia' nel bucket.
  for (const chiave of ["uploads/u1/a.png", "uploads/u1/b.svg", "vecchio/c.bin"]) {
    assert.equal(intestazioniFile(chiave)["content-security-policy"], CSP_FILE_UTENTE);
  }
});

test("la CSP dei file toglie tutto, sandbox compresa", () => {
  assert.match(CSP_FILE_UTENTE, /default-src 'none'/);
  // `sandbox` senza `allow-same-origin` mette il documento in un'origine
  // opaca: niente script, niente invio di moduli, niente nostri cookie.
  assert.match(CSP_FILE_UTENTE, /sandbox/);
  assert.ok(!/allow-same-origin/.test(CSP_FILE_UTENTE), "sandbox non deve concedere l'origine");
  assert.ok(!/unsafe-inline/.test(CSP_FILE_UTENTE), "nessun inline sui file degli utenti");
});

test("un SVG resta servibile: i progetti gia' fatti lo referenziano", () => {
  // Toglierlo dai tipi romperebbe i disegni esistenti. Non serve toglierlo:
  // con quella CSP e' un'immagine e basta.
  assert.equal(intestazioniFile("uploads/u1/logo.svg")["content-type"], "image/svg+xml");
});

test("nosniff su tutto: un'estensione sconosciuta non deve essere indovinata", () => {
  // Senza, un file chiamato `.bin` che contiene HTML puo' essere reso come
  // pagina — cioe' si torna esattamente al problema di partenza.
  assert.equal(intestazioniFile("x/y.bin")["x-content-type-options"], "nosniff");
});

test("cio' che non sappiamo mostrare si scarica, non si apre", () => {
  assert.equal(intestazioniFile("x/y.bin")["content-disposition"], "attachment");
  assert.equal(intestazioniFile("x/senza-estensione")["content-disposition"], "attachment");
});

test("le immagini NON si scaricano: devono comparire nei progetti", () => {
  // Un `Content-Disposition: attachment` su un PNG farebbe sparire le immagini
  // dai disegni: la difesa non deve costare la funzione.
  for (const chiave of ["a.png", "b.jpg", "c.jpeg", "d.webp", "e.gif", "f.svg"]) {
    assert.equal(intestazioniFile(chiave)["content-disposition"], undefined, chiave);
  }
});

test("l'estensione si legge senza farsi ingannare dalle maiuscole", () => {
  assert.equal(intestazioniFile("uploads/u1/FOTO.PNG")["content-type"], "image/png");
});

// ── LA VOCE 177 (18/8): il video caricato non si vedeva ─────────────────────
//
// Marco: «esce la forma ma il video non si vede». La causa stava qui, nel
// servire i file: TIPI_FILE non conosceva mp4 ne' webm, quindi il video
// usciva come application/octet-stream + attachment + nosniff — un allegato
// da scaricare, non un filmato da decodificare.
test("177: il video della tela si serve col suo tipo, non come allegato", () => {
  for (const chiave of ["uploads/u1/fiore.mp4", "uploads/u1/reg.webm"]) {
    const h = intestazioniFile(chiave);
    assert.match(h["content-type"] ?? "", /^video\/(mp4|webm)$/);
    assert.notEqual(h["content-disposition"], "attachment", `${chiave} non e' un allegato`);
  }
});

test("177: cio' che resta sconosciuto si scarica ancora", () => {
  // La difesa del 29/7 non cambia: un .bin continua a essere un allegato.
  assert.equal(intestazioniFile("x/y.bin")["content-disposition"], "attachment");
});

// ── E LA RICHIESTA DI INTERVALLO, PERCHE' IL VIDEO CERCA ────────────────────
import { serveFile } from "../src/lib/server/file-headers";

const FILE = new Uint8Array(1000).map((_, i) => i % 251);

test("177: senza Range si serve tutto, con 200", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", null);
  assert.equal(e.stato, 200);
  assert.equal(e.corpo.length, 1000);
  assert.equal(e.intestazioni["accept-ranges"], "bytes");
});

test("177: «bytes=500-» serve la coda, con 206 e Content-Range", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", "bytes=500-");
  assert.equal(e.stato, 206);
  assert.equal(e.corpo.length, 500);
  assert.equal(e.intestazioni["content-range"], "bytes 500-999/1000");
  assert.equal(e.corpo[0], FILE[500], "la fetta comincia dove deve");
});

test("177: «bytes=0-99» serve l'inizio, chiuso compreso", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", "bytes=0-99");
  assert.equal(e.stato, 206);
  assert.equal(e.corpo.length, 100);
  assert.equal(e.intestazioni["content-range"], "bytes 0-99/1000");
});

test("177: «bytes=-100» serve gli ULTIMI cento", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", "bytes=-100");
  assert.equal(e.stato, 206);
  assert.equal(e.corpo.length, 100);
  assert.equal(e.corpo[0], FILE[900]);
});

test("177: la fine oltre il file si ferma al file", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", "bytes=0-999999");
  assert.equal(e.stato, 206);
  assert.equal(e.corpo.length, 1000);
});

test("177: un intervallo fuori dal file dice 416 e dove finisce", () => {
  const e = serveFile(FILE, "uploads/u1/fiore.mp4", "bytes=2000-");
  assert.equal(e.stato, 416);
  assert.equal(e.corpo.length, 0);
  assert.equal(e.intestazioni["content-range"], "bytes */1000");
});

test("177: una richiesta scritta male si serve per intero, non si indovina", () => {
  for (const riconda of ["bytes=", "bytes=-", "bytes=5-1", "cose=1-2", "bytes=0-1,5-6"]) {
    const e = serveFile(FILE, "uploads/u1/fiore.mp4", riconda);
    assert.equal(e.stato, 200, `«${riconda}» non e' un intervallo onesto`);
    assert.equal(e.corpo.length, 1000);
  }
});
