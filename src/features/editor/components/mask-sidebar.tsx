"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MASCHERE SUI LIVELLI — pannello (26/7, blocco B1 dell'analisi).
//
// «Maschera» è una parola che chi viene da Photoshop conosce e tutti gli altri
// no. La prima riga del pannello non la definisce, la spiega con una cosa che
// si è già vista: coprire una foto con un cartoncino invece di ritagliarla.
//
// Il pannello mostra **solo i comandi che hanno senso adesso**. Su un livello
// senza maschera non c'è «rovescia» in grigio: c'è «aggiungi». Una fila di
// pulsanti disattivati insegna a ignorare i pulsanti.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Layers2, FlipHorizontal2, Pencil, Check, Trash2, Shapes } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { MASK_SHAPES } from "@/features/editor/utils/mask-shapes";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

/** Ogni rifiuto ha la sua frase: «non riuscito» non aiuta nessuno. */
const MOTIVI = {
  "niente-selezione": "mask.err.selection",
  "serve-una-forma": "mask.err.shape",
  "livello-non-adatto": "mask.err.target",
  "e-se-stesso": "mask.err.self",
} as const;

const Riga = ({
  icon: Icon,
  label,
  hint,
  onClick,
  testid,
  tono = "normale",
}: {
  icon: typeof Layers2;
  label: string;
  hint?: string;
  onClick: () => void;
  testid: string;
  tono?: "normale" | "principale" | "toglie";
}) => (
  <button
    type="button"
    data-testid={testid}
    onClick={onClick}
    className={cn(
      "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition",
      tono === "principale" && "border-primary/50 bg-primary/5 hover:bg-primary/10",
      tono === "normale" && "border-border hover:bg-muted",
      tono === "toglie" && "border-border text-muted-foreground hover:border-destructive/40 hover:text-destructive",
    )}
  >
    <Icon className="mt-0.5 size-5 shrink-0 text-marchio-testo" aria-hidden="true" />
    <span>
      <span className="block text-[15px] font-medium">{label}</span>
      {hint && <span className="text-[13px] leading-5 text-muted-foreground">{hint}</span>}
    </span>
  </button>
);

export const MaskSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const { t } = useI18n();
  const [nota, setNota] = useState<string | null>(null);
  const attivo = activeTool === "mask";
  const stato = editor?.getMaskState() ?? "senza";

  const esito = (risultato: { ok: boolean; motivo?: string }) => {
    const chiave = MOTIVI[risultato.motivo as keyof typeof MOTIVI];
    setNota(risultato.ok ? null : t(chiave ?? "mask.err.selection"));
  };

  return (
    <aside
      data-testid="mask-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("mask.title")} description={t("mask.desc")} />

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <p className="rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          {t("mask.explain")}
        </p>

        {stato === "in-modifica" && (
          <>
            <p
              data-testid="mask-editing-notice"
              className="rounded-xl border border-primary/40 bg-primary/5 p-3 text-[14px] leading-6 text-foreground"
            >
              {t("mask.editing")}
            </p>
            <Riga
              icon={Check}
              label={t("mask.finish")}
              onClick={() => editor?.finishMask()}
              testid="mask-finish"
              tono="principale"
            />
          </>
        )}

        {stato === "senza" && (
          <>
            <p className="text-min text-muted-foreground" data-testid="mask-state">
              {t("mask.state.none")}
            </p>
            <Riga
              icon={Layers2}
              label={t("mask.add")}
              hint={t("mask.add.hint")}
              onClick={() => esito(editor?.addMask() ?? { ok: false })}
              testid="mask-add"
              tono="principale"
            />
            <Riga
              icon={Shapes}
              label={t("mask.fromShape")}
              hint={t("mask.fromShape.hint")}
              onClick={() => esito(editor?.maskWithSelection() ?? { ok: false })}
              testid="mask-from-shape"
            />

            {/* ── LE SAGOME PRONTE (27/7, voce C1) ──
                Le maschere esistevano gia', ma per usarne una bisognava
                disegnarsi la forma. Una griglia su cui si clicca e' la
                differenza fra una funzione che c'e' e una che si usa.
                L'anteprima e' il tracciato VERO, in miniatura: un'icona
                generica costringerebbe a provarle una per una. */}
            <section data-testid="mask-shapes">
              <p className="mt-1 text-nota font-semibold text-foreground">
                {t("mask.shapes")}
              </p>
              <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                {t("mask.shapes.hint")}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {MASK_SHAPES.map((forma) => (
                  <button
                    key={forma.id}
                    type="button"
                    data-testid={`mask-shape-${forma.id}`}
                    title={forma.label}
                    aria-label={forma.label}
                    onClick={() => esito(editor?.maskWithShape(forma.id) ?? { ok: false })}
                    className="aspect-square rounded-lg border border-border p-1.5 transition hover:border-primary/60 hover:bg-primary/5"
                  >
                    <svg
                      viewBox={`-6 -6 ${forma.w + 12} ${forma.h + 12}`}
                      className="h-full w-full"
                      preserveAspectRatio="xMidYMid meet"
                      aria-hidden="true"
                    >
                      <path d={forma.path} fill="#94a3b8" fillRule="evenodd" />
                    </svg>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {stato === "mascherato" && (
          <>
            <p className="text-min font-medium text-emerald-700" data-testid="mask-state">
              {t("mask.state.masked")}
            </p>
            <Riga
              icon={Pencil}
              label={t("mask.edit")}
              onClick={() => editor?.editMask()}
              testid="mask-edit"
              tono="principale"
            />
            <Riga
              icon={FlipHorizontal2}
              label={t("mask.invert")}
              hint={t("mask.invert.hint")}
              onClick={() => editor?.invertMask()}
              testid="mask-invert"
            />
            <Riga
              icon={Trash2}
              label={t("mask.remove")}
              hint={t("mask.remove.hint")}
              onClick={() => editor?.removeMask()}
              testid="mask-remove"
              tono="toglie"
            />
          </>
        )}

        {nota && (
          <p
            data-testid="mask-notice"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[14px] leading-6 text-amber-900"
          >
            {nota}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
