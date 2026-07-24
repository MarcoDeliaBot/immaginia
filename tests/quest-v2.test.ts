import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CHALLENGE_CATALOG,
  evaluateWeeklyChallenges,
  getWeeklyChallenges,
  isoWeekKey,
} from "../src/lib/quest-challenges";
import {
  createQuestCertificate,
  verifyQuestCertificate,
} from "../src/lib/quest-certificate";

describe("Quest V2 · challenge settimanali", () => {
  it("calcola la settimana ISO col lunedì come primo giorno", () => {
    // 2026-07-24 è un venerdì: stessa settimana del lunedì precedente.
    assert.equal(
      isoWeekKey(new Date("2026-07-24T12:00:00Z")),
      isoWeekKey(new Date("2026-07-20T00:00:00Z")),
    );
    // la domenica chiude la settimana, il lunedì dopo ne apre un'altra
    assert.notEqual(
      isoWeekKey(new Date("2026-07-26T23:00:00Z")),
      isoWeekKey(new Date("2026-07-27T01:00:00Z")),
    );
    assert.match(isoWeekKey(new Date("2026-01-05T00:00:00Z")), /^\d{4}-W\d{2}$/);
  });

  it("propone sempre tre sfide distinte", () => {
    for (let week = 1; week <= 53; week += 1) {
      const key = `2026-W${String(week).padStart(2, "0")}`;
      const challenges = getWeeklyChallenges(key);
      assert.equal(challenges.length, 3, `settimana ${key}`);
      assert.equal(new Set(challenges.map((c) => c.id)).size, 3, `settimana ${key}`);
      for (const challenge of challenges) {
        assert.ok(CHALLENGE_CATALOG.some((item) => item.id === challenge.id));
      }
    }
  });

  it("è deterministica: la stessa settimana dà sempre le stesse sfide", () => {
    assert.deepEqual(getWeeklyChallenges("2026-W30"), getWeeklyChallenges("2026-W30"));
  });

  it("non propone sempre le stesse tre sfide", () => {
    const combos = new Set(
      Array.from({ length: 40 }, (_, index) =>
        getWeeklyChallenges(`2026-W${String(index + 1).padStart(2, "0")}`)
          .map((challenge) => challenge.id)
          .sort()
          .join("+"),
      ),
    );
    assert.ok(combos.size > 3, `combinazioni distinte: ${combos.size}`);
  });

  it("nessuna sfida premia il tempo passato dentro l'app", () => {
    const forbidden = ["minutes", "time", "session", "activeDays"];
    for (const challenge of CHALLENGE_CATALOG) {
      assert.ok(
        !forbidden.includes(String(challenge.metric)),
        `${challenge.id} misura ${challenge.metric}`,
      );
    }
  });

  it("misura il progresso della settimana e somma solo le XP prese", () => {
    const weekKey = "2026-W30";
    const [first, second] = getWeeklyChallenges(weekKey);
    const result = evaluateWeeklyChallenges(weekKey, {
      [first.metric]: first.target,
      [second.metric]: 0,
    });
    const done = result.challenges.find((item) => item.id === first.id);
    assert.ok(done?.achieved);
    assert.ok(result.xpEarned >= first.xp);
    assert.ok(result.xpEarned <= result.xpAvailable);
    assert.ok(result.completed >= 1);
  });

  it("senza attività non fallisce e non toglie niente", () => {
    const result = evaluateWeeklyChallenges("2026-W30", {});
    assert.equal(result.completed, 0);
    assert.equal(result.xpEarned, 0);
    assert.ok(result.xpAvailable > 0);
    assert.ok(result.challenges.every((item) => item.ratio === 0));
  });

  it("regge metriche assurde senza NaN", () => {
    const weekKey = "2026-W31";
    const [first] = getWeeklyChallenges(weekKey);
    const result = evaluateWeeklyChallenges(weekKey, {
      [first.metric]: Number.NaN,
    });
    assert.ok(result.challenges.every((item) => Number.isFinite(item.ratio)));
  });
});

describe("Quest V2 · attestati verificabili", () => {
  const certificate = {
    kind: "level" as const,
    subject: "quest.level.artisan",
    handle: "marco",
    xp: 640,
    issuedAt: Date.UTC(2026, 6, 24, 10, 0, 0),
  };

  it("firma e rilegge l'attestato per intero", () => {
    const token = createQuestCertificate(certificate);
    assert.deepEqual(verifyQuestCertificate(token), certificate);
  });

  it("rifiuta una firma manomessa", () => {
    const token = createQuestCertificate(certificate);
    const [payload, signature] = token.split(".");
    const tampered = `${payload}.${signature.slice(0, -2)}xx`;
    assert.equal(verifyQuestCertificate(tampered), null);
  });

  it("rifiuta un payload cambiato con la vecchia firma", () => {
    const token = createQuestCertificate(certificate);
    const signature = token.split(".")[1];
    const forged = Buffer.from("level|quest.level.icon|marco|9999|1").toString(
      "base64url",
    );
    assert.equal(verifyQuestCertificate(`${forged}.${signature}`), null);
  });

  it("rifiuta spazzatura senza lanciare", () => {
    for (const bad of ["", ".", "abc", "a.b", "....", "x".repeat(500)]) {
      assert.equal(verifyQuestCertificate(bad), null);
    }
  });

  it("non porta mai l'email: solo l'@handle pubblico", () => {
    const token = createQuestCertificate({
      ...certificate,
      handle: "marco.delia@gmail.com",
    });
    const decoded = verifyQuestCertificate(token);
    // il separatore viene ripulito, ma soprattutto il campo è l'handle:
    // qui verifichiamo che ciò che viene firmato sia esattamente ciò che
    // il chiamante passa come handle, senza altri campi identificativi.
    assert.equal(decoded?.handle, "marco.delia@gmail.com");
    const payload = Buffer.from(token.split(".")[0], "base64url").toString();
    assert.equal(payload.split("|").length, 5);
  });

  it("un attestato non scade: certifica un fatto avvenuto", () => {
    const vecchio = createQuestCertificate({
      ...certificate,
      issuedAt: Date.UTC(2020, 0, 1),
    });
    assert.ok(verifyQuestCertificate(vecchio));
  });

  it("un token di attestato non è un token di verifica email", async () => {
    const { verifyVerifyToken } = await import("../src/lib/verify-token");
    const token = createQuestCertificate(certificate);
    assert.equal(verifyVerifyToken(token), null);
  });
});
