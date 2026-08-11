import assert from "node:assert/strict";
import test from "node:test";

import {
  parsePublishAgent,
  parsePublishSchedule,
  publishAgentIsFresh,
  publishReadyReason,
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
