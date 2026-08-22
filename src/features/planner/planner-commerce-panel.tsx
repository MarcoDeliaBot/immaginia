"use client";

import { useState } from "react";
import { Download, Loader2, LockKeyhole, PackageCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { PlannerCatalogPlan } from "./planner-catalog";
import { buildPlannerEtsyPackage } from "./planner-commerce-package";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import type { PlannerSpec } from "./planner-spec";

export function PlannerCommercePanel({
  spec,
  plan,
  renderPolicy,
  locale,
  onUpgrade,
}: {
  spec: PlannerSpec;
  plan: PlannerCatalogPlan;
  renderPolicy: PlannerRenderPolicy;
  locale: string;
  onUpgrade: (plan: "ultra") => void;
}) {
  const italian = locale.toLowerCase().startsWith("it");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (plan !== "ultra") {
    return (
      <section className="rounded-3xl border border-amber-300/70 bg-amber-50/70 p-5 dark:bg-amber-950/20">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-700 text-primary-foreground"><LockKeyhole className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">Seller kit · Ultra</p>
            <h3 className="text-lg font-black">{italian ? "Pacchetto Etsy controllato" : "Checked Etsy package"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{italian ? "PDF, immagini reali, testo bozza e manifest con hash. Nessuna pubblicazione automatica." : "PDF, real images, draft copy and a hashed manifest. No automatic publishing."}</p>
            <Button type="button" variant="outline" className="mt-3" onClick={() => onUpgrade("ultra")}>{italian ? "Ultra in arrivo" : "Ultra coming soon"}</Button>
          </div>
        </div>
      </section>
    );
  }

  const downloadDraft = async () => {
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      // Finché i Termini Planner non approvano la rivendita, il pacchetto è
      // intenzionalmente marcato DRAFT e non può dichiararsi pronto alla vendita.
      const result = await buildPlannerEtsyPackage(spec, renderPolicy);
      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 5_000);
      setMessage(italian ? "Bozza scaricata. Non è ancora una licenza di rivendita." : "Draft downloaded. This is not yet a resale license.");
    } catch {
      setMessage(italian ? "Il pacchetto non è stato creato. Il Planner è rimasto intatto." : "The package was not created. Your planner is unchanged.");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="rounded-3xl border border-amber-300/70 bg-amber-50/70 p-5 dark:bg-amber-950/20">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-700 text-primary-foreground"><PackageCheck className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">Seller kit · Ultra</p>
          <h3 className="text-lg font-black">{italian ? "Prepara una bozza Etsy" : "Prepare an Etsy draft"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{italian ? "Il ZIP contiene il PDF, immagini da pagine reali, descrizione modificabile e manifest. È bloccato come bozza finché la licenza commerciale non viene approvata." : "The ZIP contains the PDF, images from real pages, editable copy and a manifest. It stays a draft until commercial terms are approved."}</p>
          <Button type="button" className="mt-3" disabled={pending} onClick={() => void downloadDraft()}>
            {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />}
            {italian ? "Scarica bozza ZIP" : "Download draft ZIP"}
          </Button>
          {message ? <p role="status" className="mt-2 text-sm font-semibold">{message}</p> : null}
        </div>
      </div>
    </section>
  );
}
