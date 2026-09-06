"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { enWorkflows } from "@/lib/i18n/en-workflows";
import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import type { Editor } from "../types";
import { PhotoWorkflow } from "./photo-workflow";
import { AdsWorkflow } from "./ads-workflow";
import { StudyWorkflow } from "./study-workflow";
registraDizionarioExtra(enWorkflows);
registraDizionarioExtra(enCampaign);

export function WorkflowsDialog({ editor, onClose, removeBackground }: { editor: Editor; onClose: () => void; removeBackground: () => void }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"photos" | "ads" | "study">("photos");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const run = (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setError("");
    void work().catch((cause: unknown) => {
      const key = cause instanceof Error ? cause.message : "";
      setError(t((key in enWorkflows || key.startsWith("campaign.") ? key : "workflow.failed") as TranslationKey));
    }).finally(() => setBusy(false));
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent overlayClassName="z-[90]" className="z-[95] max-h-[90dvh] max-w-4xl overflow-y-auto" onInteractOutside={(e) => e.preventDefault()}>
    <DialogHeader><DialogTitle>{t("workflow.open")}</DialogTitle><DialogDescription>{t("workflow.intro")}</DialogDescription></DialogHeader>
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("workflow.open")}>{(["photos", "ads", "study"] as const).map((value) => <Button key={value} role="tab" aria-selected={tab === value} disabled={busy} variant={value === tab ? "default" : "outline"} onClick={() => { setTab(value); setError(""); }} data-testid={`workflow-${value}`}>{t(`workflow.${value}`)}</Button>)}</div>
    {error && <p role="alert" className="rounded-lg border p-3 text-sm">{error}</p>}
    {busy && <p role="status" className="text-sm">{t("campaign.working")}</p>}
    <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm disabled:opacity-70">
      {tab === "photos" && <PhotoWorkflow editor={editor} run={run} removeBackground={removeBackground} />}
      {tab === "ads" && <AdsWorkflow editor={editor} run={run} />}
      {tab === "study" && <StudyWorkflow editor={editor} run={run} />}
    </fieldset>
  </DialogContent></Dialog>;
}
