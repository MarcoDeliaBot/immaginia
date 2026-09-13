"use client";

// ─────────────────────────────────────────────────────────────────────────────
// REEL AUTOMATICO (voce 4 — incarico 339).
//
// Il generatore PROPONE, non impone: lo storyboard si vede SCENA PER SCENA e
// ogni durata e ogni testo si cambiano prima che una clip esista. La cottura
// resta il flusso di sempre (esporta nel formato scelto); qui si decide solo
// cosa entra nel montaggio, e il formato va già sul verticale 9:16.
//
// Le regole del ritmo stanno in `regole-ritmo.ts`, la conversione a parametri
// della timeline in `generatore-reel.ts`: qui c'è l'interfaccia e i due lavori
// che spettano a chi possiede i byte — dipingere i fondi e leggere le misure
// delle foto.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Clapperboard, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import {
  storyboardDaFoto,
  storyboardDaTesto,
  type ScenaReel,
  type StoryboardReel,
} from "./regole-ritmo";

/** Il fondo di una scena da testo: il canvas nasce GIÀ 9:16, così il rapporto
 *  del ritaglio del generatore combacia senza una conversione. */
export const dipingiFondoReel = async (
  fondo: { da: string; a: string },
  nome = "reel-scena",
): Promise<{ file: File; thumb: string }> => {
  const W = 1080;
  const H = 1920;
  const tela = document.createElement("canvas");
  tela.width = W;
  tela.height = H;
  const ctx = tela.getContext("2d") as CanvasRenderingContext2D;
  const gradiente = ctx.createLinearGradient(0, 0, 0, H);
  gradiente.addColorStop(0, fondo.da);
  gradiente.addColorStop(1, fondo.a);
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, W, H);
  const blob = await new Promise<Blob | null>((risolvi) =>
    tela.toBlob(risolvi, "image/png"),
  );
  if (!blob) throw new Error("fondo non dipinto");
  const mini = document.createElement("canvas");
  mini.width = 216;
  mini.height = 384;
  mini.getContext("2d")?.drawImage(tela, 0, 0, 216, 384);
  return {
    file: new File([blob], `${nome}.png`, { type: "image/png" }),
    thumb: mini.toDataURL("image/png"),
  };
};

/** Larghezza e altezza di una foto, lette dal browser: servono alle regole
 *  del movimento, che devono ritagliare col rapporto del fotogramma. */
export const misureImmagine = (
  file: File,
): Promise<{ w: number; h: number }> =>
  new Promise((risolvi) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      risolvi({ w: img.naturalWidth || 1080, h: img.naturalHeight || 1920 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      risolvi({ w: 1080, h: 1920 });
    };
    img.src = url;
  });

/** La miniatura di una foto, come le fa il pannello media. */
export const miniaturaDa = (
  file: File,
): Promise<string | null> =>
  new Promise((risolvi) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const mini = document.createElement("canvas");
      const scala = Math.min(1, 216 / (img.naturalWidth || 1));
      mini.width = Math.max(1, Math.round((img.naturalWidth || 216) * scala));
      mini.height = Math.max(1, Math.round((img.naturalHeight || 384) * scala));
      mini.getContext("2d")?.drawImage(img, 0, 0, mini.width, mini.height);
      URL.revokeObjectURL(url);
      risolvi(mini.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      risolvi(null);
    };
    img.src = url;
  });

export interface ReelDialogProps {
  aperto: boolean;
  onChiudi: () => void;
  /** Consegna lo storyboard (già corretto a mano) e le foto scelte, in ordine. */
  onApplica: (storyboard: StoryboardReel, foto: File[]) => void;
}

