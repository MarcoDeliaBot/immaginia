"use client";

import { fabric } from "fabric";
import {
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  SquareSplitHorizontal,
} from "lucide-react";

import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { SizeFields } from "@/features/editor/components/properties/size-fields";
import { isText } from "@/features/editor/components/properties/property-labels";
import {
  AlignSection,
  Gruppo,
  NumericField as Field,
  PropertySection as Section,
} from "@/features/editor/components/properties/property-sections";
import type { Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";

// ──────────────────────────────────────────────────────────────────────────
// DOVE STA — posizione e dimensioni, allineamento, collage, rotazione,
// specchia.
//
// ── PERCHE' ESISTE QUESTO FILE ──
// Il pannello aveva ventun blocchi uno sotto l'altro e nessun appiglio: per
// arrivare alla rotazione si scorreva contando. Ora i blocchi stanno sotto
// quattro titoli — come si vede / dove sta / che cosa fa / aiuto dall'AI — e
// i titoli sono ETICHETTE, non comandi: le sezioni dentro restano apribili
// una per una, esattamente come prima.
//
// Il raggruppamento e' stato fatto per ESTRAZIONE (regola 18: il tetto non
// si alza, si paga il posto). Aggiungere i quattro titoli dentro
// `properties-panel.tsx` avrebbe sfondato il suo tetto di 1.108 righe;
// portando fuori i blocchi il file si ACCORCIA invece di crescere.
//
// ── UNA SCELTA NON OVVIA ──
// Il COLLAGE sta qui e non fra gli effetti: prende due-quattro fotografie
// gia' scelte e decide DOVE va ciascuna. E' una disposizione automatica, la
// stessa domanda dell'allineamento e della distribuzione, che gli stanno
// sopra. Resta dov'era anche nell'ordine: subito dopo l'allineamento.
// ──────────────────────────────────────────────────────────────────────────
export const GruppoDisposizione = ({
  editor,
  selected,
  x,
  y,
  w,
  h,
  setX,
  setY,
  setW,
  setH,
  applyPos,
  render,
  angle,
  setAngle,
  applyAngle,
}: {
  editor: Editor | undefined;
  selected: fabric.Object;
  x: string;
  y: string;
  w: string;
  h: string;
  setX: (v: string) => void;
  setY: (v: string) => void;
  setW: (v: string) => void;
  setH: (v: string) => void;
  applyPos: () => void;
  render: () => void;
  angle: string;
  setAngle: (v: string) => void;
  applyAngle: () => void;
}) => {
  const { t } = useI18n();

  return (
    <Gruppo id="disposizione" titolo={t("props.group.arrange")}>
      <Section id="posSize" title={`${t("props.position")} & ${t("props.size")}`}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="X" value={x} onChange={setX} onCommit={applyPos} />
          <Field label="Y" value={y} onChange={setY} onCommit={applyPos} />
          <SizeFields selected={selected} w={w} h={h} setW={setW} setH={setH} onRender={render} />
        </div>
      </Section>

      <AlignSection editor={editor} />

      {/* ── Collage (#73): 2-4 foto selezionate → griglia automatica ── */}
      {(editor?.selectedObjects.length ?? 0) >= 2 &&
        editor?.selectedObjects.every((o) => o.type === "image") && (
          <Button
            variant="outline"
            className="w-full justify-center gap-2"
            onClick={() => editor?.makeCollage()}
          >
            <SquareSplitHorizontal className="size-4 text-marchio-testo" />
            {t("props.collage", { count: Math.min(editor.selectedObjects.length, 4) })}
          </Button>
        )}

      <Section id="rotation" title={t("props.rotation")} valore={`${angle}°`}>
        <div className="grid grid-cols-2 gap-2 items-center">
          <Field
            label="°"
            value={angle}
            onChange={setAngle}
            onCommit={applyAngle}
          />
          <span className="text-[13px] text-muted-foreground px-1">
            {t("props.rotation.hint")}
          </span>
        </div>
      </Section>

      {/* ── Specchia (immagini e forme) ── */}
      {!isText(selected.type) && (
        <Section id="flip" title={t("props.flip")}>
          <div className={selected.type === "image" ? "grid grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-1.5"}>
            <Hint label={t("props.flipH")} side="top" sideOffset={6}>
              <button
                type="button"
                onClick={() => editor?.flipHorizontal()}
                className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
              >
                <FlipHorizontal2 className="size-4 text-[#453F5C]" />
              </button>
            </Hint>
            <Hint label={t("props.flipV")} side="top" sideOffset={6}>
              <button
                type="button"
                onClick={() => editor?.flipVertical()}
                className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
              >
                <FlipVertical2 className="size-4 text-[#453F5C]" />
              </button>
            </Hint>
            {selected.type === "image" && (
              <Hint label={t("toolbar.crop")} side="top" sideOffset={6}>
                <button
                  type="button"
                  onClick={() => editor?.startCrop()}
                  className="flex items-center justify-center gap-1 rounded-md border h-8 text-[13px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition"
                >
                  <Crop className="size-4" />
                  {t("toolbar.crop")}
                </button>
              </Hint>
            )}
          </div>
        </Section>
      )}
    </Gruppo>
  );
};
