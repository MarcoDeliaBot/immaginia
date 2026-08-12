import { z } from "zod";

import { PLANNER_CATALOG, applyPlannerCatalogItem, applyPlannerCatalogTheme, canUsePlannerCatalogItem, plannerCatalogCompatibility, type PlannerCatalogPlan } from "./planner-catalog";
import {
  normalizePlannerSpec,
  type PlannerFamily,
  type PlannerFormat,
  type PlannerProfile,
  type PlannerSpec,
} from "./planner-spec";
import { PLANNER_FAMILIES } from "./planner-style";

export const PLANNER_AI_PROPOSAL_SCHEMA_VERSION = 1 as const;

const familyIds = Object.keys(PLANNER_FAMILIES) as [PlannerFamily, ...PlannerFamily[]];
const catalogIds = new Set(PLANNER_CATALOG.map((item) => item.id));

export const plannerAiProposalSchema = z.object({
  schemaVersion: z.literal(PLANNER_AI_PROPOSAL_SCHEMA_VERSION),
  title: z.string().trim().min(1).max(100).optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  durationMonths: z.number().int().min(1).max(24).optional(),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
  family: z.enum(familyIds).optional(),
  catalogItemIds: z.array(z.string().max(100).refine((value) => catalogIds.has(value), "unknown-catalog-item")).max(12).optional(),
  explanation: z.string().trim().min(1).max(600),
}).strict();

export type PlannerAiProposalV1 = z.infer<typeof plannerAiProposalSchema>;

export interface PlannerAiPreparedProposal {
  proposal: PlannerAiProposalV1;
  spec: PlannerSpec;
  changes: string[];
  rejectedCatalogItemIds: string[];
  rejectedFamily?: PlannerFamily;
}

export interface PlannerAiCompatibilityInput {
  profile: PlannerProfile;
  format: PlannerFormat;
}

export interface PlannerAiProposalCompatibility {
  compatible: boolean;
  rejectedFamily?: PlannerFamily;
  rejectedCatalogItemIds: string[];
}

const jsonFromText = (raw: string) => {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const source = (fenced ?? raw).trim();
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("planner-ai-json-missing");
  return JSON.parse(source.slice(start, end + 1)) as unknown;
};

export const parsePlannerAiProposal = (raw: string) => plannerAiProposalSchema.safeParse(jsonFromText(raw));

export function plannerAiProposalCompatibility(
  current: PlannerAiCompatibilityInput,
  proposal: PlannerAiProposalV1,
): PlannerAiProposalCompatibility {
  const rejectedFamily = proposal.family && !PLANNER_FAMILIES[proposal.family].profiles.includes(current.profile)
    ? proposal.family
    : undefined;
  const rejectedCatalogItemIds = (proposal.catalogItemIds ?? []).filter((id) => {
    const item = PLANNER_CATALOG.find((candidate) => candidate.id === id);
    return !item || !plannerCatalogCompatibility(current, item).compatible;
  });
  return {
    compatible: !rejectedFamily && rejectedCatalogItemIds.length === 0,
    ...(rejectedFamily ? { rejectedFamily } : {}),
    rejectedCatalogItemIds,
  };
}

export function preparePlannerAiProposal(
  current: PlannerSpec,
  proposal: PlannerAiProposalV1,
  plan: PlannerCatalogPlan,
): PlannerAiPreparedProposal {
  let spec = normalizePlannerSpec(current);
  const changes: string[] = [];
  const rejectedCatalogItemIds: string[] = [];
  let rejectedFamily: PlannerFamily | undefined;
  if (proposal.title && proposal.title !== spec.title) {
    spec = normalizePlannerSpec({ ...spec, title: proposal.title });
    changes.push("title");
  }
  if (proposal.countryCode && proposal.countryCode !== spec.countryCode) {
    spec = normalizePlannerSpec({ ...spec, countryCode: proposal.countryCode });
    changes.push("country");
  }
  if (proposal.durationMonths && proposal.durationMonths !== spec.durationMonths) {
    spec = normalizePlannerSpec({ ...spec, durationMonths: proposal.durationMonths });
    changes.push("duration");
  }
  if (proposal.weekStartsOn !== undefined && proposal.weekStartsOn !== spec.weekStartsOn) {
    spec = normalizePlannerSpec({ ...spec, weekStartsOn: proposal.weekStartsOn });
    changes.push("week-start");
  }
  if (proposal.family && proposal.family !== spec.family) {
    const family = PLANNER_FAMILIES[proposal.family];
    if (!family.profiles.includes(spec.profile)) {
      rejectedFamily = proposal.family;
    } else {
      spec = normalizePlannerSpec({
        ...spec,
        family: proposal.family,
        theme: family.defaultTheme,
        customStyle: undefined,
      });
      changes.push("family");
    }
  }
  for (const id of proposal.catalogItemIds ?? []) {
    const item = PLANNER_CATALOG.find((candidate) => candidate.id === id);
    if (!item || !canUsePlannerCatalogItem(plan, item) || !plannerCatalogCompatibility(spec, item).compatible) {
      rejectedCatalogItemIds.push(id);
      continue;
    }
    if (item.kind === "theme" || item.kind === "pattern") {
      spec = normalizePlannerSpec(applyPlannerCatalogTheme(spec, item));
    } else {
      const composition = spec.composition;
      if (!composition) continue;
      spec = normalizePlannerSpec({ ...spec, composition: applyPlannerCatalogItem(composition, item, { spec }) });
    }
    changes.push(`catalog:${id}`);
  }
  return {
    proposal,
    spec,
    changes,
    rejectedCatalogItemIds,
    ...(rejectedFamily ? { rejectedFamily } : {}),
  };
}

export const plannerAiSystemPrompt = (current?: PlannerAiCompatibilityInput) => {
  const allowedFamilies = current
    ? familyIds.filter((id) => PLANNER_FAMILIES[id].profiles.includes(current.profile))
    : familyIds;
  const allowedCatalogIds = current
    ? PLANNER_CATALOG
      .filter((item) => plannerCatalogCompatibility(current, item).compatible)
      .map((item) => item.id)
    : [...catalogIds];
  return [
  "You propose a planner configuration. Return only strict JSON.",
  `schemaVersion must be ${PLANNER_AI_PROPOSAL_SCHEMA_VERSION}.`,
  `Allowed families for this profile: ${allowedFamilies.join(", ")}.`,
  `Allowed catalogItemIds for this profile and format: ${allowedCatalogIds.join(", ")}.`,
  "Never return URLs, code, fonts, images, prices, legal claims or unknown fields.",
  "The user will review the proposal before it is applied.",
  ].join("\n");
};
