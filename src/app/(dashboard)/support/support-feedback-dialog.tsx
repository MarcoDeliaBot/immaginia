"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { VotoAssistenza } from "@/features/support/ticket-ciclo";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const SupportFeedbackDialog = ({
  ticketId,
  open,
  onOpenChange,
  onSaved,
}: {
  ticketId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) => {
  const { t } = useI18n();
  const [voto, setVoto] = useState<VotoAssistenza | null>(null);
  const [commento, setCommento] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setVoto(null); setCommento(""); }
  }, [open]);

  const invia = async () => {
    if (!voto && !commento.trim()) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voto, commento: commento.trim() || null }),
      });
      if (!response.ok) throw new Error();
      toast.success(t("support.feedbackThanks"));
      onSaved();
      onOpenChange(false);
    } catch {
      toast.error(t("support.unavailable"));
    } finally {
      setSaving(false);
    }
  };

  const scelte: Array<[VotoAssistenza, string, string]> = [
    ["negativo", "😕", t("support.rating.negative")],
    ["neutro", "🙂", t("support.rating.neutral")],
    ["positivo", "🤩", t("support.rating.positive")],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="support-feedback-dialog" className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("support.feedbackTitle")}</DialogTitle>
          <DialogDescription>{t("support.feedbackDescription")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {scelte.map(([value, emoji, label]) => (
            <button
              key={value}
              type="button"
              data-testid={`support-rating-${value}`}
              aria-pressed={voto === value}
              onClick={() => setVoto(value)}
              className={cn("rounded-xl border p-3 text-center text-sm transition", voto === value && "border-primary bg-primary/5 text-marchio-testo")}
            >
              <span className="block text-2xl" aria-hidden>{emoji}</span>{label}
            </button>
          ))}
        </div>
        <label className="text-sm font-medium">
          {t("support.feedbackComment")}
          <textarea
            data-testid="support-feedback-comment"
            value={commento}
            onChange={(event) => setCommento(event.target.value)}
            maxLength={2000}
            rows={4}
            placeholder={t("support.feedbackPlaceholder")}
            className="mt-2 w-full resize-y rounded-xl border p-3 outline-none focus:border-primary"
          />
        </label>
        <DialogFooter className="gap-2">
          <button type="button" onClick={() => onOpenChange(false)} className="h-10 rounded-xl border px-4 font-medium">
            {t("support.notNow")}
          </button>
          <button
            type="button"
            data-testid="support-feedback-submit"
            disabled={saving || (!voto && !commento.trim())}
            onClick={() => void invia()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-40"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}{t("support.feedbackSend")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
