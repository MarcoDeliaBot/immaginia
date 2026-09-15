"use client";

import { fabric } from "fabric";
import { useState } from "react";
import { Layers, Palette, PenTool, Sparkles, SquareSplitHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isText } from "@/features/editor/components/properties/property-labels";
import type { RigaEditabile } from "@/features/editor/utils/slide-editabile";
import {
  Gruppo,
  PropertySection as Section,
} from "@/features/editor/components/properties/property-sections";
import type { ActiveTool } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";
import { postaAi } from "@/features/ai/ingresso";

// ──────────────────────────────────────────────────────────────────────────
// AIUTO DALL'AI — riscrivi e traduci sul testo; rimuovi sfondo, ingrandisci,
// leggi il testo e Livelli Magici sulle immagini.
//
// ⚠️ E' L'UNICO DEI QUATTRO GRUPPI CHE PUO' ESSERE VUOTO. Su un video, su un
// gruppo, su una selezione multipla e su una forma qui sotto non c'e' niente
// — e allora il titolo NON compare affatto. Un titolo con niente sotto e'
// peggio di nessun titolo: promette un comando che non esiste.
//
// I gestori restano tutti in `properties-panel.tsx`, dove hanno sempre
// abitato: qui arrivano gia' fatti. Delle due mutazioni dell'AI passa il
// solo `isPending`, perche' e' l'unica cosa che questa schermata guarda.
// ──────────────────────────────────────────────────────────────────────────
export const GruppoAiutoAi = ({
  selected,
  onChangeActiveTool,
  rewritePending,
  translatePending,
  lang,
  setLang,
  aiMsg,
  onRewrite,
  onTranslate,
  upscaling,
  upMsg,
  onUpscale,
  onUpscaleFattore,
  vectorizzando,
  vecMsg,
  onVectorizza,
  presetVectorizza,
  onPresetVectorizza,
  paletteColori,
  paletteNota,
  onPaletteImmagine,
  paletteNelBrandKit,
  ocrBusy,
  ocrMsg,
  onOcr,
  diapBusy,
  diapRighe,
  diapMsg,
  onDiapositiva,
  onConfermaDiapositiva,
  onChiudiDiapositiva,
  lmBusy,
  lmMsg,
  onMagicLayers,
}: {
  selected: fabric.Object;
  onChangeActiveTool: (tool: ActiveTool) => void;
  rewritePending: boolean;
  translatePending: boolean;
  lang: string;
  setLang: (v: string) => void;
  aiMsg: string;
  onRewrite: () => void;
  onTranslate: () => void;
  upscaling: boolean;
  upMsg: string | null;
  onUpscale: () => void;
  onUpscaleFattore: (fattore: 2 | 4 | 8) => void;
  vectorizzando: boolean;
  vecMsg: string | null;
  onVectorizza: () => void;
  presetVectorizza: "logo" | "disegno" | "foto";
  onPresetVectorizza: (v: "logo" | "disegno" | "foto") => void;
  paletteColori: string[];
  paletteNota: string | null;
  onPaletteImmagine: () => void;
  paletteNelBrandKit: () => void;
  ocrBusy: boolean;
  ocrMsg: string;
  onOcr: () => void;
  diapBusy: boolean;
  diapRighe: RigaEditabile[] | null;
  diapMsg: string;
  onDiapositiva: () => void;
  onConfermaDiapositiva: () => void;
  onChiudiDiapositiva: () => void;
  lmBusy: boolean;
  lmMsg: string;
  onMagicLayers: () => void;
}) => {
  const { t } = useI18n();
  const testo = isText(selected.type);
  const immagine = selected.type === "image";

  // ── VOCE 60 — VETTORIALE AI: il testo selezionato diventa il prompt di
  // un'illustrazione vettoriale generata (Recraft v3, stile
  // vector_illustration). L'illustrazione entra sul foglio accanto al testo:
  // il testo resta, l'immagine è un oggetto vero e modificabile.
  const [vettorialePending, setVettorialePending] = useState(false);
  const [vettorialeMsg, setVettorialeMsg] = useState<string | null>(null);
  const onVettorialeAi = async () => {
    const box = selected as fabric.Textbox;
    const prompt = (box.text ?? "").trim();
    const tela = box.canvas;
    if (!tela) return;
    if (!prompt) {
      setVettorialeMsg(t("props.vettorialeAi.noText"));
      return;
    }
    setVettorialePending(true);
    setVettorialeMsg(t("props.vettorialeAi.generating"));
    try {
      // VOCE 61-t1: la chiamata passa dal condotto (stessa richiesta, stessa
      // lettura del corpo).
      const esito = await postaAi<{ url?: string; message?: string }>("/api/vettoriale", {
        prompt: prompt.slice(0, 1_000),
      });
      const corpo = esito.stato === "ok" || esito.stato === "guasto" ? esito.corpo : null;
      if (esito.stato !== "ok" || !corpo?.url) throw new Error(corpo?.message ?? "");
      const illustrazione = await new Promise<fabric.Image>((risolta, rifiutata) =>
        fabric.Image.fromURL(
          corpo.url!,
          (img) => ((img.width ?? 0) > 0 ? risolta(img) : rifiutata(new Error("immagine vuota"))),
          { crossOrigin: "anonymous" },
        ),
      );
      const scala = Math.min(1, 480 / Math.max(illustrazione.width ?? 1, 1));
      illustrazione.set({
        left: (box.left ?? 0) + (box.width ?? 0) * (box.scaleX ?? 1) + 24,
        top: box.top ?? 0,
        scaleX: scala,
        scaleY: scala,
      });
      tela.add(illustrazione);
      tela.setActiveObject(illustrazione);
      tela.requestRenderAll();
      setVettorialeMsg(t("props.vettorialeAi.done"));
    } catch {
      setVettorialeMsg(t("props.vettorialeAi.failed"));
    } finally {
      setVettorialePending(false);
    }
  };

  return (
    <Gruppo id="aiutoAi" titolo={t("props.group.aiHelp")} vuoto={!testo && !immagine}>
      {/* ── AI sul testo: riscrivi (#34) + traduci (#29) ── */}
      {testo && (
        <Section id="aiActionsText" title={t("props.aiActions")}>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={rewritePending}
            onClick={onRewrite}
          >
            <Sparkles className="size-4 text-marchio-testo" />
            {rewritePending ? t("props.ai.rewriting") : t("props.ai.rewrite")}
          </Button>
          <div className="flex gap-1.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="h-9 rounded-md border bg-transparent px-2 text-xs flex-1"
            >
              <option value="inglese">{t("props.ai.lang.en")}</option>
              <option value="spagnolo">{t("props.ai.lang.es")}</option>
              <option value="francese">{t("props.ai.lang.fr")}</option>
              <option value="tedesco">{t("props.ai.lang.de")}</option>
              <option value="portoghese">{t("props.ai.lang.pt")}</option>
              <option value="italiano">{t("props.ai.lang.it")}</option>
            </select>
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={translatePending}
              onClick={onTranslate}
            >
              {translatePending ? "…" : t("props.ai.translate")}
            </Button>
          </div>
          {aiMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug">{aiMsg}</p>
          )}
          {/* ── VETTORIALE AI (voce 60): il testo è il prompt. L'illustrazione
              generata entra accanto al testo come oggetto vero. ── */}
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={vettorialePending}
            onClick={() => void onVettorialeAi()}
            data-testid="vettoriale-ai-action"
          >
            <Sparkles className="size-4 text-marchio-testo" />
            {vettorialePending ? t("props.vettorialeAi.generating") : t("props.vettorialeAi.action")}
          </Button>
          {vettorialeMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="vettoriale-ai-msg">
              {vettorialeMsg}
            </p>
          )}
        </Section>
      )}

      {immagine && (
        <Section id="aiActionsImg" title={t("props.aiActions")}>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => onChangeActiveTool("remove-bg")}
          >
            <SquareSplitHorizontal className="size-4 text-marchio-testo" />
            {t("removeBg.action")}
          </Button>
          {/* ── VOCE 246: i tre ingrandimenti, coi TEMPI DETTI PRIMA ──
              Il 2x arriva in secondi; il 4x e l'8x chiedono pazienza e il
              modello (gratuito) si scarica una volta sola. La barra libera
              non esiste: i modelli imparano passi fissi. */}
          <div className="grid grid-cols-3 gap-1.5" data-testid="upscale-fattori">
            {([2, 4, 8] as const).map((fattore) => (
              <Button
                key={fattore}
                variant="outline"
                className="justify-center px-1"
                disabled={upscaling}
                onClick={() => onUpscaleFattore(fattore)}
                data-testid={`upscale-fattore-${fattore}`}
                aria-label={`${t("props.upscale.action")} ${fattore}x`}
              >
                {fattore}×
              </Button>
            ))}
          </div>
          <p className="text-min text-muted-foreground">{t("props.upscale.tempo")}</p>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={upscaling}
            onClick={onUpscale}
          >
            <Sparkles className="size-4 text-marchio-testo" />
            {upscaling ? t("props.upscale.enhancing") : t("props.upscale.action")}
          </Button>
          {upMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug">{upMsg}</p>
          )}
          {/* ── VECTORIZZA (censimento bucket 1): foto → tracciati SVG ──
              Lo stile si sceglie PRIMA: i tre preset sono tre calibrature di
              colori e soglie, e la scelta resta un comando puro (nessuna
              conversione finche' non si preme il pulsante). */}
          <select
            value={presetVectorizza}
            onChange={(e) => onPresetVectorizza(e.target.value as "logo" | "disegno" | "foto")}
            disabled={vectorizzando}
            data-testid="vectorizza-preset"
            className="h-9 rounded-md border bg-transparent px-2 text-xs"
            aria-label={t("props.vectorizza.action")}
          >
            <option value="logo">{t("props.vectorizza.preset.logo")}</option>
            <option value="disegno">{t("props.vectorizza.preset.disegno")}</option>
            <option value="foto">{t("props.vectorizza.preset.foto")}</option>
          </select>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={vectorizzando}
            onClick={onVectorizza}
            data-testid="vectorizza-action"
          >
            <PenTool className="size-4 text-marchio-testo" />
            {vectorizzando ? t("props.vectorizza.busy") : t("props.vectorizza.action")}
          </Button>
          {vecMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="vectorizza-msg">
              {vecMsg}
            </p>
          )}
          {!vecMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug">
              {t("props.vectorizza.desc")}
            </p>
          )}
          {/* ── PALETTE DALL'IMMAGINE (censimento bucket 1) ──
              I dominanti della foto diventano la tavolozza del documento:
              l'applicazione e` la machineria gia` provata di applyDesignPalette. */}
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={onPaletteImmagine}
            data-testid="palette-immagine-action"
          >
            <Palette className="size-4 text-marchio-testo" />
            {t("props.paletteImmagine.action")}
          </Button>
          {paletteColori.length > 0 && (
            <div className="flex flex-wrap gap-1.5" data-testid="palette-immagine-colori">
              {paletteColori.map((c) => (
                <span
                  key={c}
                  title={c}
                  className="size-5 rounded-md border border-black/10"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}
          {paletteNota && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="palette-immagine-nota">
              {paletteNota}
            </p>
          )}
          {paletteColori.length > 0 && (
            <button
              type="button"
              onClick={paletteNelBrandKit}
              data-testid="palette-brand-kit"
              className="text-[12px] underline text-muted-foreground hover:text-foreground"
            >
              Salva nel Brand Kit
            </button>
          )}
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={ocrBusy}
            onClick={onOcr}
            data-testid="ocr-action"
          >
            <SquareSplitHorizontal className="size-4 text-marchio-testo rotate-90" />
            {ocrBusy ? t("props.ocr.busy") : t("props.ocr.action")}
          </Button>
          {ocrMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="ocr-msg">{ocrMsg}</p>
          )}
          {/* ── VOCE 115: la diapositiva torna modificabile ── */}
          {immagine && (
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              disabled={diapBusy}
              onClick={onDiapositiva}
              data-testid="diapositiva-action"
            >
              <PenTool className="size-4 text-marchio-testo" />
              {diapBusy ? t("props.diapositiva.busy") : t("props.diapositiva.action")}
            </Button>
          )}
          {diapMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="diapositiva-msg">{diapMsg}</p>
          )}
          {diapRighe && diapRighe.length > 0 && (
            <div
              className="rounded-lg border p-2.5 space-y-1.5"
              data-testid="diapositiva-anteprima"
            >
              <p className="text-[13px] font-medium text-foreground">
                {t("props.diapositiva.preview", { n: String(diapRighe.length) })}
              </p>
              <ul className="max-h-32 space-y-0.5 overflow-y-auto">
                {diapRighe.map((r, i) => (
                  <li
                    key={i}
                    data-testid="diapositiva-riga"
                    className="truncate text-[12px] text-muted-foreground"
                  >
                    {r.testo}
                  </li>
                ))}
              </ul>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  className="h-8 flex-1"
                  onClick={onConfermaDiapositiva}
                  data-testid="diapositiva-conferma"
                >
                  {t("props.diapositiva.confirm")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8"
                  onClick={onChiudiDiapositiva}
                >
                  {t("common.cancel")}
                </Button>
              </div>
            </div>
          )}
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={lmBusy}
            onClick={onMagicLayers}
            data-testid="magic-layers-action"
          >
            <Layers className="size-4 text-marchio-testo" />
            {lmBusy ? t("props.magicLayers.busy") : t("props.magicLayers.action")}
          </Button>
          {lmMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug" data-testid="lm-msg">{lmMsg}</p>
          )}
          {!lmMsg && (
            <p className="text-[13px] text-muted-foreground leading-snug">
              {t("props.magicLayers.desc")}
            </p>
          )}
        </Section>
      )}
    </Gruppo>
  );
};
