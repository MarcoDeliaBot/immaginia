"use client";

// ─────────────────────────────────────────────────────────────────────────────
// FEEDBACK ONLINE (Marco 18-19/7): "possibilità di ricevere feedback e
// suggerimenti online". Dialog leggero: messaggio + email facoltativa →
// POST /api/feedback (DB + email a info@immaginia.com, best-effort).
// Aperto dalla sidebar della dashboard e dal menu File dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, MessageSquareHeart, X } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const FeedbackDialog = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  // Il dialog era montato nella sidebar della dashboard, che è
  // `position: fixed` → crea uno STACKING CONTEXT proprio. Essendo la
  // sidebar prima nel DOM del contenuto principale, tutto ciò che le sta
  // dentro (dialog incluso) veniva dipinto SOTTO l'hero e le card: lo
  // z-[95] valeva solo dentro la sidebar, non globalmente. Il PORTAL su
  // document.body tira il dialog fuori da quel contesto → copre tutto.
  if (!open || typeof document === "undefined") return null;

  const send = async () => {
    if (message.trim().length < 3 || sending) return;
    setSending(true);
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: message.trim(),
          email: email.trim() || undefined,
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
      if (!r.ok) throw new Error("send failed");
      toast.success(t("feedback.sent"));
      setMessage("");
      setEmail("");
      onClose();
    } catch {
      toast.error(t("feedback.error"));
    } finally {
      setSending(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[var(--sovrapposizione)] p-4">
      <div
        data-testid="feedback-dialog"
        className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-2xl bg-card p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="flex items-center gap-2 text-[18px] font-semibold text-foreground">
            <MessageSquareHeart className="size-5 text-marchio-testo" />
            {t("feedback.title")}
          </h3>
          <button
            type="button"
            aria-label="close"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 text-min leading-snug text-muted-foreground">
          {t("feedback.desc")}
        </p>
        <textarea
          data-testid="feedback-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("feedback.placeholder")}
          rows={5}
          maxLength={4000}
          className="mt-3 w-full resize-y rounded-xl border p-3 text-[14px] outline-none focus:border-primary/50"
        />
        <Input
          data-testid="feedback-email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("feedback.email")}
          type="email"
          className="mt-2 text-[14px]"
        />
        <div className="mt-4 flex justify-end">
          <Button
            type="button"
            data-testid="feedback-send"
            disabled={message.trim().length < 3 || sending}
            onClick={send}
          >
            {sending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {t("feedback.send")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
