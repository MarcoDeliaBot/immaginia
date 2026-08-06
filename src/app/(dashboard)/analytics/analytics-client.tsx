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
          <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
            <BarChart3 className="size-5" />
          </span>
          <h1 className="text-[26px] font-bold leading-tight text-slate-900">
            {t("an.title")}
          </h1>
          <div
            data-testid="analytics-periodo"
            className="ml-auto flex rounded-full border bg-slate-50 p-0.5"
          >
            {PERIODI.map((p) => (
              <button
                key={p}
                type="button"
                data-testid={`analytics-periodo-${p}`}
                onClick={() => setPeriodo(p)}
                className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition ${
                  periodo === p
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t(p === 7 ? "an.period7" : "an.period30")}
              </button>
            ))}
          </div>
        </div>
        <p className="max-w-2xl text-[15px] leading-7 text-slate-600">
          {t("an.subtitle")}
        </p>
      </header>

      {isLoading ? (
        <div data-testid="analytics-skeleton" className="animate-pulse space-y-4">
          <div className="h-28 rounded-2xl bg-slate-100" />
          <div className="h-64 rounded-2xl bg-slate-100" />
        </div>
      ) : !analisi.disponibile ? (
        /* NON una pagina di zeri: si dichiara che i numeri non ci sono. */
        <div
          data-testid="analytics-unavailable"
          className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5"
        >
          <h2 className="text-[17px] font-bold text-slate-900">
            {t("an.unavailableTitle")}
          </h2>
          <p className="mt-1 max-w-2xl text-[14px] leading-6 text-slate-700">
            {t("an.unavailableBody")}
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["an.impressions", analisi.totali.impressioni, Eye, "text-sky-600 bg-sky-50"],
                ["an.opens", analisi.totali.aperture, Sparkles, "text-violet-600 bg-violet-50"],
                ["an.remixes", analisi.totali.riusi, Repeat2, "text-emerald-600 bg-emerald-50"],
                ["an.hearts", analisi.totali.cuori, Heart, "text-rose-600 bg-rose-50"],
              ] as const
            ).map(([chiave, valore, Icona, tono]) => (
              <div
                key={chiave}
                data-testid={`analytics-${chiave.replace("an.", "")}`}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <span
                  className={`flex size-9 items-center justify-center rounded-xl ${tono}`}
                >
                  <Icona className="size-[18px]" />
                </span>
                <p className="mt-3 text-[28px] font-bold leading-none tabular-nums text-slate-900">
                  {valore}
                </p>
                <p className="mt-1.5 text-[13.5px] text-slate-600">{t(chiave)}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-[13.5px] font-semibold text-slate-600">
                {t("an.openRate")}
              </p>
              <p
                data-testid="analytics-tasso"
                className="mt-1 text-[28px] font-bold leading-none tabular-nums text-slate-900"
              >
                {/* `null` non è zero: senza impressioni la frase dice che
                    nessuno l'ha visto passare, che è un problema diverso da
                    «lo vedono e non lo aprono». */}
                {tasso === null ? (
                  <span className="text-[15px] font-medium text-slate-500">
                    {t("an.openRateNone")}
                  </span>
                ) : (
                  `${tasso}%`
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <Download className="size-[18px]" />
              </span>
              <p
                data-testid="analytics-esportazioni"
                className="mt-3 text-[28px] font-bold leading-none tabular-nums text-slate-900"
              >
                {analisi.totali.esportazioni}
              </p>
              <p className="mt-1.5 text-[13.5px] text-slate-600">{t("an.exports")}</p>
              <p className="mt-1 text-[13px] text-slate-500">{t("an.exportsHint")}</p>
            </div>
          </section>

          {/* Quello che NON ha funzionato. Sta sopra l'elenco, non in fondo: è
              la ragione per cui un cruscotto serve. */}
          {senzaAperture.length > 0 && (
            <section
              data-testid="analytics-mai-aperti"
              className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5"
            >
              <h2 className="text-[16px] font-bold text-slate-900">
                {t("an.neverOpened", { n: String(senzaAperture.length) })}
              </h2>
              <p className="mt-1 text-[13.5px] leading-6 text-slate-700">
                {t("an.neverOpenedWhy")}
              </p>
            </section>
          )}

          {analisi.perDesign.length === 0 ? (
            <section
              data-testid="analytics-empty"
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <h2 className="text-[17px] font-bold text-slate-900">
                {t("an.emptyTitle")}
              </h2>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-6 text-slate-600">
                {t("an.emptyBody")}
              </p>
            </section>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-[18px] font-bold text-slate-900">{t("an.table")}</h2>
              <p className="mt-1 text-[13px] text-slate-500">{t("an.privateNote")}</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[13px] font-semibold text-slate-500">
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
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-[#f5f6fa]">
                              {riga.thumbnailUrl ? (
                                <ThumbImg
                                  src={riga.thumbnailUrl}
                                  alt=""
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <Sparkles className="size-4 text-slate-300" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[14.5px] font-semibold text-slate-900">
                                {riga.titolo}
                              </span>
                              {riga.pubblicatoIl && (
                                <span className="block text-[12.5px] text-slate-500">
                                  {t("an.published")} · {riga.pubblicatoIl}
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 text-right text-[14px] tabular-nums text-slate-700">
                          {riga.impressioni}
                        </td>
                        <td className="px-3 text-right text-[14px] font-semibold tabular-nums text-slate-900">
                          {riga.aperture}
                        </td>
                        <td className="px-3 text-right text-[14px] tabular-nums text-slate-700">
                          {riga.riusi}
                        </td>
                        <td className="pl-3 text-right text-[14px] tabular-nums text-slate-700">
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
