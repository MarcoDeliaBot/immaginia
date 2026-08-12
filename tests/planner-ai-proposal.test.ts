import assert from "node:assert/strict";
import test from "node:test";

import {
  parsePlannerAiProposal,
  plannerAiProposalCompatibility,
  plannerAiSystemPrompt,
  preparePlannerAiProposal,
} from "../src/features/planner/planner-ai-proposal";
import { createLegacyPlannerComposition } from "../src/features/planner/planner-composition";
import { defaultPlannerSpec } from "../src/features/planner/planner-spec";

test("accetta solo proposte strutturate e rifiuta campi/URL inventati", () => {
  const valid = parsePlannerAiProposal(JSON.stringify({
    schemaVersion: 1,
    title: "Il mio studio",
    family: "modern",
    catalogItemIds: ["tracker-finance"],
    explanation: "Organizza studio e budget.",
  }));
  assert.equal(valid.success, true);
  const hostile = parsePlannerAiProposal(JSON.stringify({
    schemaVersion: 1,
    explanation: "Fatto",
    imageUrl: "https://evil.example/x.svg",
  }));
  assert.equal(hostile.success, false);
});

test("prepara una bozza senza mutare il Planner e applica solo catalogo consentito", () => {
  const current = {
    ...defaultPlannerSpec("it-IT"),
    composition: createLegacyPlannerComposition({
      system: "focus",
      includeWeeks: true,
      includeDays: false,
      includeTrackers: true,
      notesPages: 12,
    }),
  };
  const proposal = {
    schemaVersion: 1 as const,
    title: "Planner intelligente",
    catalogItemIds: ["tracker-finance", "theme-editorial-noir-pro"],
    explanation: "Aggiunge finanze e uno stile editoriale.",
  };
  const free = preparePlannerAiProposal(current, proposal, "gratis");
  assert.equal(current.title, "Planner 2026");
  assert.equal(free.spec.title, "Planner intelligente");
  assert.deepEqual(free.rejectedCatalogItemIds, ["theme-editorial-noir-pro"]);
  assert.ok(free.spec.composition?.groups.flatMap((group) => group.items).some((item) => item.module === "finance"));

  const pro = preparePlannerAiProposal(current, proposal, "pro");
  assert.equal(pro.spec.customStyle?.id, "theme-editorial-noir-pro");
});

test("AI rifiuta famiglia e catalogo incompatibili con profilo e formato", () => {
  const kdp = {
    ...defaultPlannerSpec("it-IT"),
    profile: "kdp" as const,
    format: "kdp-6x9" as const,
  };
  const proposal = {
    schemaVersion: 1 as const,
    family: "dark-digital" as const,
    catalogItemIds: ["theme-neon-studio-ultra"],
    explanation: "Tema digitale.",
  };
  assert.deepEqual(plannerAiProposalCompatibility(kdp, proposal), {
    compatible: false,
    rejectedFamily: "dark-digital",
    rejectedCatalogItemIds: ["theme-neon-studio-ultra"],
  });
  const prepared = preparePlannerAiProposal(kdp, proposal, "ultra");
  assert.equal(prepared.spec.family, "studio");
  assert.equal(prepared.rejectedFamily, "dark-digital");
  assert.deepEqual(prepared.rejectedCatalogItemIds, ["theme-neon-studio-ultra"]);
  const prompt = plannerAiSystemPrompt(kdp);
  assert.doesNotMatch(prompt, /dark-digital/);
  assert.doesNotMatch(prompt, /theme-neon-studio-ultra/);
});
