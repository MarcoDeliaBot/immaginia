import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CRITIQUE_AXES,
  critiqueScore,
  critiqueWeight,
  summarizeCritiques,
  validateCritique,
  type Critique,
} from "../src/lib/critique";
import { computeReputation, levelFor, reputationNote } from "../src/lib/reputation";
import {
  cleanSkills,
  matchBrief,
  rankMatches,
  sharedSkills,
  type Brief,
  type CreatorProfile,
} from "../src/lib/opportunities";

const fullAxes = (value: number) =>
  Object.fromEntries(CRITIQUE_AXES.map((axis) => [axis, value])) as Critique["axes"];

const goodDraft = {
  axes: fullAxes(4),
  strength: "La gerarchia dei titoli funziona, si capisce subito qual è la promessa.",
  suggestion: "Alzerei il contrasto del testo in basso: sul telefono si perde nel fondo.",
};

describe("critica strutturata", () => {
  it("accetta una critica scritta come si deve", () => {
    const result = validateCritique(goodDraft);
    assert.equal(result.ok, true);
  });

  it("rifiuta i numeri senza parole: è la regola che regge tutto", () => {
    const result = validateCritique({ ...goodDraft, strength: "bello", suggestion: "boh" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.errors.length, 2);
  });

  it("pretende sempre almeno un pregio", () => {
    const result = validateCritique({ ...goodDraft, strength: "" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => /funziona/i.test(e)));
  });

  it("non si aggira copiando la stessa frase nei due campi", () => {
    const text = "Il contrasto del testo in basso andrebbe alzato parecchio, si legge male.";
    const result = validateCritique({ ...goodDraft, strength: text, suggestion: text });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.errors.some((e) => /stessa frase/i.test(e)));
  });

  it("rifiuta voti fuori scala o mancanti, uno per asse", () => {
    const result = validateCritique({ ...goodDraft, axes: { composizione: 9 } });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.errors.length, CRITIQUE_AXES.length);
  });

  it("rifiuta un voto con la virgola: la scala è a cinque gradini", () => {
    const result = validateCritique({ ...goodDraft, axes: { ...fullAxes(4), colore: 3.5 } });
    assert.equal(result.ok, false);
  });

  it("ogni errore è una frase leggibile, non un codice", () => {
    const result = validateCritique({ axes: {}, strength: "", suggestion: "" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      for (const error of result.errors) assert.ok(error.length > 20, error);
    }
  });
});

describe("sintesi delle critiche", () => {
  const make = (value: number): Critique => ({
    axes: fullAxes(value),
    strength: "x".repeat(30),
    suggestion: "y".repeat(30),
  });

  it("il punteggio è la media dei cinque assi", () => {
    assert.equal(critiqueScore(make(4)), 4);
  });

  it("senza critiche non inventa un giudizio", () => {
    const summary = summarizeCritiques([]);
    assert.equal(summary.count, 0);
    assert.equal(summary.reliable, false);
    assert.equal(summary.strongest, null);
  });

  it("con meno di tre risposte la media non è affidabile, e lo dice", () => {
    assert.equal(summarizeCritiques([make(5), make(1)]).reliable, false);
    assert.equal(summarizeCritiques([make(5), make(1), make(3)]).reliable, true);
  });

  it("quando tutti dicono la stessa cosa l'accordo è pieno", () => {
    assert.equal(summarizeCritiques([make(4), make(4), make(4)]).agreement, 1);
  });

  it("quando le opinioni divergono l'accordo crolla", () => {
    assert.ok(summarizeCritiques([make(1), make(5), make(1), make(5)]).agreement < 0.1);
  });

  it("trova l'asse più forte e quello più debole", () => {
    const critique: Critique = {
      axes: { composizione: 5, leggibilita: 2, colore: 4, coerenza: 4, originalita: 3 },
      strength: "x".repeat(30),
      suggestion: "y".repeat(30),
    };
    const summary = summarizeCritiques([critique]);
    assert.equal(summary.strongest, "composizione");
    assert.equal(summary.weakest, "leggibilita");
  });

  it("criticare sé stessi non porta reputazione", () => {
    assert.equal(critiqueWeight({ helpful: true, authorIsRecipient: true }), 0);
    assert.ok(
      critiqueWeight({ helpful: true, authorIsRecipient: false }) >
        critiqueWeight({ helpful: false, authorIsRecipient: false }),
    );
  });
});

