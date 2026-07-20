import { useEffect, useState } from "react";
import { ChromePicker, CirclePicker } from "react-color";
import { Pipette } from "lucide-react";

import { colors } from "@/features/editor/types";
import { rgbaObjectToString } from "@/features/editor/utils";
import { useI18n } from "@/lib/i18n";

interface ColorPickerProps {
  value: string;
  onChange: (value: string) => void;
};

export const ColorPicker = ({
  value,
  onChange,
}: ColorPickerProps) => {
  const { t } = useI18n();
  // PIPETTA (richiesta Marco): l'EyeDropper API preleva un colore da QUALSIASI
  // punto dello schermo (canvas incluso). È nativa di Chromium (Chrome/Edge):
  // mostriamo il bottone SOLO dove è supportata (feature-detect dopo il mount,
  // così nessun mismatch di idratazione). Dove manca (Safari/Firefox) sparisce.
  const [eyeSupported, setEyeSupported] = useState(false);
  useEffect(() => {
    setEyeSupported(typeof window !== "undefined" && "EyeDropper" in window);
  }, []);

  const pickWithEyedropper = async () => {
    try {
      const EyeDropperCtor = (window as any).EyeDropper;
      if (!EyeDropperCtor) return;
      const result = await new EyeDropperCtor().open();
      if (result?.sRGBHex) onChange(result.sRGBHex);
    } catch {
      /* annullato con Esc: nessun cambiamento, nessun errore */
    }
  };

  return (
    <div className="w-full space-y-4">
      {eyeSupported && (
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
