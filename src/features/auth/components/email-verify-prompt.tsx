"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Loader2, MailWarning } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";

// Prompt "verifica email" nel pannello Account ([A14]): mostra lo stato e, se
// non verificata, un pulsante che invia il link di conferma. L'invio dipende
// da SMTP configurato: se manca, lo diciamo con chiarezza.
export const EmailVerifyPrompt = () => {
  const { t } = useI18n();
  const [sending, setSending] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["me-verify"],
    queryFn: async () => {
      const r = await fetch("/api/users/me");
      if (!r.ok) throw new Error("me");
      const j = await r.json();
      return j?.data as { emailVerified?: string | null } | undefined;
    },
    staleTime: 60_000,
  });

  if (isLoading || !data) return null;

  if (data.emailVerified) {
    return (
      <div
        data-testid="email-verified"
        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[14px] text-emerald-700"
      >
        <BadgeCheck className="size-4 shrink-0" />
        <span>{t("account.email.verified")}</span>
      </div>
    );
  }

  const send = async () => {
    setSending(true);
    try {
      const r = await fetch("/api/users/send-verification", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j?.data?.sent) toast.success(t("account.email.sent"));
      else if (j?.data?.reason === "already-verified") toast.success(t("account.email.verified"));
      else if (j?.data?.reason === "not-configured") toast.warning(t("account.email.notConfigured"));
      else toast.error(t("auth.error.generic"));
    } catch {
      toast.error(t("auth.error.generic"));
    }
    setSending(false);
  };

  return (
    <div
      data-testid="email-unverified"
      className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[14px] text-amber-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-center gap-2">
        <MailWarning className="size-4 shrink-0" />
        {t("account.email.unverified")}
      </span>
      <button
        type="button"
        data-testid="email-verify-send"
        onClick={() => void send()}
        disabled={sending}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 h-9 text-[14px] font-semibold text-primary-foreground disabled:opacity-50"
      >
        {sending && <Loader2 className="size-4 animate-spin" />}
        {t("account.email.verifyCta")}
      </button>
    </div>
  );
};
