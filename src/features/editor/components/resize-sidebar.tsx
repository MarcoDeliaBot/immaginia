"use client";

// ─────────────────────────────────────────────────────────────────────────────
// RIDIMENSIONA (voce 236, 26/8 — dall'idea di Marco, da Polotno Studio:
// «spostare su un tasto il tasto resize, portarlo sulla colonna di sinistra;
// il formato si può scegliere tra px, cm e in; ci sono esempi di formati
// disponibili»).
//
// Le IDEE sono di Polotno, il codice è nostro: qui sotto non c'è una riga
// loro — e non ci può essere (regola 7 di CLAUDE.md). Le misure dei preset
// vivono già in `lib/social-formats.ts` e nel dialog «Nuovo»: UNA sorgente
// sola, la stessa ragione del 29/7.
//
// · px/cm/in: px è la unità canonica del foglio; cm e in sono un modo di
//   LEGGERLO (tavola CSS: 1 in = 96 px). Cambi unità, i numeri si riconvertono.
// · Il bottone Ridimensiona usa il ridisposizionamento intelligente
//   (`changeSizeMagic`, voce 152): il contenuto segue il formato. Lo spegnimento
//   c'è per chi vuole il foglio nuovo senza toccare il lavoro.
// · I preset applicano SUBITO, col magic sempre acceso: uno schiaccia
//   «Instagram Post» e il foglio diventa quello.
// ─────────────────────────────────────────────────────────────────────────────
import { useMemo, useState } from "react";
import { Scaling } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { RETI_SOCIAL } from "@/lib/social-formats";
import {
  aPx,
  daPx,
  etichettaMisura,
  type UnitàMisura,
} from "@/lib/unita-misura";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ResizeSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

/** I gruppi di preset, NELLE stesse misure del dialog «Nuovo». */
const GRUPPI: { titolo: TranslationKey; preset: { key: TranslationKey; w: number; h: number }[] }[] = [
  {
    titolo: "resize.group.print",
    preset: [
      { key: "np.f.a4", w: 2480, h: 3508 },
      { key: "np.f.flyer", w: 1748, h: 2480 },
      { key: "np.f.poster", w: 2000, h: 2828 },
      { key: "np.f.bizcard", w: 1050, h: 600 },
      { key: "np.f.invite", w: 1200, h: 1800 },
      { key: "np.f.cert", w: 2000, h: 1414 },
    ],
  },
  {
    titolo: "resize.group.web",
    preset: [
      { key: "np.f.pres169", w: 1920, h: 1080 },
      { key: "np.f.pres43", w: 1600, h: 1200 },
      { key: "np.f.blogbanner", w: 1200, h: 600 },
      { key: "np.f.emailheader", w: 1200, h: 400 },
      { key: "np.f.ebook", w: 1600, h: 2560 },
      { key: "np.f.podcast", w: 3000, h: 3000 },
    ],
  },
];

