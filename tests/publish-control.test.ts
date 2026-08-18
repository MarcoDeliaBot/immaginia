import assert from "node:assert/strict";
import test from "node:test";

import {
  capPublishRun,
  parsePublishAgent,
  parsePublishProgress,
  parsePublishSchedule,
  publishAgentIsFresh,
  publishReadyReason,
  stimaDurataCorsa,
  type PublishRunRow,
} from "../src/lib/server/publish-control";

const SHA = "a".repeat(40);
const NOW = new Date("2026-08-11T10:00:00.000Z");

test("l'orario di pubblicazione usa un valore sicuro se il dato è assente o rotto", () => {
  assert.deepEqual(parsePublishSchedule(), {
    enabled: false,
    time: "23:00",
    timezone: "Europe/Rome",
  });
  assert.deepEqual(parsePublishSchedule('{"enabled":true,"time":"25:90"}'), {
    enabled: true,
    time: "23:00",
    timezone: "Europe/Rome",
  });
});

test("PRONTO vale soltanto per lo stesso commit Linux pulito e recente", () => {
  const agent = parsePublishAgent(JSON.stringify({
    head: SHA,
    branch: "main",
    clean: true,
    ahead: 1,
    observedAt: "2026-08-11T09:55:00.000Z",
    vercelReady: true,
  }));
  assert.equal(publishAgentIsFresh(agent, NOW), true);
  assert.equal(publishReadyReason(SHA, agent, NOW), null);
  assert.match(publishReadyReason("b".repeat(40), agent, NOW) ?? "", /cambiato/);
});

test("PRONTO scade quando il Linux non aggiorna più lo stato", () => {
  const agent = parsePublishAgent(JSON.stringify({
    head: SHA,
    branch: "main",
    clean: true,
    ahead: 1,
    observedAt: "2026-08-11T09:40:00.000Z",
    vercelReady: false,
  }));
  assert.equal(publishAgentIsFresh(agent, NOW), false);
  assert.match(publishReadyReason(SHA, agent, NOW) ?? "", /15 minuti/);
});

test("PRONTO rifiuta checkout sporchi o senza commit da pubblicare", () => {
  const base = {
    head: SHA,
    branch: "main",
    clean: true,
    ahead: 1,
    observedAt: "2026-08-11T09:55:00.000Z",
    vercelReady: false,
  };
  assert.match(
    publishReadyReason(SHA, parsePublishAgent(JSON.stringify({ ...base, clean: false })), NOW) ?? "",
    /modifiche/,
  );
  assert.match(
    publishReadyReason(SHA, parsePublishAgent(JSON.stringify({ ...base, ahead: 0 })), NOW) ?? "",
    /Non ci sono commit/,
  );
});

// ── VOCE 182: AVANZAMENTO, SCHEDE DELLE CORSE E STIMA ────────────────────────

test("l'avanzamento si accetta solo con un passo noto e dati sani", () => {
  const buono = parsePublishProgress(
    JSON.stringify({
      kind: "publish",
      passo: "staging",
      passoInizioAt: "2026-08-18T17:05:00.000Z",
      startedAt: "2026-08-18T17:00:00.000Z",
      suite: { nome: "test:core", indice: 3, totale: 21 },
      aggiornatoIl: "2026-08-18T17:06:00.000Z",
    }),
  );
  assert.equal(buono?.passo, "staging");
  assert.equal(buono?.suite?.totale, 21);
  assert.equal(parsePublishProgress(JSON.stringify({ kind: "publish", passo: "inventato" })), null);
  assert.equal(parsePublishProgress(JSON.stringify({ kind: "publish", passo: "push" }))?.suite, undefined);
});

test("la scheda della corsa entra solo nei tetti decisi qui, non dal mittente", () => {
  const corsa = capPublishRun({
    runId: "20260818T193000+0200-c1fd0de7-daily",
    kind: "publish",
    ok: false,
    mode: "daily",
    avviatoDa: "pannello",
    commit: SHA,
    stato: 1,
    classifica: "prove-rosse",
    logLocale: "/stato/runs/x.log",
    logByte: 12345,
    proveFallite: Array.from({ length: 60 }, (_, i) => ({
      nome: `prova ${i}`,
      messaggio: "x".repeat(2_000),
    })),
    motivi: ["una ragione"],
  });
  assert.ok(corsa);
  assert.equal(corsa.proveFallite.length, 40, "al massimo 40 prove fallite");
  const messaggio = (corsa.proveFallite[0] as { messaggio?: string }).messaggio ?? "";
  assert.equal(messaggio.length, 500, "il messaggio si taglia a 500 caratteri");
  assert.equal(capPublishRun({ runId: "con spazi e @", kind: "publish", ok: true }), null);
  assert.equal(
    capPublishRun({ runId: "ok", kind: "publish", ok: true, classifica: "frottola" })?.classifica,
    "ignoto",
  );
});

test("la stima è la mediana delle corse riuscite, e senza storia non c'è", () => {
  const riga = (durataMs: number, ok = true, kind: "publish" | "preview" = "publish"): PublishRunRow => ({
    runId: String(durataMs),
    kind,
    mode: "daily",
    avviatoDa: "orario",
    commandId: null,
    commit: "",
    ok,
    stato: 0,
    classifica: "ok",
    inizio: null,
    fine: null,
    durataMs,
    logLocale: "",
    logByte: 0,
    report: {},
    logCaricato: false,
  });
  const corse = [riga(60_000), riga(1_800_000), riga(3_600_000), riga(2_700_000, false)];
  const stima = stimaDurataCorsa(corse, "publish");
  assert.deepEqual(stima, { ms: 1_800_000, corse: 3 }, "le corse fallite non entrano nella stima");
  assert.equal(stimaDurataCorsa([], "publish"), null);
  assert.equal(stimaDurataCorsa(null, "publish"), null);
});
