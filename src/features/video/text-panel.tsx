"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO PROPRIETÀ DEL TESTO (28/7).
//
// Usa i componenti che il resto di Immaginia usa già — `Button`, `Input`,
// `Slider` di `components/ui` — e i colori del tema (`primary`, `muted`,
// `border`), non tinte scritte a mano. La pagina Video aveva un lilla
// `#F6F4FF` e un viola `#7C3AED` cablati nel file: è uno dei motivi per cui
// sembrava un'applicazione incollata al sito invece che una sua sezione.
//
// I controlli sono alti 44px e i testi non scendono sotto i 13px, come impone
// la regola 4 di CLAUDE.md: «testi UI GRANDI e leggibili».
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Loader2, Trash2, Type, Volume2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { messaggioMuro } from "@/features/ai/quota";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TextAlign, TextAnimation, TextOverlay } from "./types";

const CAMPI = "text-min font-medium text-muted-foreground";

const COLORI = ["#ffffff", "#000000", "#FDE047", "#F97316", "#EF4444", "#22C55E", "#3B82F6"];

interface Props {
  overlay: TextOverlay;
  duration: number;
  onChange: (patch: Partial<TextOverlay>, coalesce?: boolean) => void;
  onDelete: () => void;
  /** VOCE 338 — il WAV della voce entra come traccia audio: il genitore
      usa il suo carico di musica (deposito + object URL), qui arriva il file. */
  onVoceFile?: (file: File) => void;
}

