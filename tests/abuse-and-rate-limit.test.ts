import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  DEFAULT_ABUSE_THRESHOLDS,
  compareAbuseQueue,
  scoreAbuseSignals,
  type AbuseSignals,
} from "../src/lib/abuse-detection";
import { createMemoryRateLimitStore } from "../src/lib/rate-limit-store";
import { consumeSocialMutation } from "../src/lib/server/social-integrity";

const clean: AbuseSignals = {
  likesReceived: 40,
  likesFromTopLiker: 3,
  likesFromFreshAccounts: 2,
  selfLikes: 0,
  duplicateComments: 0,
  actionsPerMinute: 4,
  mutualFollowBursts: 0,
  accountAgeHours: 900,
};

const farm: AbuseSignals = {
  likesReceived: 60,
  likesFromTopLiker: 55,
  likesFromFreshAccounts: 50,
  selfLikes: 6,
  duplicateComments: 9,
  actionsPerMinute: 70,
  mutualFollowBursts: 22,
  accountAgeHours: 3,
};

describe("antifrode", () => {
  it("lascia in pace un account normale", () => {
    const verdict = scoreAbuseSignals(clean);
    assert.equal(verdict.level, "ok");
    assert.equal(verdict.score, 0);
    assert.deepEqual(verdict.reasons, []);
  });

  it("riconosce una fattoria di like e spiega perché", () => {
    const verdict = scoreAbuseSignals(farm);
    assert.equal(verdict.level, "suspect");
    assert.ok(verdict.score >= 2.5);
    assert.ok(verdict.rules.includes("repeat-liker"));
    assert.ok(verdict.rules.includes("fresh-accounts"));
    assert.ok(verdict.rules.includes("burst-rate"));
    assert.ok(verdict.rules.includes("new-account"));
    // ogni regola superata deve avere una spiegazione leggibile
    assert.equal(verdict.reasons.length, verdict.rules.length);
    assert.ok(verdict.reasons.every((reason) => reason.trim().length > 0));
  });

  it("pesa di più chi doppia la soglia rispetto a chi la sfiora", () => {
    const borderline = scoreAbuseSignals({
      ...clean,
      actionsPerMinute: DEFAULT_ABUSE_THRESHOLDS.actionsPerMinute,
    });
    const extreme = scoreAbuseSignals({
      ...clean,
      actionsPerMinute: DEFAULT_ABUSE_THRESHOLDS.actionsPerMinute * 3,
    });
    assert.ok(borderline.score > 0);
    assert.ok(extreme.score > borderline.score);
  });

  it("un falso positivo già revisionato alza l'asticella", () => {
    const signals: AbuseSignals = {
      ...clean,
      likesReceived: 100,
      likesFromTopLiker: 65, // appena sopra il 60%
    };
    const first = scoreAbuseSignals(signals);
    const afterReview = scoreAbuseSignals(signals, { reviewedFalsePositives: 2 });
    assert.equal(first.level, "watch");
    assert.equal(afterReview.level, "ok");
    assert.ok(afterReview.score < first.score);
  });

  it("non azzera mai un caso grave solo perché è stato assolto prima", () => {
    const afterReview = scoreAbuseSignals(farm, { reviewedFalsePositives: 10 });
    assert.equal(afterReview.level, "suspect");
  });

  it("regge numeri impossibili senza NaN né divisioni per zero", () => {
    const verdict = scoreAbuseSignals({
      likesReceived: 0,
      likesFromTopLiker: 5,
      likesFromFreshAccounts: Number.NaN,
      selfLikes: -3,
      duplicateComments: Number.POSITIVE_INFINITY,
      actionsPerMinute: Number.NaN,
      mutualFollowBursts: -1,
      accountAgeHours: Number.NaN,
    });
    assert.ok(Number.isFinite(verdict.score));
    assert.ok(verdict.score >= 0);
  });

  it("ordina la coda mettendo davanti i sospetti col punteggio più alto", () => {
    const entries = [
      { verdict: scoreAbuseSignals(clean), accountAgeHours: 900 },
      { verdict: scoreAbuseSignals(farm), accountAgeHours: 3 },
      {
        verdict: scoreAbuseSignals({ ...clean, duplicateComments: 5 }),
        accountAgeHours: 500,
      },
    ];
    const sorted = [...entries].sort(compareAbuseQueue);
    assert.equal(sorted[0].verdict.level, "suspect");
    assert.equal(sorted.at(-1)?.verdict.level, "ok");
  });
});

