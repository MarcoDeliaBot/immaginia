"use client";

import { ShieldAlert } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enAuth);

/**
 * I due casi in cui il flusso si ferma QUI invece di rimandare al client.
 *
 * ⚠️ Non è una pagina d'errore qualunque: è la conseguenza visibile della
 * regola di RFC 6749 §4.1.2.1. Se il `client_id` è sconosciuto o la
 * `redirect_uri` non è fra quelle registrate, rimandare l'utente a quell'URL
 * sarebbe proprio l'attacco — quindi non si rimanda, si mostra.
 *
 * E si dice «non è stato condiviso niente», perché è la sola cosa che la
 * persona davanti allo schermo ha davvero bisogno di sapere.
 */
export const RifiutoConsenso = ({ motivo }: { motivo: "client" | "redirect" }) => {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10">
      <div
        data-testid="consenso-fermato"
        data-motivo={motivo}
        className="rounded-2xl border border-red-200 bg-card p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-destructive-foreground">
            <ShieldAlert className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            {t("oauth.stopTitle")}
          </h1>
        </div>
        <p className="mt-5 text-[17px] leading-relaxed text-foreground">
          {motivo === "client" ? t("oauth.stopClient") : t("oauth.stopRedirect")}
        </p>
      </div>
    </main>
  );
};
