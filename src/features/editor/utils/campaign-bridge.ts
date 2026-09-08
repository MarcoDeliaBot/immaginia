import type { CampaignContext, CampaignTools } from "./campaign-editor";

type Bridge = ReturnType<typeof buildBridge>;
const byCanvas = new WeakMap<CampaignContext["canvas"], { context: CampaignContext; bridge: Bridge }>();

/** The campaign engine is loaded only when the user opens that workflow. */
export function createCampaignBridge(context: CampaignContext) {
  const existing = byCanvas.get(context.canvas);
  if (existing) { Object.assign(existing.context, context); return existing.bridge; }
  const bridge = buildBridge(context);
  byCanvas.set(context.canvas, { context, bridge });
  return bridge;
}

function buildBridge(context: CampaignContext) {
  let loaded: Promise<CampaignTools> | undefined;
  const load = () => loaded ??= import("./campaign-editor").then((m) => m.createCampaignTools(context));
  return {
    workflowSnapshot: async () => (await load()).workflowSnapshot(),
    workflowAppend: async (...args: Parameters<CampaignTools["workflowAppend"]>) => (await load()).workflowAppend(...args),
    campaignSources: async () => (await load()).campaignSources(),
    campaignCreate: async (...args: Parameters<CampaignTools["campaignCreate"]>) => (await load()).campaignCreate(...args),
    campaignPlan: async (...args: Parameters<CampaignTools["campaignPlan"]>) => (await load()).campaignPlan(...args),
    campaignApply: async (...args: Parameters<CampaignTools["campaignApply"]>) => (await load()).campaignApply(...args),
    campaignUndo: async () => (await load()).campaignUndo(),
  };
}
