"use client";

import Image from "next/image";
import { useState } from "react";
import { Bot, Loader2, LockKeyhole, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { openPdfDocument, pdfPageToDataUrl } from "@/lib/pdf-import";

import { parsePlannerAiProposal, preparePlannerAiProposal, type PlannerAiPreparedProposal } from "./planner-ai-proposal";
import type { PlannerCatalogPlan } from "./planner-catalog";
import { generatePlannerPreviewBatchPdf } from "./planner-client";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import { buildPlannerPageMap, type PlannerSpec } from "./planner-spec";

interface PlannerAiPanelProps {
  spec: PlannerSpec;
  plan: PlannerCatalogPlan;
  renderPolicy: PlannerRenderPolicy;
  locale: string;
  onApply: (spec: PlannerSpec) => void;
  onUpgrade: (plan: "ultra") => void;
}

type Candidate = PlannerAiPreparedProposal & { images: string[]; model: string };

export function PlannerAiPanel({ spec, plan, renderPolicy, locale, onApply, onUpgrade }: PlannerAiPanelProps) {
  const italian = locale.toLowerCase().startsWith("it");
  const [prompt, setPrompt] = useState("");
  const [pending, setPending] = useState(false);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (plan !== "ultra") {
    return (
      <section className="rounded-3xl border border-violet-300/60 bg-violet-50/60 p-5 dark:bg-violet-950/20">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-700 text-primary-foreground"><LockKeyhole className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">Ultra</p>
            <h3 className="text-lg font-black">{italian ? "AI Planner, con conferma" : "AI Planner, with confirmation"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {italian ? "L’AI propone struttura e stile. Non cambia nulla finché non approvi." : "AI proposes structure and style. Nothing changes until you approve."}
            </p>
            <Button type="button" variant="outline" className="mt-3" onClick={() => onUpgrade("ultra")}>
              {italian ? "Ultra in arrivo" : "Ultra coming soon"}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const requestProposal = async () => {
    if (prompt.trim().length < 8 || pending) return;
    setPending(true);
    setError(null);
    setCandidate(null);
    try {
      const response = await fetch("/api/planner-ai/proposal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          current: {
            title: spec.title,
            locale: spec.locale,
            profile: spec.profile,
            format: spec.format,
            family: spec.family,
            system: spec.system,
            countryCode: spec.countryCode,
            durationMonths: spec.durationMonths,
          },
        }),
      });
      const body = await response.json() as { data?: unknown; provenance?: { model?: string }; error?: string };
      if (!response.ok) throw new Error(body.error ?? "planner-ai-error");
      const parsed = parsePlannerAiProposal(JSON.stringify(body.data));
      if (!parsed.success) throw new Error("planner-ai-invalid-proposal");
      const prepared = preparePlannerAiProposal(spec, parsed.data, plan);
      const map = buildPlannerPageMap(prepared.spec);
      const pageIds = [map.pages[0]?.id, map.pages.find((page) => page.kind === "month")?.id]
        .filter((id): id is string => !!id);
      const preview = await generatePlannerPreviewBatchPdf(prepared.spec, pageIds, renderPolicy);
      const pdf = await openPdfDocument(preview.buffer);
      try {
        const images = await Promise.all(preview.pageIds.map((_, index) => pdfPageToDataUrl(pdf, index + 1, 520)));
        setCandidate({ ...prepared, images, model: body.provenance?.model ?? "AI" });
      } finally {
        await pdf.destroy();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "planner-ai-error");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="rounded-3xl border border-violet-300/60 bg-[linear-gradient(145deg,hsl(var(--background)),hsl(var(--primary)/.08))] p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-700 text-primary-foreground"><Bot className="size-5" /></span>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">AI Planner · Ultra</p>
          <h3 className="text-lg font-black">{italian ? "Descrivi ciò che vuoi" : "Describe what you want"}</h3>
          <p className="text-sm text-muted-foreground">{italian ? "Riceverai una proposta e due anteprime reali prima di applicarla." : "You’ll receive a proposal and two real previews before applying it."}</p>
        </div>
      </div>
      <textarea
        id="planner-ai-request"
        aria-label={italian ? "Descrivi il Planner da proporre" : "Describe the planner to propose"}
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        maxLength={2_000}
        disabled={pending}
        className="mt-4 min-h-28 w-full resize-y rounded-2xl border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
        placeholder={italian ? "Esempio: planner universitario di 6 mesi, domenica come primo giorno, stile elegante e tracker spese…" : "Example: six-month university planner, Sunday first, elegant style and expense tracker…"}
      />
      <Button type="button" className="mt-3" disabled={pending || prompt.trim().length < 8} onClick={() => void requestProposal()}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Sparkles className="mr-2 size-4" />}
        {italian ? "Prepara la proposta" : "Prepare proposal"}
      </Button>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{italian ? "La proposta non è disponibile. Riprova senza perdere il testo." : "The proposal is unavailable. Retry without losing your text."}</p> : null}
      {candidate ? (
        <div className="mt-5 rounded-2xl border bg-background/90 p-4" data-testid="planner-ai-candidate">
          <p className="font-bold">{candidate.proposal.explanation}</p>
          <p className="mt-1 text-xs text-muted-foreground">{candidate.changes.length} {italian ? "modifiche proposte" : "proposed changes"} · {candidate.model}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {candidate.images.map((src, index) => (
              <div key={src} className="overflow-hidden rounded-xl border bg-muted">
                <Image src={src} alt={index === 0 ? (italian ? "Anteprima copertina proposta" : "Proposed cover preview") : (italian ? "Anteprima pagina interna proposta" : "Proposed inside-page preview")} width={520} height={694} unoptimized className="h-auto w-full" />
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => onApply(candidate.spec)}>{italian ? "Applica questa proposta" : "Apply this proposal"}</Button>
            <Button type="button" variant="ghost" onClick={() => setCandidate(null)}>{italian ? "Scarta" : "Discard"}</Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
