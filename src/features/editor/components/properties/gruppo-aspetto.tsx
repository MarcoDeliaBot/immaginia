"use client";

import { fabric } from "fabric";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/features/editor/components/color-picker";
import { SliderField } from "@/features/editor/components/slider-field";
import {
  FRAME_LABEL_KEYS,
  SWATCHES,
  isText,
} from "@/features/editor/components/properties/property-labels";
import {
  hexToRgba,
  type useImageShadow,
} from "@/features/editor/components/properties/use-image-shadow";
import {
  AdjustmentSlider as AdjSlider,
  BorderSection,
  FamigliaEffetti,
  FxSection,
  Gruppo,
  PropertySection as Section,
  TesseraEffetto,
  TextMeshPicker,
  TextShapePicker,
  TextTexturePicker,
} from "@/features/editor/components/properties/property-sections";
import {
  ANTEPRIME_EFFETTI,
  FAMIGLIE_EFFETTI,
} from "@/features/editor/catalogs/anteprime-effetti";
import { nomeColore } from "@/features/editor/catalogs/nomi-colori";
import type {
  ActiveTool,
  Editor,
  TextEffect,
  TextMesh,
  TextShape,
  TextTexture,
} from "@/features/editor/types";
import { FRAMES, FrameName } from "@/features/editor/utils/frames";
import { straightPathPoints } from "@/features/editor/utils/round-corners";
import { TEXT_EFFECTS } from "@/features/editor/utils/text-effects";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// ──────────────────────────────────────────────────────────────────────────
// COME SI VEDE — colore, bordo, opacita', angoli, ritocco e effetti della
// fotografia, cornice, effetti e tipografia del testo.
//
// E' il piu' grosso dei quattro gruppi perche' e' la domanda piu' frequente:
// quasi tutto quello che si fa a un oggetto e' cambiargli l'aspetto.
//
// ── DUE SCELTE NON OVVIE ──
// • RITOCCO FOTO, EFFETTI IMMAGINE, CORNICE e STILE IMMAGINE stanno qui e
//   non in un gruppo «fotografia» a parte: la cornice a cuore, l'ombra e la
//   saturazione rispondono tutte a «come si vede», esattamente come il
//   colore di una forma. Un quinto gruppo avrebbe spezzato la regola dei
//   quattro titoli per una sola famiglia di oggetti.
// • GLI ANGOLI ARROTONDATI DELLE FORME restano un cursore SENZA titolo, come
//   erano: e' l'unico blocco che non e' mai stato una sezione, e dargli un
//   titolo adesso avrebbe aggiunto una riga da aprire dove prima c'era un
//   comando gia' pronto.
//
// L'ordine dentro il gruppo e' quello di prima, blocco per blocco: chi
// conosceva il pannello ritrova le cose dove le aveva lasciate.
// ──────────────────────────────────────────────────────────────────────────
export const GruppoAspetto = ({
  editor,
  selected,
  onChangeActiveTool,
  fillDisplay,
  currentColor,
  fillPickerOpen,
  setFillPickerOpen,
  applyFill,
  opacity,
  setOpacity,
  shapeRound,
  setShapeRound,
  adj,
  changeAdj,
  commit,
  frame,
  setFrame,
  imgRound,
  setImgRound,
  shadow,
  effect,
  setEffect,
  curve,
  setCurve,
  shape,
  setShape,
  texture,
  setTexture,
  mesh,
  setMesh,
  charSpacing,
  setCharSpacing,
  lineHeight,
  setLineHeight,
}: {
  editor: Editor | undefined;
  selected: fabric.Object;
  onChangeActiveTool: (tool: ActiveTool) => void;
  fillDisplay: { kind: string; css: string; solid?: string | null };
  currentColor: string;
  fillPickerOpen: boolean;
  setFillPickerOpen: (f: (open: boolean) => boolean) => void;
  applyFill: (c: string) => void;
  opacity: number;
  setOpacity: (v: number) => void;
  shapeRound: number;
  setShapeRound: (v: number) => void;
  adj: { b: number; c: number; s: number; h: number; bl: number };
  changeAdj: (key: "b" | "c" | "s" | "h" | "bl", v: number) => void;
  commit: () => void;
  frame: FrameName;
  setFrame: (f: FrameName) => void;
  imgRound: number;
  setImgRound: (v: number) => void;
  shadow: ReturnType<typeof useImageShadow>;
  effect: TextEffect;
  setEffect: (e: TextEffect) => void;
  curve: number;
  setCurve: (v: number) => void;
  shape: TextShape;
  setShape: (s: TextShape) => void;
  texture: TextTexture | null;
  setTexture: (t: TextTexture | null) => void;
  mesh: TextMesh | null;
  setMesh: (m: TextMesh | null) => void;
  charSpacing: number;
  setCharSpacing: (v: number) => void;
  lineHeight: number;
  setLineHeight: (v: number) => void;
}) => {
  const { t } = useI18n();

  // Il valore da mostrare accanto al titolo chiuso: in parole, mai in codice.
  const valoreRiempimento =
    fillDisplay.kind === "gradient"
      ? t("fill.gradient")
      : fillDisplay.kind === "pattern"
      ? t("fill.image")
      : fillDisplay.kind === "none"
      ? t("fill.none")
      : nomeColore(fillDisplay.solid ?? currentColor);

  const valoreTipografia = editor
    ? `${editor.getActiveFontFamily()} · ${Math.round(editor.getActiveFontSize())}`
    : "";

  return (
    <Gruppo id="aspetto" titolo={t("props.group.look")}>
      {/* ── Colore riempimento: rispecchia lo stato REALE (tinta unita,
          GRADIENTE o immagine) + color picker per qualsiasi tinta —
          Marco 19/7 ── */}
      <Section id="fill" title={t("fill.title")} testid="fill-section" valore={valoreRiempimento}>
        {/* riempimento ATTUALE */}
        <button
          type="button"
          data-testid="fill-current"
          data-kind={fillDisplay.kind}
          onClick={() => setFillPickerOpen((o) => !o)}
          className="flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition hover:border-primary/50"
        >
          <span
            className="size-9 shrink-0 rounded-md ring-1 ring-inset ring-black/10"
            style={
              fillDisplay.kind === "pattern"
                ? {
                    backgroundImage:
                      "linear-gradient(45deg,#ccc 25%,transparent 25%),linear-gradient(-45deg,#ccc 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#ccc 75%),linear-gradient(-45deg,transparent 75%,#ccc 75%)",
                    backgroundSize: "10px 10px",
                    backgroundPosition: "0 0,0 5px,5px -5px,-5px 0",
                  }
                : { background: fillDisplay.css }
            }
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium text-foreground">
              {fillDisplay.kind === "gradient"
                ? t("fill.gradient")
                : fillDisplay.kind === "pattern"
                ? t("fill.image")
                : fillDisplay.kind === "none"
                ? t("fill.none")
                : t("fill.solid")}
            </span>
            <span className="block truncate text-[12px] text-muted-foreground">
              {fillDisplay.solid ?? t("fill.tapToChange")}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition",
              fillPickerOpen && "rotate-180",
            )}
          />
        </button>

        {/* color picker completo (qualsiasi colore, con opacità) */}
        {fillPickerOpen && (
          <div data-testid="fill-picker">
            <ColorPicker
              value={fillDisplay.solid ?? currentColor}
              onChange={(c) => applyFill(c)}
              onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined}
            />
          </div>
        )}

        {/* campioni rapidi: lo swatch attivo è evidenziato */}
        <div className="flex flex-wrap gap-2">
          {SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => applyFill(c)}
              aria-label={c}
              data-testid={`fill-swatch-${c}`}
              style={{ background: c }}
              className={cn(
                "size-7 rounded-md ring-1 ring-inset ring-black/10 transition hover:scale-110",
                fillDisplay.solid?.toLowerCase() === c.toLowerCase() &&
                  "ring-2 ring-primary",
              )}
            />
          ))}
        </div>
      </Section>

      {/* ── Bordo (contorno): colore + spessore — forme e linee, mai
          testo o immagini (Marco 19/7). Le forme nascono SENZA bordo:
          qui se ne aggiunge uno a piacere ── */}
      {!isText(selected.type) && selected.type !== "image" && (
        <BorderSection editor={editor} selected={selected} />
      )}

      <Section id="opacity" title={t("toolbar.opacity")} valore={`${opacity}%`}>
        <SliderField
          label=""
          value={opacity}
          min={0}
          max={100}
          suffix="%"
          testid="opacity-input"
          onChange={(v) => {
            setOpacity(v);
            editor?.changeOpacity(v / 100);
          }}
        />
      </Section>

      {/* ── Angoli arrotondati delle FORME (Marco 19/7 + A10 22/7):
          rettangoli, triangoli, poligoni, polilinee e path a segmenti
          retti (forme SVG importate) si smussano con lo slider ── */}
      {(["rect", "polygon", "triangle", "polyline"].includes(selected.type ?? "") ||
        (selected.type === "path" &&
          !!straightPathPoints((selected as any).path ?? []))) && (
        <div className="space-y-3" data-testid="shape-round">
          <AdjSlider
            label={t("props.imgStyle.round")}
            value={shapeRound}
            min={0}
            max={100}
            testid="shape-round-input"
            onChange={(v) => {
              setShapeRound(v);
              editor?.setShapeRound(v);
            }}
            onCommit={() => editor?.setShapeRound(shapeRound)}
          />
        </div>
      )}

      {/* ── Ritocco foto: regolazioni live (#59) ── */}
      {selected.type === "image" && (
        <Section id="adjust" title={t("filters.adjust")}>
          <AdjSlider label={t("filters.brightness")} value={adj.b} onChange={(v) => changeAdj("b", v)} onCommit={commit} />
          <AdjSlider label={t("filters.contrast")} value={adj.c} onChange={(v) => changeAdj("c", v)} onCommit={commit} />
          <AdjSlider label={t("filters.saturation")} value={adj.s} onChange={(v) => changeAdj("s", v)} onCommit={commit} />
          <AdjSlider label={t("filters.hue")} value={adj.h} onChange={(v) => changeAdj("h", v)} onCommit={commit} />
          <AdjSlider label={t("filters.blur")} value={adj.bl} min={0} onChange={(v) => changeAdj("bl", v)} onCommit={commit} />
          <button
            type="button"
            className="text-[13px] text-marchio-testo hover:underline"
            onClick={() => onChangeActiveTool("filter")}
          >
            {t("props.presetFilters")}
          </button>
        </Section>
      )}

      {/* ── Effetti immagine V2 (Marco 19/7): posterize, retino,
          puntini, glitch — con anteprime dal vivo ── */}
      {selected.type === "image" && <FxSection editor={editor} selected={selected} />}

      {/* ── Cornice mascherante (#61) ── */}
      {selected.type === "image" && (
        <Section id="frame" title={t("props.frame")}>
          <div className="grid grid-cols-4 gap-1">
            {FRAMES.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setFrame(f.value);
                  editor?.setImageFrame(f.value);
                }}
                className={cn(
                  "text-min rounded-md border px-1 py-1.5 transition leading-tight",
                  frame === f.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:border-primary/50",
                )}
              >
                {t(FRAME_LABEL_KEYS[f.value])}
              </button>
            ))}
          </div>
        </Section>
      )}

      {/* ── Stile immagine (18/7, ispirato a ShadowImageView Apache-2.0):
          angoli arrotondati + ombra morbida/colorata/intensa ── */}
      {selected.type === "image" && (
        <Section id="imgStyle" title={t("props.imgStyle")} testid="img-style">
          <AdjSlider
            label={t("props.imgStyle.round")}
            value={imgRound}
            min={0}
            max={50}
            onChange={(v) => {
              setImgRound(v);
              editor?.setImageRound(v);
            }}
            onCommit={() => editor?.setImageRound(imgRound)}
          />
          <div className="space-y-2">
            <span className="text-[13px] text-muted-foreground">
              {t("props.imgStyle.shadow")}
            </span>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ["none", t("props.imgStyle.shadow.none")],
                  ["soft", t("props.imgStyle.shadow.soft")],
                  ["auto", t("props.imgStyle.shadow.auto")],
                  ["strong", t("props.imgStyle.shadow.strong")],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`img-shadow-${mode}`}
                  onClick={() => shadow.apply(mode)}
                  className={cn(
                    "text-min rounded-md border px-1 py-2 transition leading-tight",
                    shadow.mode === mode
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:border-primary/50",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {shadow.mode !== "none" && (
              <>
                <AdjSlider
                  label={t("props.imgStyle.shadow.blur")}
                  value={shadow.blur}
                  min={0}
                  max={60}
                  onChange={(v) => {
                    shadow.setBlur(v);
                    shadow.push(shadow.color, v, shadow.dist);
                  }}
                  onCommit={() => shadow.push(shadow.color, shadow.blur, shadow.dist)}
                />
                <AdjSlider
                  label={t("props.imgStyle.shadow.dist")}
                  value={shadow.dist}
                  min={0}
                  max={40}
                  onChange={(v) => {
                    shadow.setDist(v);
                    shadow.push(shadow.color, shadow.blur, v);
                  }}
                  onCommit={() => shadow.push(shadow.color, shadow.blur, shadow.dist)}
                />
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-muted-foreground flex-1">
                    {t("props.imgStyle.shadow.color")}
                  </span>
                  <input
                    type="color"
                    data-testid="img-shadow-color"
                    value={shadow.hex}
                    onChange={(e) => {
                      shadow.setHex(e.target.value);
                      const c = hexToRgba(e.target.value, 0.55);
                      shadow.setColor(c);
                      shadow.push(c, shadow.blur, shadow.dist);
                    }}
                    className="size-8 rounded-md border cursor-pointer p-0.5"
                  />
                </div>
              </>
            )}
          </div>
        </Section>
      )}

      {/* ── Effetti testo (#57): quattro famiglie, ognuna col suo titolo e
          con l'anteprima «Aa» dentro ogni riquadro ── */}
      {isText(selected.type) && (
        <Section id="textEffects" title={t("props.effects")}>
          <FamigliaEffetti titolo={FAMIGLIE_EFFETTI.effetti}>
            {TEXT_EFFECTS.map((e) => (
              <TesseraEffetto
                key={e.value}
                nome={["lift","neon","splice","glitch","blocco","rilievo"].includes(e.value) ? e.label : t(`effects.${e.value}` as Parameters<typeof t>[0])}
                anteprima={ANTEPRIME_EFFETTI[e.value]}
                attiva={effect === e.value}
                onClick={() => {
                  setEffect(e.value);
                  editor?.setTextEffect(e.value);
                }}
              />
            ))}
          </FamigliaEffetti>
          {/* Le forme del testo (voce 62): vivono in property-sections
              perché questo file è al suo tetto di righe. */}
          <TextShapePicker
            editor={editor}
            shape={shape}
            curve={curve}
            onChange={(s, c) => {
              setShape(s);
              setCurve(c);
            }}
          />
          <TextTexturePicker editor={editor} texture={texture} onChange={setTexture} />
          <TextMeshPicker editor={editor} mesh={mesh} onChange={setMesh} />
          <SliderField
            label={t("props.curve")}
            value={curve}
            min={-100}
            max={100}
            testid="curve-input"
            onChange={(v) => {
              setCurve(v);
              editor?.setTextCurve(v);
            }}
            onCommit={commit}
          />
        </Section>
      )}

      {/* ── Tipografia avanzata (#58) ── */}
      {isText(selected.type) && (
        <Section id="typography" title={t("props.typography")} valore={valoreTipografia}>
          <SliderField
            label={t("props.letterSpacing")}
            value={charSpacing}
            min={-20}
            max={80}
            testid="spacing-input"
            onChange={(v) => {
              setCharSpacing(v);
              editor?.changeCharSpacing(v * 10);
            }}
            onCommit={commit}
          />
          <SliderField
            label={t("props.lineHeight")}
            value={lineHeight / 100}
            min={0.6}
            max={2.5}
            step={0.05}
            decimals={2}
            testid="lineheight-input"
            onChange={(v) => {
              setLineHeight(Math.round(v * 100));
              editor?.changeLineHeight(v);
            }}
            onCommit={commit}
          />
          {/* AA / aa / Aa (aa e Aa: richiesta Marco 18/7) */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 font-mono"
              title={t("toolbar.uppercase")}
              data-testid="case-upper"
              onClick={() => editor?.toggleUppercase()}
            >
              AA
            </Button>
            <Button
              variant="outline"
              className="flex-1 font-mono"
              title={t("toolbar.lowercase")}
              data-testid="case-lower"
              onClick={() => editor?.changeTextCase("lower")}
            >
              aa
            </Button>
            <Button
              variant="outline"
              className="flex-1 font-mono"
              title={t("toolbar.titlecase")}
              data-testid="case-title"
              onClick={() => editor?.changeTextCase("title")}
            >
              Aa
            </Button>
          </div>
        </Section>
      )}
    </Gruppo>
  );
};
