"use client";

import { FormEvent, useEffect, useState } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
import { enSupport } from "@/lib/i18n/en-support";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enSocial } from "@/lib/i18n/en-social";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

// Vedi `support-client.tsx`: le stringhe dell'assistenza stanno fuori dal
// pacchetto iniziale, e ogni superficie che le mostra le registra all'import.
// Registrarle in un posto solo lascerebbe questo modulo con le chiavi grezze
// quando lo si apre senza essere passati dalla pagina Assistenza.
registraDizionarioExtra(enSupport);

export const ReportDialog = ({
  open,
  onClose,
  targetType,
  targetId,
  invia,
}: {
  open: boolean;
  onClose: () => void;
  // VOCE 298 (lettera 220): i messaggi ricevuti si segnalano con lo stesso
  // dialogo, a una rotta loro passata da `invia`.
  targetType: "profile" | "design" | "message";
  targetId: string;
  /**
   * Come spedire la segnalazione, quando non e' quella standard.
   *
   * ⚠️ Voce 36 (13/8): una richiesta di contatto si segnala a una rotta sua —
   * che verifica che a segnalarla sia chi l'ha RICEVUTA, e la rifiuta nello
   * stesso giro. I motivi, il campo dei dettagli, la finestra e le sue
   * traduzioni sono gli stessi: copiarli in un secondo componente avrebbe
   * prodotto due elenchi di motivi che il giorno dopo divergono.
   * Torna `false` se non e' andata: il messaggio d'errore lo mostra qui.
   */
  invia?: (reason: string, details: string) => Promise<boolean>;
}) => {
  const { t } = useI18n();
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      if (invia) {
        if (!(await invia(reason, details))) throw new Error();
      } else {
        const response = await fetch("/api/social/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetType, targetId, reason, details }),
        });
        if (!response.ok) throw new Error();
      }
      toast.success(t("social.safety.reported"));
      setDetails("");
      onClose();
    } catch {
      toast.error(t("social.safety.error"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-[var(--sovrapposizione)] p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-card p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-red-50 text-red-600"><Flag className="size-5" /></span>
          <div className="flex-1"><h2 id="report-title" className="text-lg font-bold">{t("social.safety.report")}</h2><p className="text-sm text-muted-foreground">{t("social.safety.reportDesc")}</p></div>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-muted"><X className="size-4" /></button>
        </div>
        <label className="block text-sm font-medium">{t("social.safety.reason")}
          <select value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-card px-3">
            <option value="spam">{t("social.safety.reason.spam")}</option>
            <option value="harassment">{t("social.safety.reason.harassment")}</option>
            <option value="inappropriate">{t("social.safety.reason.inappropriate")}</option>
            <option value="impersonation">{t("social.safety.reason.impersonation")}</option>
            <option value="copyright">{t("social.safety.reason.copyright")}</option>
            <option value="other">{t("social.safety.reason.other")}</option>
          </select>
        </label>
        <label className="block text-sm font-medium">{t("social.safety.details")}
          <textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} rows={4} className="mt-2 w-full resize-y rounded-xl border p-3" placeholder={t("social.safety.detailsPlaceholder")} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border px-4 font-medium">{t("support.cancel")}</button>
          <button disabled={sending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 font-semibold text-primary-foreground disabled:opacity-50">{sending && <Loader2 className="size-4 animate-spin" />}{t("social.safety.sendReport")}</button>
        </div>
      </form>
    </div>
  );
};
