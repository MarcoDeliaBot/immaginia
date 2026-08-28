// ─────────────────────────────────────────────────────────────────────────────
// LO SCONTO DELL'INVITO ALL'ANNUALE — la regola pura (voce 95, 28/8).
//
// ⚠️ Metà prova sono CONTROLLI NEGATIVI: i modi in cui lo sconto NON parte.
// Una regola che dà sconto a tutti non è una regola, sono soldi regalati —
// quindi ogni condizione di Marco ha il suo caso che la prende per il verso
// giusto e per il verso sbagliato.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  GIORNI_VALIDITA_INVITO,
  scontoInvitoAnnuale,
  SCONTO_INVITO_PERCENTUALE,
  TETTO_INVITI_AL_MESE,
} from "@/features/premi/sconti";

const casiFelici = {
  periodicita: "annuale" as const,
  haUso: true,
  iscrittoDaGiorni: 3,
  scontiGiaUsatiQuestoMese: 0,
};

test("l'amico nuovo che prende l'annuale col codice riceve lo sconto", () => {
  assert.deepEqual(scontoInvitoAnnuale(casiFelici), { tipo: "sconto" });
});

test("il mensile NON prende mai lo sconto (ordine di Marco del 28/8)", () => {
  assert.deepEqual(
    scontoInvitoAnnuale({ ...casiFelici, periodicita: "mensile" }),
    { tipo: "niente" },
  );
});

test("senza codice collegato non c'è sconto, nemmeno sull'annuale", () => {
  assert.deepEqual(
    scontoInvitoAnnuale({ ...casiFelici, haUso: false }),
    { tipo: "niente" },
  );
});

test(`lo sconto vale ${GIORNI_VALIDITA_INVITO} giorni dall'iscrizione, non un giorno più`, () => {
  const entro = scontoInvitoAnnuale({
    ...casiFelici,
    iscrittoDaGiorni: GIORNI_VALIDITA_INVITO,
  });
  assert.deepEqual(entro, { tipo: "sconto" }, "l'ultimo giorno vale");
  const fuori = scontoInvitoAnnuale({
    ...casiFelici,
    iscrittoDaGiorni: GIORNI_VALIDITA_INVITO + 1,
  });
  assert.deepEqual(fuori, { tipo: "niente" }, "il giorno dopo non vale più");
});

test("una data di iscrizione che non si sa non regala lo sconto", () => {
  assert.deepEqual(
    scontoInvitoAnnuale({ ...casiFelici, iscrittoDaGiorni: Number.POSITIVE_INFINITY }),
    { tipo: "niente" },
  );
  assert.deepEqual(
    scontoInvitoAnnuale({ ...casiFelici, iscrittoDaGiorni: -1 }),
    { tipo: "niente" },
  );
});

test(`il codice sconta al massimo ${TETTO_INVITI_AL_MESE} amici al mese`, () => {
  const quinto = scontoInvitoAnnuale({
    ...casiFelici,
    scontiGiaUsatiQuestoMese: TETTO_INVITI_AL_MESE - 1,
  });
  assert.deepEqual(quinto, { tipo: "sconto" }, "il quinto passa");
  const sesto = scontoInvitoAnnuale({
    ...casiFelici,
    scontiGiaUsatiQuestoMese: TETTO_INVITI_AL_MESE,
  });
  assert.deepEqual(sesto, { tipo: "niente" }, "il sesto aspetta il mese dopo");
});

test("lo sconto è il 20%: due mesi gratis sull'annuale di dieci mensilità", () => {
  assert.equal(SCONTO_INVITO_PERCENTUALE, 20);
});