describe("reputazione", () => {
  const base = {
    helpfulCritiques: 0,
    totalCritiques: 0,
    approvedProjects: 0,
    publishedDesigns: 0,
    remixesReceived: 0,
    questLevel: 0,
    upheldReports: 0,
    accountAgeDays: 90,
  };

  it("chi è appena arrivato non è «poco affidabile», è senza dati", () => {
    const reputation = computeReputation({ ...base, accountAgeDays: 1 });
    assert.equal(reputation.level, "nuovo");
    assert.equal(reputation.enoughData, false);
    assert.match(reputationNote(reputation), /pochi dati/i);
  });

  it("nessuna fonte da sola porta al massimo: i tetti servono a questo", () => {
    const reputation = computeReputation({ ...base, publishedDesigns: 500 });
    assert.ok(reputation.score <= 20, `punteggio ${reputation.score}`);
  });

  it("cento critiche a caso non battono dieci critiche utili", () => {
    const casuali = computeReputation({ ...base, totalCritiques: 100, helpfulCritiques: 0 });
    const utili = computeReputation({ ...base, totalCritiques: 10, helpfulCritiques: 10 });
    assert.ok(utili.score >= casuali.score);
  });

  it("una segnalazione confermata pesa davvero", () => {
    const pulito = computeReputation({
      ...base,
      helpfulCritiques: 10,
      totalCritiques: 10,
      approvedProjects: 5,
    });
    const segnalato = computeReputation({
      ...base,
      helpfulCritiques: 10,
      totalCritiques: 10,
      approvedProjects: 5,
      upheldReports: 2,
    });
    assert.ok(segnalato.score < pulito.score - 30, `${pulito.score} → ${segnalato.score}`);
  });

  it("il punteggio non esce mai dalla scala", () => {
    const massimo = computeReputation({
      ...base,
      helpfulCritiques: 99,
      totalCritiques: 99,
      approvedProjects: 99,
      publishedDesigns: 99,
      remixesReceived: 99,
      questLevel: 99,
    });
    assert.ok(massimo.score <= 100 && massimo.score >= 0);
    const minimo = computeReputation({ ...base, upheldReports: 50 });
    assert.equal(minimo.score, 0);
  });

  it("ogni voce del punteggio spiega da dove viene", () => {
    const reputation = computeReputation({ ...base, helpfulCritiques: 3, totalCritiques: 4 });
    assert.ok(reputation.breakdown.length >= 5);
    for (const entry of reputation.breakdown) {
      assert.ok(entry.label.length > 3, entry.label);
      assert.ok(entry.why.length > 15, entry.why);
    }
  });

  it("un punteggio alto costruito in due giorni non è reputazione", () => {
    assert.equal(levelFor(90, 0.1), "nuovo");
    assert.equal(levelFor(90, 1), "riferimento");
  });
});

describe("disponibilità e abbinamenti", () => {
  const brief: Brief = { id: "b1", title: "Locandina", skills: ["locandine", "tipografia"], deadlineDays: 7 };
  const profile = (over: Partial<CreatorProfile> = {}): CreatorProfile => ({
    userId: "u1",
    handle: "marco",
    skills: ["locandine", "tipografia"],
    availability: "disponibile",
    reputationScore: 60,
    reputationLevel: "riconosciuto",
    lastActiveDays: 1,
    ...over,
  });

  it("chi ha detto di non essere disponibile non viene proposto, e si dice perché", () => {
    const match = matchBrief(brief, profile({ availability: "non_disponibile" }));
    assert.equal(match.score, 0);
    assert.match(match.excludedReason ?? "", /disponibil/i);
  });

  it("chi è sparito da mesi non viene proposto", () => {
    const match = matchBrief(brief, profile({ lastActiveDays: 200 }));
    assert.match(match.excludedReason ?? "", /due mesi/i);
  });

  it("senza competenze in comune non c'è abbinamento", () => {
    const match = matchBrief(brief, profile({ skills: ["packaging"] }));
    assert.match(match.excludedReason ?? "", /competenza/i);
  });

  it("ogni abbinamento porta con sé le sue ragioni", () => {
    const match = matchBrief(brief, profile());
    assert.ok(match.reasons.length >= 2);
    for (const reason of match.reasons) assert.ok(reason.length > 15, reason);
  });

  it("coprire tutte le competenze vale più di coprirne una", () => {
    const tutte = matchBrief(brief, profile()).score;
    const una = matchBrief(brief, profile({ skills: ["locandine"] })).score;
    assert.ok(tutte > una);
  });

  it("a parità di punteggio passa avanti chi ha meno storia", () => {
    const matches = rankMatches(brief, [
      profile({ userId: "veterano", reputationScore: 60 }),
      profile({ userId: "nuovo", reputationScore: 60, reputationLevel: "nuovo" }),
    ]);
    assert.equal(matches.length, 2);
    assert.equal(matches[0].score, matches[1].score);
  });

  it("gli esclusi non compaiono nell'elenco", () => {
    const matches = rankMatches(brief, [
      profile({ userId: "ok" }),
      profile({ userId: "assente", availability: "non_disponibile" }),
    ]);
    assert.deepEqual(matches.map((m) => m.profile.userId), ["ok"]);
  });

  it("le competenze si confrontano senza badare a maiuscole e spazi", () => {
    assert.deepEqual(
      sharedSkills(brief, profile({ skills: [" Locandine ", "video"] })),
      [" Locandine "],
    );
  });

  it("le competenze scelte vengono ripulite: solo quelle note, senza doppioni", () => {
    assert.deepEqual(cleanSkills(["loghi", "LOGHI", "inesistente", "video"]), ["loghi", "video"]);
    assert.deepEqual(cleanSkills("loghi"), []);
    assert.equal(cleanSkills(["loghi", "video", "social", "packaging", "tipografia", "locandine", "illustrazione"]).length, 6);
  });
});
