import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calculateQuest,
  QUEST_DEFINITIONS,
  type QuestMetrics,
} from "../src/lib/quest";
import {
  landingLanguageAlternates,
  localizeLandingHtml,
  resolveLandingLocale,
} from "../src/lib/landing-locales";
import { engagementTrustWeight } from "../src/lib/server/social-integrity";

const emptyMetrics = (): QuestMetrics => ({
  projects: 0,
  exports: 0,
  published: 0,
  likesGiven: 0,
  likesReceived: 0,
  opens: 0,
  remixesGiven: 0,
  remixesReceived: 0,
  commentsGiven: 0,
  commentsReceived: 0,
  followers: 0,
  following: 0,
  activeDays: 0,
});

describe("Immaginia Quest V1", () => {
  it("espone fra 30 e 40 traguardi e sceglie il prossimo verificabile", () => {
    assert.ok(QUEST_DEFINITIONS.length >= 30 && QUEST_DEFINITIONS.length <= 40);
    const quest = calculateQuest({ ...emptyMetrics(), projects: 7 });
    assert.equal(quest.achievements.filter((item) => item.achieved).length, 2);
    assert.equal(quest.next?.id, "quest.projects.10");
  });

  it("calcola livello e percorsi solo da metriche server", () => {
    const metrics = Object.fromEntries(
      Object.keys(emptyMetrics()).map((key) => [key, 1_000]),
    ) as unknown as QuestMetrics;
    const quest = calculateQuest(metrics);
    assert.equal(quest.paths.length, 4);
    assert.equal(quest.achievements.every((item) => item.achieved), true);
    assert.equal(quest.level.name, "quest.level.icon");
  });
});

describe("localizzazione landing", () => {
  it("usa preferenza, Accept-Language e fallback inglese", () => {
    assert.equal(
      resolveLandingLocale({ preference: "it", acceptLanguage: "en-US" }),
      "it_it",
    );
    assert.equal(
      resolveLandingLocale({ acceptLanguage: "pt-BR,pt;q=0.9,en;q=0.8" }),
      "pt_pt",
    );
    assert.equal(resolveLandingLocale({ acceptLanguage: "ja-JP" }), "ja_jp");
    assert.equal(resolveLandingLocale({ acceptLanguage: "ar-EG" }), "ar_sa");
    assert.equal(resolveLandingLocale({ acceptLanguage: "ko-KR" }), "ko_kr");
    assert.equal(landingLanguageAlternates["x-default"], "/en_us");
  });

  it("traduce il nucleo commerciale e rimuove il vecchio listino", () => {
    const original = `
      <span>Editor grafico italiano • AI inclusa</span>
      <h1>Crea grafiche<br>professionali.<br><span class="em">Senza pagare</span><br>le funzioni essenziali.</h1>
      <p>Post per i social, volantini, copertine, rimozione sfondo e strumenti AI. Tutto in un editor online semplice e potentissimo.</p>
      <p>Nessuna carta richiesta • Parti subito</p>
      <section class="sec container" id="prezzi"><p>Listino precedente</p></section>
      <h2>La tua prossima grafica è a un click.</h2>
    `;
    const localized = localizeLandingHtml(original, "en_us", 20);
    assert.match(localized, /European creative studio/);
    assert.match(localized, /No card required/);
    assert.match(localized, /Everything available, with no subscription/);
    assert.doesNotMatch(localized, /Listino precedente|â€¢|Ã¨/);
  });
});

describe("anti-frode", () => {
  it("azzera self-interaction e ripetizioni, pesa gradualmente l'età", () => {
    assert.equal(
      engagementTrustWeight({
        selfInteraction: true,
        accountAgeHours: 1_000,
        repeated: false,
      }),
      0,
    );
    assert.equal(
      engagementTrustWeight({
        selfInteraction: false,
        accountAgeHours: 1_000,
        repeated: true,
      }),
      0,
    );
    assert.ok(
      engagementTrustWeight({
        selfInteraction: false,
        accountAgeHours: 48,
        repeated: false,
      }) <
        engagementTrustWeight({
          selfInteraction: false,
          accountAgeHours: 500,
          repeated: false,
        }),
    );
  });
});
