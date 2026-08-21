"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA — la pagina (28/7, blocco 1d).
//
// L'ultima voce del riferimento che non esisteva. I dati c'erano da mesi, ma li
// guardava soltanto il pannello Admin — cioè Marco, in forma aggregata su tutto
// il prodotto. Chi pubblica non ha mai visto i propri.
//
// ── TRE DECISIONI, E PERCHÉ ──
//
// **1. Si mostra anche ciò che non ha funzionato.** Il riquadro «nessuno li ha
// aperti» non è una nota a piè di pagina: è la ragione per cui un cruscotto
// serve. Un pannello che mostra solo le buone notizie è pubblicità del proprio
// lavoro, e dopo due visite non lo si apre più.
//
// **2. «Zero» e «non lo sappiamo» sono schermate diverse.** Se la telemetria
// non risponde non si disegna una pagina di zeri: si dice che i numeri non ci
// sono. Una pagina di zeri, davanti a chi ha pubblicato dieci lavori, si legge
// come «nessuno ti guarda» — che sarebbe falso, e la lettura più scoraggiante
// possibile.
//
// **3. Si dice subito che i progetti privati non hanno numeri.** Non è un
// limite da nascondere: è la definizione del dato. Chi non lo sa conclude che i
// suoi progetti non funzionano, quando semplicemente non sono pubblicati.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Eye, Heart, Repeat2, Sparkles, Download } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import {
  ANALISI_VUOTA,
  PERIODI,
  maiAperti,
  tassoApertura,
  type AnalisiCreatore,
  type Periodo,
} from "@/features/analytics/creator-analytics";
import { ThumbImg } from "../thumb-img";
import { enAnalytics } from "@/lib/i18n/en-analytics";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enAnalytics);


const useAnalisi = (periodo: Periodo) =>
  useQuery<AnalisiCreatore>({
    // Il periodo entra nella chiave: cambiando finestra si legge una volta e
    // poi si torna indietro dalla cache, senza rileggere il database.
    queryKey: ["analytics-mie", periodo],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const risposta = await fetch(`/api/analytics/mine?periodo=${periodo}`);
      if (!risposta.ok) return { ...ANALISI_VUOTA, periodo };
      const corpo = await risposta.json();
      return (corpo?.data as AnalisiCreatore) ?? { ...ANALISI_VUOTA, periodo };
    },
  });

