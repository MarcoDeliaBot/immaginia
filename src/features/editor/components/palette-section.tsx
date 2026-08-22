"use client";

// ─────────────────────────────────────────────────────────────────────────────
// RICOLORARE TUTTO IL DISEGNO — la sezione (27/7, voce C5).
//
// Vive dentro il pannello «Stili», che è dove uno va a cercare l'aspetto
// generale del disegno: aggiungere una voce in più nella barra laterale per una
// funzione che si usa una volta per progetto sarebbe rumore.
//
// ── PERCHÉ SI MOSTRANO PRIMA I COLORI ATTUALI ──
// «Cambia tavolozza» senza sapere quale sia quella di adesso è un salto nel
// buio. Vedere i propri colori in fila, dal più usato in giù, dice subito che
// cosa cambierà e in che ordine — e permette anche di cambiarne uno solo, che è
// la richiesta più frequente dopo la ricolorazione grossa.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Palette } from "lucide-react";

import { Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";

/**
 * Tavolozze pronte.
 *
 * Sono poche e scelte, non cinquanta: davanti a cinquanta si prova la prima e
 * si chiude. Ognuna ha un colore dominante, uno di appoggio, uno di accento e
 * due neutri — l'ordine in cui verranno abbinati ai colori del disegno.
 */
const TAVOLOZZE: { id: string; label: string; colori: string[] }[] = [
  { id: "notte", label: "Notte", colori: ["#0f172a", "#1e293b", "#7c3aed", "#e2e8f0", "#f8fafc"] },
  { id: "terra", label: "Terra", colori: ["#7c4a2d", "#b07d52", "#d9a066", "#efe0cd", "#2f2115"] },
  { id: "menta", label: "Menta", colori: ["#0f766e", "#14b8a6", "#5eead4", "#ccfbf1", "#0b3b38"] },
  { id: "corallo", label: "Corallo", colori: ["#be123c", "#f43f5e", "#fda4af", "#ffe4e6", "#4c0519"] },
  { id: "grafite", label: "Grafite", colori: ["#111827", "#4b5563", "#9ca3af", "#e5e7eb", "#f9fafb"] },
  { id: "sole", label: "Sole", colori: ["#b45309", "#f59e0b", "#fcd34d", "#fef3c7", "#451a03"] },
];

export const PaletteSection = ({ editor }: { editor: Editor | undefined }) => {
  const { t } = useI18n();
  const [nota, setNota] = useState<string | null>(null);
  // Si rilegge a ogni ridisegno: chi cambia un colore deve vedere la tavolozza
  // aggiornarsi senza riaprire il pannello.
  const attuale = editor?.getDesignPalette() ?? [];

  const applica = (colori: string[]) => {
    const n = editor?.applyDesignPalette(colori) ?? 0;
    setNota(n ? t("palette.done", { n: String(n) }) : t("palette.empty"));
  };

  return (
    <section className="space-y-3 border-t px-4 py-4" data-testid="palette-section">
      <h3 className="flex items-center gap-2 text-nota font-semibold text-foreground">
        <Palette className="size-4 text-marchio-testo" aria-hidden="true" />
        {t("palette.title")}
      </h3>

      <div>
        <p className="text-min font-medium text-muted-foreground">{t("palette.current")}</p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
          {t("palette.current.hint")}
        </p>
        {attuale.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5" data-testid="palette-current">
            {attuale.slice(0, 12).map(({ color, count }) => (
              <label
                key={color}
                title={`${color} · ${count}`}
                className="relative size-8 cursor-pointer rounded-md border border-border"
                style={{ backgroundColor: color }}
              >
                <input
                  type="color"
                  defaultValue={color}
                  aria-label={color}
                  data-testid={`palette-swatch-${color.replace("#", "")}`}
                  onChange={(event) => {
                    const n = editor?.replaceDesignColor(color, event.target.value) ?? 0;
                    setNota(n ? t("palette.done", { n: String(n) }) : t("palette.empty"));
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-min text-muted-foreground" data-testid="palette-empty">
            {t("palette.empty")}
          </p>
        )}
      </div>

      <div>
        <p className="text-min font-medium text-muted-foreground">{t("palette.themes")}</p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{t("palette.themes.hint")}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {TAVOLOZZE.map((tav) => (
            <button
              key={tav.id}
              type="button"
              data-testid={`palette-theme-${tav.id}`}
              onClick={() => applica(tav.colori)}
              className="rounded-lg border border-border p-2 text-left transition hover:border-primary/60 hover:bg-primary/5"
            >
              <span className="flex gap-0.5">
                {tav.colori.map((c) => (
                  <span
                    key={c}
                    className="h-5 flex-1 first:rounded-l-sm last:rounded-r-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </span>
              <span className="mt-1 block text-[13px] text-muted-foreground">{tav.label}</span>
            </button>
          ))}
        </div>
      </div>

      {nota && (
        <p
          data-testid="palette-notice"
          className="rounded-lg border border-border px-3 py-2 text-min leading-6 text-foreground"
        >
          {nota}
        </p>
      )}
    </section>
  );
};
