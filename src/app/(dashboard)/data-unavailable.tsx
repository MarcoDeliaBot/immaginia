"use client";

// ─────────────────────────────────────────────────────────────────────────────
// QUANDO I DATI NON ARRIVANO — il riquadro che lo dice bene (27/7).
//
// Prima c'erano due riquadri quasi identici, scritti a mano in due file, con
// due frasi mute: «Impossibile caricare i progetti» e «Impossibile caricare i
// template». Il 27 luglio, con il database che rifiutava ogni query, la
// Dashboard ne mostrava tre insieme: sembravano tre guasti diversi, ed era uno
// solo.
//
// ── DUE FRASI, PERCHE' SONO DUE SITUAZIONI ──
// **Il servizio dati non risponde**: non c'e' niente da riprovare adesso e non
// c'e' niente da riparare da parte di chi guarda. La cosa che serve dire e' che
// **il suo lavoro e' al sicuro** — chi ha un mese di progetti dentro e legge
// «impossibile caricare» pensa di averli persi.
//
// **Questa richiesta non e' riuscita**: capita, e riprovare ha senso. Il
// pulsante c'e' solo qui, perche' un pulsante che non puo' funzionare e' un
// invito a premerlo dieci volte.
// ─────────────────────────────────────────────────────────────────────────────

import { CloudOff, RefreshCw, TriangleAlert } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { isServiceDown } from "@/lib/data-error";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

interface Props {
  /** L'errore vero, quello che React Query ha messo da parte. */
  error: unknown;
  /** Riprova. Assente = non si offre, che e' il caso del servizio giu'. */
  onRetry?: () => void;
}

export const DataUnavailable = ({ error, onRetry }: Props) => {
  const { t } = useI18n();
  const giu = isServiceDown(error);

  return (
    <div
      data-testid={giu ? "data-service-down" : "data-load-failed"}
      className="flex flex-col items-center justify-center gap-y-3 py-8 text-center"
    >
      {giu ? (
        <CloudOff className="size-7 text-muted-foreground" aria-hidden="true" />
      ) : (
        <TriangleAlert className="size-7 text-muted-foreground" aria-hidden="true" />
      )}
      <p className="max-w-md text-nota leading-6 text-foreground">
        {giu ? t("data.down.title") : t("data.failed.title")}
      </p>
      <p className="max-w-md text-min leading-6 text-muted-foreground">
        {giu ? t("data.down.body") : t("data.failed.body")}
      </p>
      {!giu && onRetry && (
        <button
          type="button"
          data-testid="data-retry"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-[14px] font-medium transition hover:bg-muted"
        >
          <RefreshCw className="size-4" aria-hidden="true" /> {t("data.retry")}
        </button>
      )}
    </div>
  );
};
