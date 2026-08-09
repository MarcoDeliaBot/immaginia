import { fabric } from "fabric";
import { useState } from "react";
import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { NumericField } from "@/features/editor/components/properties/property-sections";
import { siScalaInProporzione } from "@/features/editor/utils/scala-regola";

// ─────────────────────────────────────────────────────────────────────────────
// IL LUCCHETTO FRA LARGHEZZA E ALTEZZA (9/8, Marco)
//
// «dimmi se c'e' un modo senza toccare i pallini bianchi degli angoli per
// ingrandire l'immagine in maniera proporzionale».
//
// I due campi c'erano gia' e NON erano legati: scrivere solo la larghezza
// schiacciava l'immagine esattamente come i pallini centrali. Il lucchetto ce
// l'hanno tutti e due i programmi Adobe — la catenella del pannello Trasforma
// di Illustrator, quella della barra delle opzioni di Photoshop — e da noi
// mancava. E' anche il modo piu' preciso per ingrandire: scrivere «1200» non
// chiede di centrare un puntino da otto pixel col mouse.
//
// ⚠️ Sta in un file suo perche' `properties-panel.tsx` ha un tetto di righe e
// questa consegna l'aveva sfondato (1.168 su 1.108). Il tetto NON e' stato
// alzato: si e' pagato il posto, ed e' anche la casa giusta.
// ─────────────────────────────────────────────────────────────────────────────

export const SizeFields = ({
  selected,
  w,
  h,
  setW,
  setH,
  onRender,
}: {
  selected?: fabric.Object;
  w: string;
  h: string;
  setW: (v: string) => void;
  setH: (v: string) => void;
  onRender: () => void;
}) => {
  const { t } = useI18n();
  // ⚠️ Il predefinito segue la stessa regola delle maniglie — acceso sulle
  // foto, spento su forme e testi — e la dice la STESSA funzione. Due risposte
  // separate alla stessa domanda prima o poi divergono.
  const [legatoUtente, setLegatoUtente] = useState<boolean | null>(null);
  const legato = legatoUtente ?? siScalaInProporzione(selected);

  const applica = () => {
    if (!selected) return;
    const nw = Number(w);
    const nh = Number(h);
    const bw = selected.width ?? 0;
    const bh = selected.height ?? 0;
    if (legato && bw > 0 && bh > 0) {
      // ⚠️ Si guarda quale dei due campi e' stato CAMBIATO, non quale ha ricevuto
      // l'invio: legare sempre l'altezza alla larghezza vorrebbe dire che
      // scrivere un'altezza non serve a niente.
      const laLarghezzaECambiata = nw > 0 && Math.round(selected.getScaledWidth()) !== nw;
      const scala = laLarghezzaECambiata ? nw / bw : nh > 0 ? nh / bh : null;
      if (scala === null) return;
      selected.set({ scaleX: scala, scaleY: scala });
      // i due campi si riallineano subito, cosi' si vede che sono legati
      setW(String(Math.round(bw * scala)));
      setH(String(Math.round(bh * scala)));
      onRender();
      return;
    }
    if (nw > 0 && bw) selected.set({ scaleX: nw / bw });
    if (nh > 0 && bh) selected.set({ scaleY: nh / bh });
    onRender();
  };

  return (
    <>
      <NumericField
        testid="prop-w"
        label={t("props.width.short")}
        value={w}
        onChange={setW}
        onCommit={applica}
      />
      <NumericField
        testid="prop-h"
        label={t("props.height.short")}
        value={h}
        onChange={setH}
        onCommit={applica}
      />
      {/* Largo tutta la riga e alto 44px perche' e' un comando, non una
          decorazione: sul telefono un bersaglio piu' piccolo non si prende.
          ⚠️ Un'icona SOLA, e per giunta il lucchetto che il pacchetto ha gia':
          Adobe qui usa una catenella, ma `Link2` era un modulo nuovo su un
          pacchetto gia' al tetto, e il tetto non si alza. Lo stato lo dicono il
          colore, l'opacita' e `aria-pressed`, non una seconda icona. */}
      <button
        type="button"
        data-testid="props-lock-ratio"
        aria-pressed={legato}
        onClick={() => setLegatoUtente(!legato)}
        className={cn(
          "col-span-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-3 text-[13.5px] transition",
          legato
            ? "border-violet-500 bg-violet-50 text-violet-700 hover:bg-violet-100"
            : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        )}
      >
        <Lock className={cn("size-4", !legato && "opacity-40")} />
        {t("props.lockRatio")}
      </button>
    </>
  );
};
