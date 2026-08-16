// ─────────────────────────────────────────────────────────────────────────────
// LA RICEVUTA DI DEPLOY, PROVATA NELLE SUE MENZOGNE POSSIBILI (voce 137).
//
// Il build di staging non ha le variabili Vercel: l'e2e può provare soltanto
// che la riga NON COMPARE quando la ricevuta non esiste. I casi in cui la
// ricevuta esiste — e quelli in cui esisterebbe per sbaglio — si provano qui,
// chiamando la funzione con i valori iniettati. Ogni gruppo risponde alla
// domanda: «questa riga può finire per dire una cosa che non è vera?».
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  buildOnlineReceipt,
  dataVersione,
  istanteItaliano,
} from "@/lib/server/deploy-receipt";
import { publishPreparation } from "@/lib/server/publish-control";

const SHA = "1cd575c10cdef1e679283c0a96b9c27b8300725a";
const ALTRO_SHA = "28829a1c0cdef1e679283c0a96b9c27b8300725a";

const agente = (head: string, osservatoIl: string, ramo = "main") => ({
  head,
  branch: ramo,
  clean: true,
  ahead: 0,
  observedAt: osservatoIl,
  vercelReady: true,
});

test("la ricevuta esiste solo per un build di produzione Vercel", () => {
  const costruito = "2026-08-16T07:41:00.000Z";
  assert.ok(buildOnlineReceipt(SHA, "production", costruito));
  // preview di Vercel, sviluppo locale, stringa qualsiasi: niente ricevuta.
  assert.equal(buildOnlineReceipt(SHA, "preview", costruito), null);
  assert.equal(buildOnlineReceipt(SHA, "", costruito), null);
  assert.equal(buildOnlineReceipt(SHA, "development", costruito), null);
});

test("la ricevuta rifiuta un commit che non sia quaranta cifre esadecimali", () => {
  const costruito = "2026-08-16T07:41:00.000Z";
  assert.equal(buildOnlineReceipt("1cd575c1", "production", costruito), null);
  assert.equal(buildOnlineReceipt("", "production", costruito), null);
  assert.equal(
    buildOnlineReceipt("1CD575C10CDEF1E679283C0A96B9C27B8300725A", "production", costruito),
    null,
  );
  assert.equal(buildOnlineReceipt(SHA, "production", "non-una-data"), null);
});

test("la ricevuta riporta versione CalVer e ora italiana di Roma", () => {
  // 07:41 UTC = 09:41 a Roma, in agosto (ora legale).
  const ricevuta = buildOnlineReceipt(SHA, "production", "2026-08-16T07:41:00.000Z")!;
  assert.equal(ricevuta.versione, "v2026.08.16");
  assert.equal(ricevuta.commitBreve, "1cd575c1");
  assert.equal(ricevuta.commit, SHA);
  assert.equal(ricevuta.aggiornataTesto, "16/08/2026 alle 09:41");
  // A gennaio Roma è sull'ora solare: 23:05 UTC resta il giorno prima, 00:05.
  const capodanno = buildOnlineReceipt(SHA, "production", "2027-01-01T23:05:00.000Z")!;
  assert.equal(capodanno.versione, "v2027.01.02");
  assert.equal(capodanno.aggiornataTesto, "02/01/2027 alle 00:05");
});

test("le formattazioni pure accettano solo istanti validi", () => {
  assert.equal(dataVersione(new Date("2026-08-16T07:41:00.000Z")), "2026.08.16");
  assert.equal(istanteItaliano(new Date("2026-08-16T07:41:00.000Z")), "16/08/2026 alle 09:41");
});

test("«in preparazione» esiste solo quando ricevuta e Linux sono vivi", () => {
  const ora = new Date("2026-08-16T08:00:00.000Z");
  const vivo = agente(ALTRO_SHA, "2026-08-16T07:55:00.000Z");
  const online = buildOnlineReceipt(SHA, "production", "2026-08-16T07:41:00.000Z")!;

  // Nessuna ricevuta → non lo sappiamo, e non lo diciamo.
  assert.equal(publishPreparation(null, vivo, ora), null);
  // Linux muto da più di quindici minuti → non lo sappiamo.
  assert.equal(
    publishPreparation(online, agente(ALTRO_SHA, "2026-08-15T08:00:00.000Z"), ora),
    null,
  );
  // Linux su un ramo che non è main → non risponde della pubblicazione.
  assert.equal(
    publishPreparation(online, agente(ALTRO_SHA, "2026-08-16T07:55:00.000Z", "claude/137"), ora),
    null,
  );
  // Il main Linux ha commit che non sono la build distribuita → sì.
  assert.equal(publishPreparation(online, vivo, ora), true);
  // Il main Linux È la build distribuita → no, tutto pubblicato.
  assert.equal(publishPreparation(online, agente(SHA, "2026-08-16T07:55:00.000Z"), ora), false);
});
