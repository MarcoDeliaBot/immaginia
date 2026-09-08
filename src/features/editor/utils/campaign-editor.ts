import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enCampaign);
import type { fabric } from "fabric";
import type { MutableRefObject } from "react";
import { JSON_KEYS } from "../serialization-keys";
import { campaignGroups, createCampaignPages, planCampaignUpdate, type CampaignPage, type CampaignPlan } from "./campaign-data";
import type { CsvTable } from "./csv-bulk";
import { ensureWorkspace } from "./pages";
import { normalizeWatermarkStack } from "./watermark";
import { prepareCampaignImages } from "./campaign-images";
const caricaJsonSenzaCongelare = (...args: Parameters<typeof import("./carica-async")["caricaJsonSenzaCongelare"]>) =>
  import("./carica-async").then((m) => m.caricaJsonSenzaCongelare(...args));

export interface CampaignContext {
  canvas: fabric.Canvas;
  pagesRef: MutableRefObject<CampaignPage[]>;
  activePageIdRef: MutableRefObject<string>;
  pageTransitionRef: MutableRefObject<boolean>;
  skipSave: MutableRefObject<boolean>;
  newPageId: () => string;
  maxPages: number;
  save: (skip?: boolean) => void;
  firePagesChanged: () => void;
  invalidateHistory: (ids: string[]) => void;
  activePageChanged: () => void;
}

export function createCampaignTools(ctx: CampaignContext) {
  const { canvas, pagesRef, activePageIdRef, pageTransitionRef, skipSave } = ctx;
  let previous: { before: CampaignPage[]; after: CampaignPage[] } | null = null;
  const snapshot = () => {
    if (pageTransitionRef.current || skipSave.current || (canvas.getActiveObject() as fabric.Object & { isEditing?: boolean })?.isEditing) {
      throw new Error("campaign.busy");
    }
    const current = JSON.stringify(canvas.toJSON(JSON_KEYS));
    return pagesRef.current.map((page) => ({ ...page, json: page.id === activePageIdRef.current ? current : page.json }));
  };
  const same = (a: CampaignPage[], b: CampaignPage[]) => JSON.stringify(a) === JSON.stringify(b);

  const commit = async (before: CampaignPage[], after: CampaignPage[]) => {
    if (!same(snapshot(), before)) throw new Error("campaign.stale");
    const id = activePageIdRef.current;
    const oldActive = before.find((p) => p.id === id)!;
    const newActive = after.find((p) => p.id === id) ?? after[0];
    if (!newActive) throw new Error("campaign.stale");
    const upperCanvas = canvas.upperCanvasEl;
    if (!upperCanvas) throw new Error("campaign.busy");
    const changed = after.filter((p) => before.find((old) => old.id === p.id)?.json !== p.json).map((p) => p.id);
    pageTransitionRef.current = true;
    skipSave.current = true;
    const pointerEvents = upperCanvas.style.pointerEvents;
    upperCanvas.style.pointerEvents = "none";
    canvas.discardActiveObject();
    try {
      if (newActive.id !== id || newActive.json !== oldActive.json) {
        await caricaJsonSenzaCongelare(canvas, newActive.json);
        ensureWorkspace(canvas);
        normalizeWatermarkStack(canvas);
      }
      pagesRef.current = after.map((p) => ({ ...p }));
      activePageIdRef.current = newActive.id;
      if (newActive.id !== id) ctx.activePageChanged();
      ctx.invalidateHistory([...changed, ...before.filter((p) => !after.some((next) => next.id === p.id)).map((p) => p.id)].filter((pageId) => pageId !== newActive.id));
    } catch (error) {
      await caricaJsonSenzaCongelare(canvas, oldActive.json);
      pagesRef.current = before.map((p) => ({ ...p }));
      activePageIdRef.current = id;
      throw error;
    } finally {
      skipSave.current = false;
      pageTransitionRef.current = false;
      upperCanvas.style.pointerEvents = pointerEvents;
      canvas.requestRenderAll();
    }
    ctx.save();
    ctx.firePagesChanged();
  };

  return {
    workflowSnapshot: snapshot,
    workflowAppend: async (before: CampaignPage[], added: CampaignPage[]) => {
      if (!added.length || before.length + added.length > ctx.maxPages) throw new Error("campaign.capacity");
      const ids = new Set(before.map((p) => p.id));
      for (const page of added) {
        if (ids.has(page.id)) throw new Error("campaign.stale");
        ids.add(page.id);
      }
      await commit(before, [...before, ...added]);
      previous = { before, after: snapshot() };
    },
    campaignSources: () => campaignGroups(snapshot()),
    campaignCreate: async (table: CsvTable, keyColumn: string) => {
      const before = snapshot();
      if (table.rows.length > ctx.maxPages - before.length) throw new Error("campaign.capacity");
      const base = before.find((p) => p.id === activePageIdRef.current)!.json;
      const pages = await prepareCampaignImages(createCampaignPages(base, table, keyColumn, ctx.newPageId(), ctx.newPageId));
      await commit(before, [...before, ...pages]);
      previous = { before, after: snapshot() };
      return pages.length;
    },
    campaignPlan: async (table: CsvTable, group: string) => {
      const plan = planCampaignUpdate(snapshot(), table, group);
      plan.after = await prepareCampaignImages(plan.after, plan.before);
      return plan;
    },
    campaignApply: async (plan: CampaignPlan) => {
      await commit(plan.before, plan.after);
      previous = { before: plan.before, after: snapshot() };
    },
    campaignUndo: async () => {
      if (!previous) throw new Error("campaign.noUndo");
      const saved = previous;
      const current = snapshot();
      if (!same(current, saved.after)) {
        const { sameCampaignContent } = await import("./campaign-compare");
        if (!await sameCampaignContent(saved.after, current)) throw new Error("campaign.stale");
      }
      await commit(current, saved.before);
      previous = null;
    },
  };
}

export type CampaignTools = ReturnType<typeof createCampaignTools>;
