import assert from "node:assert/strict";
import test from "node:test";

import {
  riconosciFormato,
  validaUploadFont,
  TETTO_FONT_BYTES,
} from "@/lib/server/font-upload";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 138/140 — IL MAGIC NUMBER È LA VALIDAZIONE VERA. L'estensione si
// rinomina in un clic; i primi 4 byte di un font no. Le sonde:
//   TTF = 00 01 00 00 · OTF = "OTTO" · WOFF2 = "wOF2"
// ═══════════════════════════════════════════════════════════════════════════

const u = (...byte: number[]) => new Uint8Array(byte);
const conNome = (nome: string, bytes: Uint8Array) => ({ nome, bytes });

test("magic number: i tre formati si riconoscono", () => {
  assert.equal(riconosciFormato(u(0x00, 0x01, 0x00, 0x00, 0x00)), "ttf");
  const otto = u(0x4f, 0x54, 0x54, 0x4f, 0x00);
  assert.equal(riconosciFormato(otto), "otf");
  const wof2 = u(0x77, 0x4f, 0x46, 0x32, 0x00);
  assert.equal(riconosciFormato(wof2), "woff2");
});

test("un .txt rinominato .ttf viene rifiutato con messaggio onesto", () => {
  const finto = conNome("finto.ttf", u(...Buffer.from("questo è un testo, non un font", "utf-8")));
  const esito = validaUploadFont(finto.nome, finto.bytes);
  assert.equal(esito.ok, false);
  if (!esito.ok) {
    // la prima difesa è l'estensione (giusta), la seconda è il magic number
    assert.ok(["magic"].includes(esito.motivo), `motivo: ${esito.motivo}`);
  }
});

test("estensione sbagliata: rifiutata prima di guardare i byte", () => {
  const esito = validaUploadFont("font.exe", u(0x00, 0x01, 0x00, 0x00));
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.motivo, "estensione");
});

test("file vuoto: rifiutato", () => {
  const esito = validaUploadFont("vuoto.ttf", new Uint8Array(0));
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.motivo, "vuoto");
});

test("oltre il tetto di 5 MB: rifiutato per dimensione", () => {
  const grande = conNome("grande.ttf", new Uint8Array(TETTO_FONT_BYTES + 1));
  const esito = validaUploadFont(grande.nome, grande.bytes);
  assert.equal(esito.ok, false);
  if (!esito.ok) assert.equal(esito.motivo, "dimensione");
});

test("esattamente al tetto: passa", () => {
  const bytes = new Uint8Array(TETTO_FONT_BYTES);
  bytes.set([0x00, 0x01, 0x00, 0x00]);
  const esito = validaUploadFont("al-tetto.ttf", bytes);
  assert.equal(esito.ok, true);
  if (esito.ok) assert.equal(esito.formato, "ttf");
});

test("una sequenza casuale non è un font", () => {
  const r = mulberry(99);
  const bytes = new Uint8Array(64);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(r() * 256);
  assert.equal(riconosciFormato(bytes), null);
});

function mulberry(seme: number) {
  return () => {
    seme |= 0;
    seme = (seme + 0x6d2b79f5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
