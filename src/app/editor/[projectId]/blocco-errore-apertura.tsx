"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO ERRORE DELL'APERTURA (voce 287, incarico 75).
//
// Componente separato e caricato con next/dynamic: il motore i18n e il fallback
// en.ts non pagano il primo carico della rotta editor — entrano in gioco solo
// quando il progetto davvero non si apre (voce 287: l'errore parla la lingua
// dell'utente, non inglese).
// ─────────────────────────────────────────────────────────────────────────────
import { TriangleAlert } from "lucide-react";

import { useI18n } from "@/lib/i18n";

export default function BloccoErroreApertura() {
  const { t } = useI18n();
  return (
    <div className="h-full flex flex-col gap-y-5 items-center justify-center">
      <TriangleAlert className="size-6 text-muted-foreground" />
      <p className="text-muted-foreground text-sm">
        {t("editor.aperturaFallita")}
      </p>
      {/* Link nativo intenzionale: evita di ricaricare il componente Button nel primo bundle. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/dashboard"
        className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {t("editor.tornaAllaHome")}
      </a>
    </div>
  );
}
