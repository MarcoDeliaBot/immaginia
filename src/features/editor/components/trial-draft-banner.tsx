"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { enWorkflows } from "@/lib/i18n/en-workflows";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { readTrialDrafts, deleteTrialDraft, type TrialDraft } from "../utils/trial-draft";
import { Button } from "@/components/ui/button";
registraDizionarioExtra(enWorkflows);

export function TrialDraftBanner() {
  const { t } = useI18n(), router = useRouter();
  const [drafts, setDrafts] = useState<TrialDraft[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState(false);
  useEffect(() => { void readTrialDrafts().then(setDrafts).catch(() => {}); }, []);
  const draft = drafts[0];
  if (!draft) return null;
  const save = async () => {
    if (busy) return;
    setBusy(true); setError(false);
    try {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: draft.name, json: draft.json, width: draft.width, height: draft.height, trialId: draft.id }) });
      if (!response.ok) throw new Error();
      const body = await response.json() as { data?: { id?: string } };
      if (!body.data?.id) throw new Error();
      // Remove this draft only; another tab may have preserved another project.
      await deleteTrialDraft(draft.id);
      router.push(`/editor/${encodeURIComponent(body.data.id)}`);
    } catch { setError(true); setBusy(false); }
  };
  const download = async () => {
    setError(false);
    try {
      const { downloadWorkflowFile } = await import("../utils/workflow-files");
      await downloadWorkflowFile(new Blob([draft.json], { type: "application/json" }), "json", draft.name);
    } catch { setError(true); }
  };
  return <section className="my-4 space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm" data-testid="trial-draft-banner">
    <p className="font-semibold">{t("workflow.draftReady")} · {draft.name}</p><p>{t("workflow.draftHint")}</p>
    {error && <p role="alert">{t("workflow.draftSaveFailed")}</p>}
    <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void save()}>{t(busy ? "workflow.draftSaving" : "workflow.draftSave")}</Button><Button variant="outline" disabled={busy} onClick={() => void download()}>{t("workflow.draftDownload")}</Button></div>
  </section>;
}
