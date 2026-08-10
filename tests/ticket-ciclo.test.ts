import assert from "node:assert/strict";
import test from "node:test";

import { validaAzioneTicket, type StatoCicloTicket } from "../src/features/support/ticket-ciclo";

const stato = (patch: Partial<StatoCicloTicket> = {}): StatoCicloTicket => ({
  status: "aperto",
  archived: false,
  trashed: false,
  ...patch,
});

test("un ticket aperto non può essere archiviato o cestinato", () => {
  assert.deepEqual(validaAzioneTicket(stato(), "archivia"), { ok: false, errore: "va-chiuso-prima" });
  assert.deepEqual(validaAzioneTicket(stato({ status: "in_lavorazione" }), "cestina"), { ok: false, errore: "va-chiuso-prima" });
});

test("un ticket chiuso può entrare in archivio o cestino", () => {
  assert.deepEqual(validaAzioneTicket(stato({ status: "chiuso" }), "archivia"), { ok: true });
  assert.deepEqual(validaAzioneTicket(stato({ status: "chiuso" }), "cestina"), { ok: true });
});

test("riaprire è possibile solo da chiuso", () => {
  assert.deepEqual(validaAzioneTicket(stato({ status: "chiuso", archived: true }), "riapri"), { ok: true });
  assert.deepEqual(validaAzioneTicket(stato(), "riapri"), { ok: false, errore: "non-chiuso" });
});

test("il cestino esclude una nuova archiviazione e richiede un ripristino esplicito", () => {
  const cestinato = stato({ status: "chiuso", trashed: true });
  assert.deepEqual(validaAzioneTicket(cestinato, "archivia"), { ok: false, errore: "nel-cestino" });
  assert.deepEqual(validaAzioneTicket(cestinato, "ripristina-cestino"), { ok: true });
});
