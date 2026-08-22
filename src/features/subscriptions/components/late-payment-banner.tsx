"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «IL PAGAMENTO NON È RIUSCITO» — l'avviso dentro l'app (30/7).
//
// ── PERCHÉ ESISTE ──
// Marco ha scelto tre giorni di tolleranza e blocco morbido. Ma una tolleranza
// che nessuno sa di avere non è una gentilezza: è solo un blocco più lento.
// Parte una mail, e la mail si perde; questo è il secondo canale, ed è quello
// che la persona vede mentre sta già lavorando.
//
// ── COSA DICE, E COSA NON DICE ──
// Dice **cosa continua a funzionare** («i progetti restano aperti e
// scaricabili»), perché è la prima domanda di chiunque legga una cosa così, e
// dice **quanti giorni restano**. Non accusa: nove volte su dieci è una carta
// scaduta. Il pulsante porta dove si cambia la carta, non alla pagina dei
// prezzi — chiedere di ricomprare una cosa che si ha già è il modo migliore
// per far arrabbiare qualcuno che stava per pagare.
//
// ── SI CHIUDE, MA TORNA ──
// Si può nascondere per la sessione: chi ha capito non deve rileggerlo a ogni
// schermata. Non si ricorda oltre, di proposito — è un avviso con una scadenza,
// e se resta chiuso per tre giorni la tolleranza finisce senza che nessuno se
// ne sia accorto.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { GIORNI_TOLLERANZA } from "@/features/subscriptions/lib";

export const LatePaymentBanner = () => {
  const { t } = useI18n();
  const { inRitardo } = usePaywall();
  const [chiuso, setChiuso] = useState(false);

  if (!inRitardo || chiuso) return null;

  return (
    <div
      data-testid="late-payment-banner"
      role="status"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4"
    >
      <AlertTriangle className="size-5 shrink-0 text-amber-600" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold text-amber-900">
          {t("billing.late.title")}
        </p>
        <p className="mt-0.5 text-nota leading-6 text-amber-800">
          {t("billing.late.body", { n: String(GIORNI_TOLLERANZA) })}
        </p>
      </div>
      <Link
        href="/account"
        data-testid="late-payment-action"
        className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-nota font-semibold text-primary-foreground transition hover:bg-amber-700"
      >
        {t("billing.late.action")}
      </Link>
      <button
        type="button"
        onClick={() => setChiuso(true)}
        aria-label="Nascondi"
        className="shrink-0 rounded-lg p-1.5 text-amber-700 transition hover:bg-amber-100"
      >
        <X className="size-4" />
      </button>
    </div>
  );
};
