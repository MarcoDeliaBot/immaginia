"use client";
import type { ReviewReceipt } from "@/lib/server/review-receipts";
import { useI18n } from "@/lib/i18n";
import { enWorkflows } from "@/lib/i18n/en-workflows";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enWorkflows);

export type ReviewState = {
  status: string; actorName?: string | null; revision: string; changedSinceDecision?: boolean;
  receipts?: (ReviewReceipt & { thumbnailUrl: string | null })[];
};
export function ReceiptHistory({ review, compare }: { review: ReviewState; compare?: (url: string) => void }) {
  const { t, lang } = useI18n();
  const download = () => {
    const blob = new Blob([JSON.stringify({ projectRevision: review.revision, decisions: review.receipts, identity: "self-declared", scope: "displayed-preview" }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "review-receipts.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="space-y-2 text-sm" data-testid="review-receipts">
    <p className="font-medium">{t("workflow.reviewRevision", { id: review.revision?.slice(0, 10) ?? "—" })}</p>
    <p className="text-muted-foreground">{t("workflow.reviewScope")}</p>
    {review.changedSinceDecision && <p role="status" className="rounded-lg border p-3">{t("workflow.reviewOld")}</p>}
    {!!review.receipts?.length && <details>
      <summary className="cursor-pointer py-2">{t("workflow.reviewHistory")} ({review.receipts.length})</summary>
      <ol className="space-y-3">{review.receipts.map((receipt) => <li key={receipt.id} className="rounded-lg border p-3">
        <p className="font-medium">{t(receipt.status === "approved" ? "review.statusApproved" : "review.statusChanges")}</p>
        <p>{receipt.actorName} · {new Date(receipt.createdAt).toLocaleString(lang)}</p>
        <p>{t("workflow.reviewRevision", { id: receipt.revision.slice(0, 10) })}</p>
        {receipt.thumbnailUrl && compare && <button type="button" className="mt-2 underline" onClick={() => compare(receipt.thumbnailUrl!)}>{t("workflow.reviewCompare")}</button>}
      </li>)}</ol>
      <button type="button" className="py-3 underline" onClick={download}>{t("workflow.reviewReceipt")}</button>
    </details>}
  </div>;
}