export const ReelDialog = ({ aperto, onChiudi, onApplica }: ReelDialogProps) => {
  const { t } = useI18n();
  const [scheda, setScheda] = useState<"testo" | "foto">("testo");
  const [testo, setTesto] = useState("");
  const [foto, setFoto] = useState<File[]>([]);
  const [storyboard, setStoryboard] = useState<StoryboardReel | null>(null);

  if (!aperto) return null;

  const genera = () => {
    const sb =
      scheda === "testo" ? storyboardDaTesto(testo) : storyboardDaFoto(foto.length);
    setStoryboard(sb.scene.length ? sb : null);
  };
  const patchScena = (indice: number, patch: Partial<ScenaReel>) => {
    setStoryboard((sb) =>
      sb
        ? {
            ...sb,
            scene: sb.scene.map((s) =>
              s.indice === indice ? { ...s, ...patch } : s,
            ),
          }
        : sb,
    );
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--sovrapposizione)] p-4"
      data-testid="reel-copertura"
    >
      <div
        data-testid="reel-dialog"
        className="max-h-[92vh] w-full max-w-xl overflow-auto rounded-2xl bg-card p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
            <Clapperboard className="size-5 text-marchio-testo" aria-hidden />
            {t("video.reel.titolo")}
          </h3>
          <button
            type="button"
            aria-label={t("video.reel.chiudi")}
            data-testid="reel-chiudi"
            onClick={onChiudi}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 text-min leading-snug text-muted-foreground">
          {t("video.reel.descr")}
        </p>

        <div className="mt-4 flex gap-2">
          {(["testo", "foto"] as const).map((v) => (
            <button
              key={v}
              type="button"
              data-testid={`reel-scheda-${v}`}
              aria-pressed={scheda === v}
              onClick={() => {
                setScheda(v);
                setStoryboard(null);
              }}
              className={`min-h-10 flex-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition ${
                scheda === v
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-foreground hover:border-primary/50"
              }`}
            >
              {t(`video.reel.${v}`)}
            </button>
          ))}
        </div>

        {scheda === "testo" ? (
          <textarea
            data-testid="reel-testo"
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            rows={5}
            className="mt-3 w-full rounded-lg border bg-background p-2 text-[13px] leading-5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        ) : (
          <input
            data-testid="reel-foto"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFoto(Array.from(e.target.files ?? []))}
            className="mt-3 w-full rounded-lg border bg-background p-2 text-[13px] text-foreground"
          />
        )}

        <Button
          type="button"
          data-testid="reel-genera"
          className="mt-3 w-full"
          onClick={genera}
          disabled={scheda === "testo" ? !testo.trim() : foto.length === 0}
        >
          {t("video.reel.genera")}
        </Button>

        {scheda === "testo" && !testo.trim() && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            {t("video.reel.vuoto")}
          </p>
        )}

        {storyboard && (
          <div data-testid="reel-storyboard" className="mt-4 space-y-2">
            {storyboard.scene.map((scena, i) => (
              <div
                key={scena.indice}
                className="flex items-center gap-2 rounded-lg border border-border/70 p-2"
              >
                <span className="shrink-0 text-[12px] text-muted-foreground">
                  {t("video.reel.scena")} {i + 1}
                </span>
                {scena.testo !== null ? (
                  <input
                    data-testid={`reel-testo-${i}`}
                    className="min-w-0 flex-1 rounded border bg-background px-2 py-1 text-[13px] text-foreground"
                    value={scena.testo}
                    onChange={(e) =>
                      patchScena(scena.indice, { testo: e.target.value })
                    }
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">
                    {foto[i]?.name ?? `foto ${i + 1}`}
                  </span>
                )}
                <label className="flex shrink-0 items-center gap-1 text-[12px] text-muted-foreground">
                  {t("video.reel.durata")}
                  <input
                    data-testid={`reel-durata-${i}`}
                    type="number"
                    min={0.5}
                    step={0.1}
                    className="w-16 rounded border bg-background px-1 py-1 text-[13px] text-foreground"
                    value={scena.durata}
                    onChange={(e) =>
                      patchScena(scena.indice, {
                        durata: Math.max(0.5, Number(e.target.value) || 0),
                      })
                    }
                  />
                </label>
              </div>
            ))}
            <Button
              type="button"
              data-testid="reel-crea"
              className="w-full"
              onClick={() => onApplica(storyboard, foto)}
            >
              {t("video.reel.crea")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
