import { useEffect, useState } from "react";
import { ChromePicker, CirclePicker } from "react-color";
import { Pipette } from "lucide-react";

import { colors } from "@/features/editor/types";
import { rgbaObjectToString } from "@/features/editor/utils";
import { useI18n } from "@/lib/i18n";

interface ColorPickerProps {
  value: string;
  onChange: (value: string) => void;
  /** Fallback pipetta "pesca dal canvas" per i browser senza EyeDropper nativa */
  onPickFromCanvas?: () => Promise<string | null>;
  /** Colori davvero usati nel progetto (lo "stile" del disegno) */
  projectColors?: string[];
};

export const ColorPicker = ({
  value,
  onChange,
  onPickFromCanvas,
  projectColors,
}: ColorPickerProps) => {
  const { t } = useI18n();
  // PIPETTA: l'EyeDropper API nativa (Chromium) preleva un colore da QUALSIASI
  // punto dello schermo. Feature-detect dopo il mount (niente mismatch di
  // idratazione). Dove manca (Safari/Firefox) usiamo il FALLBACK "pesca dal
  // canvas" (onPickFromCanvas) se il chiamante lo fornisce. Il bottone compare
  // se c'è ALMENO una delle due strade.
  const [eyeSupported, setEyeSupported] = useState(false);
  useEffect(() => {
    setEyeSupported(typeof window !== "undefined" && "EyeDropper" in window);
  }, []);
  const canEyedrop = eyeSupported || !!onPickFromCanvas;

  const pickWithEyedropper = async () => {
    try {
      // controllo la nativa AL CLIC (client-only, niente stato stantio): se c'è
      // uso quella (preleva da tutto lo schermo), altrimenti il fallback canvas.
      const EyeDropperCtor =
        typeof window !== "undefined" ? (window as any).EyeDropper : undefined;
      if (EyeDropperCtor) {
        const result = await new EyeDropperCtor().open();
        if (result?.sRGBHex) onChange(result.sRGBHex);
        return;
      }
      if (onPickFromCanvas) {
        const hex = await onPickFromCanvas();
        if (hex) onChange(hex);
      }
    } catch {
      /* annullato con Esc: nessun cambiamento, nessun errore */
    }
  };

  return (
    <div className="w-full space-y-4">
      {canEyedrop && (
        <button
          type="button"
          data-testid="eyedropper-btn"
          onClick={pickWithEyedropper}
          className="w-full h-10 rounded-lg border bg-white flex items-center justify-center gap-2 text-[14px] font-medium text-slate-700 hover:border-primary/50 hover:bg-slate-50 transition"
          title={t("editor.eyedropper")}
        >
          <Pipette className="size-4" />
          {t("editor.eyedropper")}
        </button>
      )}
      {/* Colori del progetto (Marco 23/7): lo "stile" del disegno — i colori
          già usati, proposti in cima per riusarli con un clic. */}
      {projectColors && projectColors.length > 0 && (
        <div data-testid="project-colors">
          <p className="mb-1.5 text-[13px] font-medium text-slate-600">
            {t("color.projectColors")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {projectColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                title={c}
                aria-label={c}
                data-project-color={c}
                className="size-6 rounded-full border border-black/10 shadow-sm transition hover:scale-110"
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}
      <ChromePicker
        color={value}
        onChange={(color) => {
          const formattedValue = rgbaObjectToString(color.rgb);
          onChange(formattedValue);
        }}
        className="border rounded-lg"
      />
      <CirclePicker
        color={value}
        colors={colors}
        onChangeComplete={(color) => {
          const formattedValue = rgbaObjectToString(color.rgb);
          onChange(formattedValue);
        }}
      />
    </div>
  );
};