export const ResizeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ResizeSidebarProps) => {
  const { t } = useI18n();
  const workspace = editor?.getWorkspace();
  const [unità, setUnità] = useState<UnitàMisura>("px");
  const [magico, setMagico] = useState(true);
  const [larghezza, setLarghezza] = useState(() => `${daPx(workspace?.width ?? 1080, "px")}`);
  const [altezza, setAltezza] = useState(() => `${daPx(workspace?.height ?? 1080, "px")}`);

  // cambio unità: i due numeri si riconvertono, così «8.5 in» diventa «21.59 cm»
  // senza che nessuno rifaccia la divisione a mente.
  const cambiaUnità = (nuova: UnitàMisura) => {
    const wPx = aPx(parseFloat(larghezza) || 0, unità);
    const hPx = aPx(parseFloat(altezza) || 0, unità);
    setUnità(nuova);
    setLarghezza(`${daPx(wPx, nuova)}`);
    setAltezza(`${daPx(hPx, nuova)}`);
  };

  const applica = () => {
    const w = aPx(parseFloat(larghezza) || 0, unità);
    const h = aPx(parseFloat(altezza) || 0, unità);
    if (w < 16 || h < 16 || w > 8000 || h > 8000) return;
    if (magico) editor?.changeSizeMagic({ width: w, height: h });
    else editor?.changeSize({ width: w, height: h });
  };

  const sceltoPreset = useMemo(() => {
    const wPx = aPx(parseFloat(larghezza) || 0, unità);
    const hPx = aPx(parseFloat(altezza) || 0, unità);
    return (w: number, h: number) => Math.abs(wPx - w) < 2 && Math.abs(hPx - h) < 2;
  }, [larghezza, altezza, unità]);

  const decimale = useI18n().lang === "it" ? "," : ".";

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "resize" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("resize.title")}
        description={t("resize.desc")}
      />

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* ── LA MISURA A MANO ── */}
        <div className="space-y-2">
          <label className="flex items-center justify-between gap-2 text-[13px] font-medium">
            <span className="text-muted-foreground">{t("resize.width")}</span>
            <input
              type="number"
              min={16}
              max={8000}
              value={larghezza}
              onChange={(e) => setLarghezza(e.target.value)}
              data-testid="resize-width"
              className="w-28 rounded-md border border-border bg-background px-2 py-1.5 text-right tabular-nums outline-none focus:border-primary/50"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[13px] font-medium">
            <span className="text-muted-foreground">{t("resize.height")}</span>
            <input
              type="number"
              min={16}
              max={8000}
              value={altezza}
              onChange={(e) => setAltezza(e.target.value)}
              data-testid="resize-height"
              className="w-28 rounded-md border border-border bg-background px-2 py-1.5 text-right tabular-nums outline-none focus:border-primary/50"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[13px] font-medium">
            <span className="text-muted-foreground">{t("resize.unit")}</span>
            <select
              value={unità}
              onChange={(e) => cambiaUnità(e.target.value as UnitàMisura)}
              data-testid="resize-unit"
              className="rounded-md border border-border bg-background px-2 py-1.5 outline-none focus:border-primary/50"
            >
              <option value="px">px</option>
              <option value="cm">cm</option>
              <option value="in">in</option>
            </select>
          </label>

          {/* il magic resize: il contenuto segue il formato (voce 152) */}
          <button
            type="button"
            onClick={() => setMagico((v) => !v)}
            data-testid="resize-magic"
            aria-pressed={magico}
            className={cn(
              "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[13px] transition",
              magico
                ? "border-primary/60 bg-primary/5 text-marchio-testo"
                : "border-border text-muted-foreground",
            )}
          >
            <span className="flex items-center gap-2">
              <Scaling className="size-4" />
              {t("resize.magic")}
            </span>
            <span
              className={cn(
                "h-4 w-7 rounded-full transition",
                magico ? "bg-marchio-testo" : "bg-muted-foreground/30",
              )}
            >
              <span
                className={cn(
                  "block size-4 rounded-full bg-card shadow transition",
                  magico && "translate-x-3",
                )}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={applica}
            data-testid="resize-apply"
            className="w-full rounded-lg bg-primary py-2.5 text-[14px] font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {t("resize.apply")}
          </button>
        </div>

        {/* ── I PRESET: social (da RETI_SOCIAL, UNA sorgente), poi stampa e web ── */}
        {RETI_SOCIAL.map((rete) => (
          <div key={rete.id}>
            <p className="mb-1.5 text-min font-semibold uppercase tracking-wide text-muted-foreground">
              {rete.nome}
            </p>
            <div className="space-y-0.5">
              {rete.formati.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  data-testid={`resize-preset-${f.key}`}
                  onClick={() => {
                    setLarghezza(`${daPx(f.w, unità)}`);
                    setAltezza(`${daPx(f.h, unità)}`);
                    editor?.changeSizeMagic({ width: f.w, height: f.h });
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition hover:bg-muted",
                    sceltoPreset(f.w, f.h) && "bg-primary/10 text-marchio-testo",
                  )}
                >
                  <span className="truncate font-medium">{t(f.key)}</span>
                  <span className="shrink-0 tabular-nums text-min text-muted-foreground">
                    {etichettaMisura(f.w, f.h, unità, decimale)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}

        {GRUPPI.map((gruppo) => (
          <div key={gruppo.titolo}>
            <p className="mb-1.5 text-min font-semibold uppercase tracking-wide text-muted-foreground">
              {t(gruppo.titolo)}
            </p>
            <div className="space-y-0.5">
              {gruppo.preset.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  data-testid={`resize-preset-${f.key}`}
                  onClick={() => {
                    setLarghezza(`${daPx(f.w, unità)}`);
                    setAltezza(`${daPx(f.h, unità)}`);
                    editor?.changeSizeMagic({ width: f.w, height: f.h });
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition hover:bg-muted",
                    sceltoPreset(f.w, f.h) && "bg-primary/10 text-marchio-testo",
                  )}
                >
                  <span className="truncate font-medium">{t(f.key)}</span>
                  <span className="shrink-0 tabular-nums text-min text-muted-foreground">
                    {etichettaMisura(f.w, f.h, unità, decimale)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
