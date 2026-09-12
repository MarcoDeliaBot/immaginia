"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Home, Loader2, MessageSquareHeart, RotateCcw } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

const redactMessage = (message: string) =>
  message
    .slice(0, 500)
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]")
    .replace(/[A-Za-z0-9_-]{32,}/g, "[token]");

const isStaleChunk = (error: unknown) => {
  const value = `${(error as Error)?.name ?? ""} ${(error as Error)?.message ?? ""}`;
  return /ChunkLoadError|Loading chunk|dynamically imported module|import\(\) failed|text\/html.*module/i.test(value);
};

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    console.error("[Immaginia] errore catturato:", error);
    // Una scheda rimasta aperta durante un deploy può puntare a chunk che non
    // esistono più. Manteniamo l'auto-guarigione preesistente, con guardia per
    // evitare loop di reload; per tutti gli altri errori resta la UI sotto.
    if (isStaleChunk(error)) {
      const last = Number(sessionStorage.getItem("imm-chunk-reload") || 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem("imm-chunk-reload", String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  const reference = useMemo(
    () => error.digest?.slice(0, 24) || "client",
    [error.digest],
  );

  const report = async () => {
    if (reporting || reported) return;
    setReporting(true);
    try {
      const firstPathSegment = window.location.pathname.split("/").filter(Boolean)[0];
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: [
            "[RECUPERO ERRORE APP]",
            `Riferimento: ${reference}`,
            `Area: /${firstPathSegment || "home"}`,
            `Errore: ${redactMessage(error.message || "errore client")}`,
          ].join("\n"),
          page: `/${firstPathSegment || ""}`,
        }),
      });
      if (!response.ok) throw new Error("report-failed");
      setReported(true);
    } catch {
      setReported(false);
    } finally {
      setReporting(false);
    }
  };

  return (
    <main
      data-testid="app-error-boundary"
      className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-orange-50 p-5"
    >
      <section className="w-full max-w-xl overflow-hidden rounded-3xl border bg-card shadow-2xl">
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-400 px-7 py-8 text-primary-foreground">
          <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-card/20">
            <AlertTriangle className="size-6" />
          </span>
          <h1 className="text-2xl font-bold">{t("toast.genericError")}</h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-foreground/85">
            {/* ⚠️ Fino al 7/8 qui c'era `auth.error.generic`, la stringa della
                schermata di accesso, presa in prestito da una pagina d'errore
                che con l'accesso non c'entra. Oltre a essere sbagliato di suo,
                teneva il prefisso `auth.` dentro il confine d'errore di TUTTE
                le rotte — editor compreso — e quindi impediva di far uscire le
                47 chiavi dell'accesso dal pacchetto iniziale (voce 32). */}
            {t("toast.errorRetry")}
          </p>
        </div>

        <div className="space-y-5 p-7">
          <p className="rounded-xl bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
            Immaginia · {reference}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button data-testid="app-error-retry" onClick={reset} className="h-11 gap-2">
              <RotateCcw className="size-4" />
              {t("common.continue")}
            </Button>
            <Button data-testid="app-error-home" asChild variant="outline" className="h-11 gap-2">
              <Link href="/dashboard">
                <Home className="size-4" />
                {t("dash.home")}
              </Link>
            </Button>
          </div>

          <div className="border-t pt-5">
            <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
              {t("feedback.desc")}
            </p>
            <Button
              data-testid="app-error-report"
              type="button"
              variant="ghost"
              disabled={reporting || reported}
              onClick={() => void report()}
              className="gap-2 text-marchio-testo hover:bg-primary/10 hover:text-marchio-testo"
            >
              {reporting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : reported ? (
                <CheckCircle2 className="size-4" />
              ) : (
                <MessageSquareHeart className="size-4" />
              )}
              {reported ? t("feedback.sent") : t("feedback.title")}
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
