import { Suspense, lazy, useEffect, useState } from "react";
import { Loader, Pipette } from "lucide-react";

import { colors } from "@/features/editor/catalogs/colors";
import {
  aggiungiRecente,
  leggiRecenti,
} from "@/features/editor/utils/colori-recenti";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";
import { useI18n } from "@/lib/i18n";

// I controlli pesanti (ChromePicker/CirclePicker, react-color + material-colors)
// vivono in una foglia caricata con import() genuino: cosi finiscono in un chunk
// async con chiave propria nel loadable-manifest, FUORI dal peso di apertura
// dell editor. Vedi color-picker-controls.tsx per il perche in dettaglio.
const ColorPickerControls = lazy(() =>
  import("@/features/editor/components/color-picker-controls").then((m) => ({
    default: m.ColorPickerControls,
  })),
);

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
  // Il kit si legge qui e non dai chiamanti: i selettori colore sono cinque
  // (riempimento, contorno, sfondo, testo, ombra) e passarlo a mano da ognuno
  // avrebbe voluto dire cinque occasioni di dimenticarlo. La chiave della
  // richiesta è condivisa, quindi la lettura del database è **una** per
  // sessione, non una per apertura del pannello.
  const brandColors = useBrandColors();
  // I COLORI RECENTI (139): le conferme DISCRETE (pipetta, campioni) passano
  // da «cambia», che li registra. La foglia (Chrome/Circle picker) invece resta
  // su onChange: il suo onChange scatta a ogni trascinamento, non a conferme —
  // registrarlo riempirebbe i recenti di scarti di drag. Limite dichiarato:
  // un hex battuto a mano nel picker non entra nei recenti.
  // La riga si ricalcola al mount e a ogni cambio di valore.
  const [recenti, setRecenti] = useState<string[]>([]);
  useEffect(() => {
    setRecenti(leggiRecenti());
  }, [value]);
  const cambia = (hex: string) => {
    setRecenti(aggiungiRecente(hex));
    onChange(hex);
  };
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
        typeof window !== "undefined" ? window.EyeDropper : undefined;
      if (EyeDropperCtor) {
        const result = await new EyeDropperCtor().open();
        if (result?.sRGBHex) cambia(result.sRGBHex);
        return;
      }
      if (onPickFromCanvas) {
        const hex = await onPickFromCanvas();
        if (hex) cambia(hex);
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
          className="w-full h-10 rounded-lg border bg-card flex items-center justify-center gap-2 text-[14px] font-medium text-foreground hover:border-primary/50 hover:bg-muted transition"
          title={t("editor.eyedropper")}
        >
          <Pipette className="size-4" />
          {t("editor.eyedropper")}
        </button>
      )}
      {/* I COLORI DEL BRAND (28/7, blocco 1c). Stanno SOPRA quelli del
          progetto, ed è l'unico ordine che ha senso: i colori del progetto
          dicono «che cosa ho usato qui», quelli del brand «che cosa devo
          usare». Quando si apre il selettore per scegliere un colore, la
          seconda domanda viene prima.
          Senza questa fila il Brand Kit sarebbe un modulo che si compila e non
          si rilegge mai: la pagina lo raccoglie, questo lo restituisce nel
          punto in cui serve. */}
      {brandColors.length > 0 && (
        <div data-testid="brand-colors-picker">
          <p className="mb-1.5 text-[13px] font-medium text-muted-foreground">
            {t("color.brandColors")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {brandColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => cambia(c)}
                title={c}
                aria-label={c}
                data-brand-color={c}
                className="size-6 rounded-full border border-black/10 shadow-sm transition hover:scale-110"
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}
      {/* Colori del progetto (Marco 23/7): lo "stile" del disegno — i colori
          già usati, proposti in cima per riusarli con un clic. */}
      {projectColors && projectColors.length > 0 && (
        <div data-testid="project-colors">
          <p className="mb-1.5 text-[13px] font-medium text-muted-foreground">
            {t("color.projectColors")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {projectColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => cambia(c)}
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
      {/* I COLORI RECENTI (139): gli ultimi 8 confermati, in testa il più
          recente. La metà «documento» sta sopra: è la riga projectColors. */}
      {recenti.length > 0 && (
        <div data-testid="recent-colors">
          <p className="mb-1.5 text-[13px] font-medium text-muted-foreground">
            {t("colori.recenti")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {recenti.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => cambia(c)}
                title={c}
                aria-label={c}
                data-recent-color={c}
                className="size-6 rounded-full border border-black/10 shadow-sm transition hover:scale-110"
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      )}
      {/* I due controlli pesanti arrivano differiti. Il guscio di attesa e
          annunciabile (role="status") e dice la verita con common.loading:
          niente pannello muto mentre il chunk async carica. */}
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="grid min-h-[220px] place-items-center rounded-lg border"
          >
            <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Loader className="size-4 animate-spin" aria-hidden />
              {t("common.loading")}
            </span>
          </div>
        }
      >
        <ColorPickerControls value={value} onChange={onChange} colors={colors} />
      </Suspense>
    </div>
  );
};
