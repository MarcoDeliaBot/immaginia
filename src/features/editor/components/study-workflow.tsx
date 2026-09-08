"use client";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { Editor } from "../types";
import type { CampaignPage } from "../utils/campaign-data";
import { timedPresentation } from "../utils/product-workflows";
import { downloadWorkflowFile } from "../utils/workflow-files";
import { WorkflowPreview } from "./workflow-preview";
import { PresenterMode } from "./presenter-mode";

export function StudyWorkflow({ editor, run }: { editor: Editor; run: (work: () => Promise<void>) => void }) {
  const { t } = useI18n();
  const [pages, setPages] = useState<CampaignPage[]>([]), [essential, setEssential] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(5), [plan, setPlan] = useState<ReturnType<typeof timedPresentation> | null>(null);
  const [preview, setPreview] = useState<CampaignPage[]>([]), [ready, setReady] = useState(false);
  const [images, setImages] = useState<string[] | null>(null);
  const transcript = () => plan!.slides.map((s, i) => `${i + 1}. ${s.page.name || t("pages.page")} (${s.seconds}s)\n\n${s.text}`).join("\n\n---\n\n");
  return <div className="space-y-4">
    <p>{t("workflow.studyHint")}</p>
    <Button data-testid="study-read" onClick={() => run(async () => {
      const current = await editor.workflowSnapshot(); setPages(current); setPlan(null);
      setEssential([current[0].id, current[current.length - 1].id]);
    })}>{t("workflow.readSlides")}</Button>
    {!!pages.length && <>
      <fieldset className="space-y-2"><legend className="mb-2 font-medium">{t("workflow.essential")}</legend>{pages.map((page, i) => <label key={page.id} className="flex items-center gap-3"><input type="checkbox" checked={essential.includes(page.id)} onChange={(e) => { setPlan(null); setEssential(e.target.checked ? [...essential, page.id] : essential.filter((id) => id !== page.id)); }} />{i + 1}. {page.name || t("pages.page")}</label>)}</fieldset>
      <label className="block">{t("workflow.duration")}<select className="ml-3 rounded-lg border bg-background p-2" value={minutes} onChange={(e) => { setMinutes(Number(e.target.value)); setPlan(null); }}>{[3, 5, 10].map((n) => <option key={n} value={n}>{n} min</option>)}</select></label>
      <Button data-testid="study-prepare" onClick={() => run(async () => {
        const result = timedPresentation(pages, minutes, essential); setPlan(result); setPreview(result.slides.map((s) => s.page));
      })}>{t("workflow.prepare")}</Button>
    </>}
    {plan && <>
      <p role="status">{t("workflow.studyEstimate", { seconds: plan.seconds, omitted: plan.omitted.length, pace: plan.wordsPerMinute })}</p>
      {plan.overBudget && <p className="rounded-lg border p-3">{t("workflow.studyOver")}</p>}
      <WorkflowPreview pages={preview} onReady={setReady} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={!ready} data-testid="study-text" variant="outline" onClick={() => run(async () => { await downloadWorkflowFile(new Blob([transcript()], { type: "text/plain;charset=utf-8" }), "txt", `presentation-${minutes}min`); })}>{t("workflow.textVersion")}</Button>
        <Button disabled={!ready} variant="outline" data-testid="study-project" onClick={() => run(async () => {
          await downloadWorkflowFile(new Blob([JSON.stringify({ v: 2, activePageId: preview[0].id, pages: preview })], { type: "application/json" }), "json", `presentation-${minutes}min`);
        })}>{t("workflow.editableCopy")}</Button>
        <Button disabled={!ready} data-testid="study-present" onClick={() => run(async () => {
          const { renderPageToPng } = await import("../utils/page-render");
          const rendered: string[] = []; for (const page of preview) {
            const image = await renderPageToPng(page.json, { multiplier: 1 });
            if (!image) throw new Error("campaign.previewFailed");
            rendered.push(image);
          }
          setImages(rendered);
        })}>{t("workflow.rehearse")}</Button>
      </div>
      <details><summary className="cursor-pointer py-2">{t("workflow.textVersion")}</summary><pre className="whitespace-pre-wrap font-sans text-sm">{transcript()}</pre></details>
    </>}
    {images && <PresenterMode images={images} durationSeconds={minutes * 60} onClose={() => setImages(null)} />}
  </div>;
}
