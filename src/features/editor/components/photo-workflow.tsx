"use client";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { Editor } from "../types";
import type { CampaignPage } from "../utils/campaign-data";
import { commercialPhoto } from "../utils/product-workflows";
import { WorkflowPreview } from "./workflow-preview";

export function PhotoWorkflow({ editor, run, removeBackground }: { editor: Editor; run: (work: () => Promise<void>) => void; removeBackground: () => void }) {
  const { t } = useI18n();
  const [style, setStyle] = useState<"white" | "warm" | "cool">("white");
  const [plan, setPlan] = useState<{ before: CampaignPage[]; added: CampaignPage[]; preview: CampaignPage[] } | null>(null);
  const [ready, setReady] = useState(false), [checked, setChecked] = useState(false);
  return <div className="space-y-4">
    <p>{t("workflow.photoHint")}</p>
    <Button variant="outline" onClick={removeBackground}>{t("removeBg.title")}</Button>
    <label className="block">{t("workflow.scene")}<select className="mt-1 block h-10 w-full rounded-lg border bg-background px-3" value={style} onChange={(e) => { setStyle(e.target.value as typeof style); setPlan(null); }}>
      {(["white", "warm", "cool"] as const).map((value) => <option key={value} value={value}>{t(`workflow.scene.${value}`)}</option>)}
    </select></label>
    <Button data-testid="photo-prepare" onClick={() => run(async () => {
      setPlan(null); setChecked(false); setReady(false);
      const selected = editor.canvas.getActiveObject() as import("fabric").fabric.Object & { objectId?: string };
      if (!selected || selected.type !== "image" || selected.group || !selected.objectId) throw new Error("workflow.selectPhoto");
      const before = await editor.workflowSnapshot();
      const source = before.find((p) => p.id === editor.getActivePageId())!;
      const added = [commercialPhoto(source, selected.objectId, style, selected.getBoundingRect(true, true), crypto.randomUUID())];
      setPlan({ before, added, preview: [{ ...source, name: t("campaign.before") }, { ...added[0], name: t("campaign.after") }] });
    })}>{t("workflow.prepare")}</Button>
    {plan && <>
      <WorkflowPreview pages={plan.preview} onReady={setReady} />
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-4" checked={checked} onChange={(e) => setChecked(e.target.checked)} />{t("workflow.photoCheck")}</label>
      <Button data-testid="photo-apply" disabled={!ready || !checked} onClick={() => run(async () => { await editor.workflowAppend(plan.before, plan.added); setPlan(null); })}>{t("workflow.createCopy")}</Button>
    </>}
  </div>;
}
