"use client";

import { enMockup } from "@/lib/i18n/en-mockup";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enMockup);

// ─────────────────────────────────────────────────────────────────────────────
// MOCKUP DI PRODOTTO — pannello (27/7, B4).
//
// «Mockup» è una parola che chi fa grafica conosce e tutti gli altri no. Il
// pannello non la definisce: dice cosa succede — il tuo disegno finito su una
// maglietta, una scatola, uno schermo.
//
// ── L'ANTEPRIMA È IL PRODOTTO, NON UN'ICONA ──
// Ogni pulsante mostra la sagoma vera del prodotto, disegnata dallo stesso
// catalogo che poi verrà usato. Un'icona generica costringerebbe a provare per
// sapere cosa si ottiene, e provare vuol dire aggiungere un oggetto al foglio e
// poi toglierlo.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Package, LoaderCircle } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { PRODUCT_MOCKUPS } from "@/features/editor/utils/product-mockups";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const MockupSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const { t } = useI18n();
  const attivo = activeTool === "mockup";
  const [inCorso, setInCorso] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);

  const applica = async (id: string) => {
    if (!editor || inCorso) return;
    setInCorso(id);
    setNota(null);
    try {
      const fatto = await editor.applyMockup(id);
      // Un rifiuto silenzioso è peggio di un errore: chi preme e non vede
      // niente pensa che il programma si sia bloccato.
      if (!fatto) setNota(t("mockup.failed"));
    } finally {
      setInCorso(null);
    }
  };

  return (
    <aside
      data-testid="mockup-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("mockup.title")} description={t("mockup.desc")} />

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          <Package className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
          {t("mockup.hint")}
        </p>

        <div className="grid grid-cols-2 gap-2" data-testid="mockup-grid">
          {PRODUCT_MOCKUPS.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`mockup-${m.id}`}
              disabled={Boolean(inCorso)}
              onClick={() => void applica(m.id)}
              className="flex flex-col items-center gap-2 rounded-xl border border-border p-3 transition enabled:hover:border-primary/50 enabled:hover:bg-primary/5 disabled:opacity-50"
            >
              {/* La sagoma vera, dallo stesso catalogo che verrà applicato. */}
              <svg
                viewBox={`0 0 ${m.width} ${m.height}`}
                className="h-20 w-full"
                aria-hidden="true"
              >
                <rect width={m.width} height={m.height} fill={m.base} />
                {m.shapes.map((s, i) => (
                  <path key={i} d={s.d} fill={s.fill} opacity={s.opacity ?? 1} />
                ))}
              </svg>
              <span className="text-min font-medium text-foreground">
                {inCorso === m.id ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  t(m.labelKey as "mockup.tshirt")
                )}
              </span>
            </button>
          ))}
        </div>

        {nota && (
          <p
            data-testid="mockup-note"
            className="rounded-xl bg-amber-50 p-3 text-min leading-6 text-amber-800"
          >
            {nota}
          </p>
        )}

        <p className="rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          {t("mockup.tip")}
        </p>
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
