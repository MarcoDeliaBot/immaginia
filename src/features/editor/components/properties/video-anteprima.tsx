// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA DEL VIDEO SULLA TELA, NEL PANNELLO PROPRIETÀ (voce 159, 17/8).
//
// Sta in un componente suo per due ragioni che si pagano insieme: il
// pannello è al tetto di righe del suo cancello, e questo pezzo porta
// chiavi `video.*` — e chi le usa registra il dizionario del suo gruppo
// (`en-video`), altrimenti la chiave arriva grezza su una superficie che
// non l'ha mai caricato. Anche la dichiarazione dell'export sta qui: nel
// fermo (PNG, PDF) esce il fotogramma visibile, e chi lo guarda deve
// saperlo PRIMA di esportare, non dopo.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

import type { fabric } from "fabric";

import { Button } from "@/components/ui/button";
import { comeVideo } from "@/features/editor/utils/editor-video";
import { t } from "@/lib/i18n";
import { enVideo } from "@/lib/i18n/en-video";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { PropertySection } from "./property-sections";

registraDizionarioExtra(enVideo);

export const VideoAnteprima = ({ selected }: { selected: fabric.Object | undefined }) => {
  const [fermata, setFermata] = useState(false);

  // A ogni cambio di selezione l'etichetta dice la verità del video scelto,
  // non quella del video precedente: il pannello non ridisegna a ogni
  // fotogramma, quindi lo stato segue solo i clic di chi lo preme.
  useEffect(() => {
    setFermata(!comeVideo(selected)?.staGirando());
  }, [selected]);

  const video = comeVideo(selected);
  if (!video) return null;

  return (
    <PropertySection id="video" title={t("layers.type.video")}>
      <Button
        variant="outline"
        className="w-full justify-center gap-2"
        data-testid="video-anteprima"
        onClick={() => {
          if (video.staGirando()) {
            video.pause();
            setFermata(true);
          } else {
            video.play();
            setFermata(false);
          }
        }}
      >
        {fermata ? t("video.playPreview") : t("video.pausePreview")}
      </Button>
      <p className="text-[12px] leading-5 text-muted-foreground">{t("video.exportFrame")}</p>
    </PropertySection>
  );
};