export const VideoTextPanel = ({ overlay, duration, onChange, onDelete, onVoceFile }: Props) => {
  const { t, lang } = useI18n();
  const allinea: { id: TextAlign; label: string }[] = [
    { id: "left", label: t("video.textAlignLeft") },
    { id: "center", label: t("video.textAlignCenter") },
    { id: "right", label: t("video.textAlignRight") },
  ];
  // ── VOCE 338 — LEGGI AD ALTA VOCE: il testo del pannello diventa una
  // traccia audio via /api/voce (Kokoro italiano). La rotta risponde con i
  // byte WAV nel corpo: niente URL di terzi. Oltre 2.000 caratteri la rotta
  // rifiuterebbe: il comando lo dice PRIMA, col numero.
  const [voceScelta, setVoceScelta] = useState<"if_sara" | "im_nicola">("if_sara");
  const [voceBusy, setVoceBusy] = useState(false);
  const [voceMsg, setVoceMsg] = useState<string | null>(null);

  const leggiVoce = async () => {
    const testo = overlay.text.trim();
    if (!testo) {
      setVoceMsg(t("video.voce.noText"));
      return;
    }
    if (testo.length > 2_000) {
      setVoceMsg(t("video.voce.troppoLungo", { n: testo.length }));
      return;
    }
    setVoceBusy(true);
    setVoceMsg(null);
    try {
      const risposta = await fetch("/api/voce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testo, voce: voceScelta }),
      });
      if (!risposta.ok) {
        const corpo = (await risposta.json().catch(() => null)) as
          | { error?: string; message?: string }
          | null;
        // Il muro quota parla la lingua di chi guarda (voce 162 tranche 2):
        // il 429 porta finestra e sbloccaAlle, qui diventano frase tradotta.
        const muro = messaggioMuro((corpo ?? {}) as Record<string, unknown>);
        if (muro) {
          const istante = Date.parse(String(muro.params.quando ?? ""));
          const quando = Number.isNaN(istante)
            ? String(muro.params.quando ?? "")
            : new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(istante));
          setVoceMsg(t(muro.chiave as TranslationKey, { usate: Number(muro.params.usate), quota: Number(muro.params.quota), quando }));
          return;
        }
        const motivo = corpo?.message ?? corpo?.error ?? "";
        const noto: Record<string, string> = {
          "premium-required": t("video.voce.pro"),
          "audio-troppo-grande": t("video.voce.audioGrande"),
        };
        setVoceMsg(noto[motivo] ?? t("video.voce.fallita"));
        return;
      }
      const wav = await risposta.blob();
      const file = new File([wav], `voce-${voceScelta}.wav`, { type: "audio/wav" });
      onVoceFile?.(file);
      setVoceMsg(t("video.voce.ok"));
    } catch {
      setVoceMsg(t("video.voce.fallita"));
    } finally {
      setVoceBusy(false);
    }
  };

  const animazioni: { id: TextAnimation; label: string }[] = [
    { id: "none", label: t("video.textAnimNone") },
    { id: "fade", label: t("video.textAnimFade") },
    { id: "rise", label: t("video.textAnimRise") },
    { id: "pop", label: t("video.textAnimPop") },
  ];

  return (
    <div data-testid="video-text-panel" className="space-y-4 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
          <Type className="size-4 text-marchio-testo" />
          {t("video.textPanelTitle")}
        </h3>
        <Button
          size="icon"
          variant="ghost"
          data-testid="video-text-delete"
          aria-label={t("video.textDelete")}
          onClick={onDelete}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="space-y-1.5">
        <label className={CAMPI} htmlFor="vt-content">
          {t("video.textContent")}
        </label>
        <Input
          id="vt-content"
          data-testid="video-text-content"
          value={overlay.text}
          onChange={(e) => onChange({ text: e.target.value })}
          className="h-11 text-[14px]"
        />
      </div>

      {/* ── VOCE 338 — LEGGI AD ALTA VOCE: il testo diventa traccia audio.
          La scelta della voce sta in un tirato; l'attesa e gli errori della
          rotta si raccontano qui, con le parole della rotta. ── */}
      <div className="space-y-1.5" data-testid="video-voce">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-1.5">
          <label className={CAMPI} htmlFor="video-voce-scelta">
            {t("video.voce.voice")}
            <select
              id="video-voce-scelta"
              data-testid="video-voce-scelta"
              value={voceScelta}
              onChange={(e) => setVoceScelta(e.target.value as typeof voceScelta)}
              className="mt-1 h-11 w-full rounded-lg border bg-transparent px-2 text-[14px]"
            >
              <option value="if_sara">Sara</option>
              <option value="im_nicola">Nicola</option>
            </select>
          </label>
        </div>
        <Button
          variant="outline"
          className="w-full justify-start gap-2"
          disabled={voceBusy}
          onClick={() => void leggiVoce()}
          data-testid="video-voce-leggi"
        >
          {voceBusy ? (
            <Loader2 className="size-4 animate-spin text-marchio-testo" />
          ) : (
            <Volume2 className="size-4 text-marchio-testo" />
          )}
          {voceBusy ? t("video.voce.generating") : t("video.voce.action")}
        </Button>
        {voceMsg && (
          <p className="text-[13px] leading-snug text-muted-foreground" data-testid="video-voce-msg">
            {voceMsg}
          </p>
        )}
      </div>

      {/* La posizione si legge anche in numeri: trascinare è comodo, ma
          allineare due titoli allo stesso punto col mouse non si puo' fare. */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-x">
            {t("video.textHorizontal")}
          </label>
          <input
            id="vt-x"
            type="range"
            data-testid="video-text-x"
            min={0}
            max={1}
            step={0.005}
            value={overlay.x}
            onChange={(e) => onChange({ x: parseFloat(e.target.value) }, true)}
            className="h-11 w-full accent-primary"
          />
        </div>
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-y">
            {t("video.textVertical")}
          </label>
          <input
            id="vt-y"
            type="range"
            data-testid="video-text-y"
            min={0}
            max={1}
            step={0.005}
            value={overlay.y}
            onChange={(e) => onChange({ y: parseFloat(e.target.value) }, true)}
            className="h-11 w-full accent-primary"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textColor")}</span>
        <div className="flex flex-wrap gap-1.5">
          {COLORI.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colore ${c}`}
              data-testid={`video-text-color-${c.replace("#", "")}`}
              onClick={() => onChange({ color: c })}
              className={cn(
                "size-8 rounded-lg border-2 transition",
                overlay.color.toLowerCase() === c.toLowerCase()
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-border hover:border-border",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={CAMPI} htmlFor="vt-size">
          {t("video.textSize")}
        </label>
        <input
          id="vt-size"
          type="range"
          data-testid="video-text-size"
          min={0.03}
          max={0.2}
          step={0.005}
          value={overlay.fontSize}
          onChange={(e) => onChange({ fontSize: parseFloat(e.target.value) }, true)}
          className="h-11 w-full accent-primary"
        />
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textAlign")}</span>
        <div className="flex gap-1.5">
          {allinea.map((a) => (
            <button
              key={a.id}
              type="button"
              data-testid={`video-text-align-${a.id}`}
              onClick={() => onChange({ align: a.id })}
              className={cn(
                "h-10 flex-1 rounded-lg border text-[13px] font-medium transition",
                overlay.align === a.id
                  ? "border-primary bg-primary/5 text-marchio-testo"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textAnim")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {animazioni.map((a) => (
            <button
              key={a.id}
              type="button"
              data-testid={`video-text-anim-${a.id}`}
              onClick={() => onChange({ animation: a.id })}
              className={cn(
                "h-10 rounded-lg border text-[13px] font-medium transition",
                overlay.animation === a.id
                  ? "border-primary bg-primary/5 text-marchio-testo"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-start">
            {t("video.textFrom")}
          </label>
          <Input
            id="vt-start"
            type="number"
            data-testid="video-text-start"
            min={0}
            step={0.1}
            value={overlay.start}
            onChange={(e) =>
              onChange({ start: Math.max(0, parseFloat(e.target.value) || 0) })
            }
            className="h-11 text-[14px]"
          />
        </div>
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-end">
            {t("video.textTo")}
          </label>
          <Input
            id="vt-end"
            type="number"
            data-testid="video-text-end"
            min={0.1}
            step={0.1}
            value={overlay.end}
            onChange={(e) =>
              onChange({
                end: Math.max(overlay.start + 0.1, parseFloat(e.target.value) || 0),
              })
            }
            className="h-11 text-[14px]"
          />
        </div>
      </div>

      <label className="flex h-11 cursor-pointer items-center gap-2 text-min text-muted-foreground">
        <input
          type="checkbox"
          data-testid="video-text-outline"
          checked={overlay.outline}
          onChange={(e) => onChange({ outline: e.target.checked })}
          className="size-4 accent-primary"
        />
        {t("video.textOutline")}
      </label>

      <p className="text-min leading-4 text-muted-foreground">
        {t("video.textHint")}
        {duration > 0 && overlay.end > duration && (
          <span className="mt-1 block text-amber-600">
            {t("video.textPastEnd")}
          </span>
        )}
      </p>
    </div>
  );
};
