"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { CampaignPage } from "../utils/campaign-data";

export function WorkflowPreview({ pages, onReady }: { pages: CampaignPage[]; onReady: (ready: boolean) => void }) {
  const { t } = useI18n();
  const [images, setImages] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setImages([]); setFailed(false); onReady(false);
    void import("../utils/page-render").then(async ({ renderPageToPng }) => {
      const next: string[] = [];
      for (const page of pages) {
        if (cancelled) return;
        const image = await renderPageToPng(page.json, { multiplier: .5 });
        if (!image) throw new Error("preview-unavailable");
        next.push(image);
      }
      if (!cancelled) { setImages(next); onReady(true); }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [pages, onReady]);
  if (failed) return <p role="alert">{t("campaign.previewFailed")}</p>;
  if (images.length !== pages.length) return <p role="status">{t("campaign.working")}</p>;
  return <div className="grid gap-4 sm:grid-cols-2" data-testid="workflow-preview">{images.map((src, i) => <figure key={pages[i].id} className="min-w-0 rounded-xl border p-3">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={pages[i].name || `${i + 1}`} className="max-h-64 w-full object-contain" />
    <figcaption className="mt-2 break-words text-sm">{pages[i].name || `${i + 1}`}</figcaption>
  </figure>)}</div>;
}
