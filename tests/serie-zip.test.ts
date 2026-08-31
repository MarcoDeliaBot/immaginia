import assert from "node:assert/strict";
import test from "node:test";

import { creaZipSerie, nomeParteValido } from "@/features/serie/serie-zip";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 266 — LO ZIP DEL BATCH. I file arrivano dal render del browser, qui si
// chiudono il plico: nomi puliti, tetto 100, niente lanci.
// ═══════════════════════════════════════════════════════════════════════════

const parte = (nome: string) => ({ nome, bytes: new Uint8Array([0x89, 0x50]) });

test("uno zip con due file validi si costruisce", async () => {
  const esito = await creaZipSerie([parte("serie-001.png"), parte("serie-002.pdf")]);
  assert.equal(esito.stato, "ok");
  if (esito.stato === "ok") {
    assert.equal(esito.file, 2);
    // la firma dello ZIP: «PK»
    assert.equal(esito.bytes[0], 0x50);
    assert.equal(esito.bytes[1], 0x4b);
  }
});

test("batch vuoto: errore, non uno zip senza dentro", async () => {
  const esito = await creaZipSerie([]);
  assert.equal(esito.stato, "errore");
  if (esito.stato === "errore") assert.equal(esito.motivo, "vuoto");
});

test("oltre 100 file: tetto", async () => {
  const troppi = Array.from({ length: 101 }, (_, i) => parte(`serie-${String(i + 1).padStart(3, "0")}.png`));
  const esito = await creaZipSerie(troppi);
  assert.equal(esito.stato, "errore");
  if (esito.stato === "errore") assert.equal(esito.motivo, "tetto");
});

test("nomi pericolosi rifiutati (path traversal, estensioni strane)", async () => {
  for (const nome of ["../evil.png", "a/b.png", "c.html", "d", "x.PDF.bat"]) {
    assert.equal(nomeParteValido(nome), false, `${nome} passerebbe`);
  }
  const esito = await creaZipSerie([{ nome: "../evil.png", bytes: new Uint8Array(1) }]);
  assert.equal(esito.stato, "errore");
  if (esito.stato === "errore") assert.equal(esito.motivo, "nome-non-valido");
});