describe("rate-limit store", () => {
  it("consente fino al limite e poi blocca", () => {
    const store = createMemoryRateLimitStore(() => 1_000);
    const results = Array.from({ length: 4 }, () =>
      store.consume("k", 3, 60_000),
    );
    assert.deepEqual(
      results.map((r) => r.allowed),
      [true, true, true, false],
    );
    assert.equal(results[2].remaining, 0);
    assert.ok(results[3].retryAfter >= 1);
  });

  it("riapre la finestra quando è scaduta", () => {
    let now = 0;
    const store = createMemoryRateLimitStore(() => now);
    store.consume("k", 1, 1_000);
    assert.equal(store.consume("k", 1, 1_000).allowed, false);
    now = 2_000;
    assert.equal(store.consume("k", 1, 1_000).allowed, true);
  });

  it("tiene le chiavi separate e sa azzerarle", () => {
    const store = createMemoryRateLimitStore(() => 0);
    store.consume("a", 1, 1_000);
    assert.equal(store.consume("b", 1, 1_000).allowed, true);
    assert.equal(store.consume("a", 1, 1_000).allowed, false);
    store.reset("a");
    assert.equal(store.consume("a", 1, 1_000).allowed, true);
  });

  it("dichiara di NON essere distribuito, così il pannello non mente", () => {
    const store = createMemoryRateLimitStore();
    assert.equal(store.distributed, false);
    assert.equal(store.name, "memoria");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 272 (M1) — POST /publish/:projectId ha il freno come le altre rotte.
// La revisione sicurezza del 30/8 ha misurato che like, follow, remix,
// comment e report chiamano socialMutationLimit e publish NO: era l'unica
// mutazione sociale senza freno (preesistente, non una regressione). Vista
// ROSSA prima della cura: la politica «publish» non esisteva e la rotta non
// chiamava il freno.
// ─────────────────────────────────────────────────────────────────────────────

describe("rate limit publish (#272 · M1)", () => {
  it("la politica «publish» esiste e il freno scatta al tetto", async () => {
    const utente = `utente-272-${process.pid}`;
    let concesse = 0;
    for (let giro = 0; giro < 40; giro += 1) {
      const esito = await consumeSocialMutation("publish", utente);
      if (!esito.allowed) {
        assert.ok(esito.retryAfter > 0, "il rifiuto dice quando riprovare");
        break;
      }
      concesse += 1;
    }
    assert.ok(concesse >= 10, `il tetto non strozza l'uso normale (${concesse} concesse)`);
    assert.ok(concesse < 40, `il tetto esiste: un ciclo stretto si ferma (${concesse} concesse)`);
  });

  it("la rotta POST /publish chiama il freno, come le altre cinque mutazioni", () => {
    const sorgente = readFileSync(
      join(process.cwd(), "src", "app", "api", "[[...route]]", "social.ts"),
      "utf8",
    );
    const inizio = sorgente.indexOf('"/publish/:projectId"');
    const fine = sorgente.indexOf(".delete(", inizio);
    assert.ok(inizio > 0 && fine > inizio, "la rotta di pubblicazione esiste");
    const handler = sorgente.slice(inizio, fine);
    // ⚠️ CONTEGGIO, non presenza (incarico 90): un freno chiamato DUE volte
    // consuma due gettoni a pubblicazione — `includes` passava con una o due.
    // La rotta deve chiamare il freno ESATTAMENTE una volta.
    const occorrenze = handler.split('socialMutationLimit("publish"').length - 1;
    assert.strictEqual(
      occorrenze,
      1,
      `publish chiama il freno esattamente una volta (trovate: ${occorrenze})`,
    );
    assert.ok(handler.includes(", 429)"), "e risponde 429 quando scatta");
    // l'invariante che avrebbe fatto trovare M1 da sola: OGNI mutazione
    // sociale scrivente passa dal freno
    for (const azione of ["like", "follow", "remix", "comment", "report", "publish"]) {
      assert.ok(
        sorgente.includes(`socialMutationLimit("${azione}"`),
        `la mutazione «${azione}» passa dal freno`,
      );
    }
  });
});