export const AnalyticsClient = () => {
  const { t } = useI18n();
  const [periodo, setPeriodo] = useState<Periodo>(30);
  const { data, isLoading } = useAnalisi(periodo);

  const analisi = data ?? { ...ANALISI_VUOTA, periodo };
  const senzaAperture = maiAperti(analisi.perDesign);
  const tasso = tassoApertura(analisi.totali.impressioni, analisi.totali.aperture);

  return (
    <div data-testid="analytics" className="mx-auto max-w-[1100px] space-y-6 pb-10">
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600">
            <BarChart3 className="size-5" />
          </span>
          <h1 className="text-[26px] font-bold leading-tight text-foreground">
            {t("an.title")}
          </h1>
          <div
            data-testid="analytics-periodo"
            className="ml-auto flex rounded-full border bg-muted p-0.5"
          >
            {PERIODI.map((p) => (
              <button
                key={p}
                type="button"
                data-testid={`analytics-periodo-${p}`}
                onClick={() => setPeriodo(p)}
                className={`rounded-full px-3.5 py-1.5 text-min font-semibold transition ${
                  periodo === p
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(p === 7 ? "an.period7" : "an.period30")}
              </button>
            ))}
          </div>
        </div>
        <p className="max-w-2xl text-[15px] leading-7 text-muted-foreground">
          {t("an.subtitle")}
        </p>
      </header>

      {isLoading ? (
        <div data-testid="analytics-skeleton" className="animate-pulse space-y-4">
          <div className="h-28 rounded-2xl bg-muted" />
          <div className="h-64 rounded-2xl bg-muted" />
        </div>
      ) : !analisi.disponibile ? (
        /* NON una pagina di zeri: si dichiara che i numeri non ci sono. */
        <div
          data-testid="analytics-unavailable"
          className="rounded-2xl border border-amber-200 bg-amber-500/10/70 p-5"
        >
          <h2 className="text-[17px] font-bold text-foreground">
            {t("an.unavailableTitle")}
          </h2>
          <p className="mt-1 max-w-2xl text-[14px] leading-6 text-foreground">
            {t("an.unavailableBody")}
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["an.impressions", analisi.totali.impressioni, Eye, "text-sky-600 bg-sky-500/10"],
                ["an.opens", analisi.totali.aperture, Sparkles, "text-marchio-testo bg-primary/10"],
                ["an.remixes", analisi.totali.riusi, Repeat2, "text-emerald-600 bg-emerald-500/10"],
                ["an.hearts", analisi.totali.cuori, Heart, "text-rose-600 bg-rose-500/10"],
              ] as const
            ).map(([chiave, valore, Icona, tono]) => (
              <div
                key={chiave}
                data-testid={`analytics-${chiave.replace("an.", "")}`}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <span
                  className={`flex size-9 items-center justify-center rounded-xl ${tono}`}
                >
                  <Icona className="size-[18px]" />
                </span>
                <p className="mt-3 text-[28px] font-bold leading-none tabular-nums text-foreground">
                  {valore}
                </p>
                <p className="mt-1.5 text-min text-muted-foreground">{t(chiave)}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="text-min font-semibold text-muted-foreground">
                {t("an.openRate")}
              </p>
              <p
                data-testid="analytics-tasso"
                className="mt-1 text-[28px] font-bold leading-none tabular-nums text-foreground"
              >
                {/* `null` non è zero: senza impressioni la frase dice che
                    nessuno l'ha visto passare, che è un problema diverso da
                    «lo vedono e non lo aprono». */}
                {tasso === null ? (
                  <span className="text-[15px] font-medium text-muted-foreground">
                    {t("an.openRateNone")}
                  </span>
                ) : (
                  `${tasso}%`
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Download className="size-[18px]" />
              </span>
              <p
                data-testid="analytics-esportazioni"
                className="mt-3 text-[28px] font-bold leading-none tabular-nums text-foreground"
              >
                {analisi.totali.esportazioni}
              </p>
              <p className="mt-1.5 text-min text-muted-foreground">{t("an.exports")}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">{t("an.exportsHint")}</p>
            </div>
          </section>

          {/* Quello che NON ha funzionato. Sta sopra l'elenco, non in fondo: è
              la ragione per cui un cruscotto serve. */}
          {senzaAperture.length > 0 && (
            <section
              data-testid="analytics-mai-aperti"
              className="rounded-2xl border border-amber-200 bg-amber-500/10/60 p-5"
            >
              <h2 className="text-[16px] font-bold text-foreground">
                {t("an.neverOpened", { n: String(senzaAperture.length) })}
              </h2>
              <p className="mt-1 text-min leading-6 text-foreground">
                {t("an.neverOpenedWhy")}
              </p>
            </section>
          )}

          {analisi.perDesign.length === 0 ? (
            <section
              data-testid="analytics-empty"
              className="rounded-2xl border border-border bg-card p-6"
            >
              <h2 className="text-[17px] font-bold text-foreground">
                {t("an.emptyTitle")}
              </h2>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-6 text-muted-foreground">
                {t("an.emptyBody")}
              </p>
            </section>
          ) : (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-[18px] font-bold text-foreground">{t("an.table")}</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">{t("an.privateNote")}</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse">
                  <thead>
                    <tr className="border-b border-border text-left text-[13px] font-semibold text-muted-foreground">
                      <th className="pb-2 pr-3">{t("an.table")}</th>
                      <th className="pb-2 px-3 text-right">{t("an.impressions")}</th>
                      <th className="pb-2 px-3 text-right">{t("an.opens")}</th>
                      <th className="pb-2 px-3 text-right">{t("an.remixes")}</th>
                      <th className="pb-2 pl-3 text-right">{t("an.hearts")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analisi.perDesign.map((riga) => (
                      <tr
                        key={riga.id}
                        data-testid="analytics-riga"
                        data-design={riga.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-[#f5f6fa]">
                              {riga.thumbnailUrl ? (
                                <ThumbImg
                                  src={riga.thumbnailUrl}
                                  alt=""
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <Sparkles className="size-4 text-muted-foreground" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-nota font-semibold text-foreground">
                                {riga.titolo}
                              </span>
                              {riga.pubblicatoIl && (
                                <span className="block text-min text-muted-foreground">
                                  {t("an.published")} · {riga.pubblicatoIl}
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 text-right text-[14px] tabular-nums text-foreground">
                          {riga.impressioni}
                        </td>
                        <td className="px-3 text-right text-[14px] font-semibold tabular-nums text-foreground">
                          {riga.aperture}
                        </td>
                        <td className="px-3 text-right text-[14px] tabular-nums text-foreground">
                          {riga.riusi}
                        </td>
                        <td className="pl-3 text-right text-[14px] tabular-nums text-foreground">
                          {riga.cuori}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
