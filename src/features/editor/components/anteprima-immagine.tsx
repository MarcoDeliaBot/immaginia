"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA MOSTRA L'IMMAGINE INTERA (9/8 — segnalato da Marco)
//
// ── IL DIFETTO ──
// «Rimozione sfondo» disegnava l'anteprima in un riquadro `aspect-square` con
// `object-cover`: un quadrato che RITAGLIA. Con una foto verticale si vedeva la
// fascia centrale e basta — il soggetto poteva essere decapitato e nessuno se ne
// accorgeva. Parole di Marco: «la vedo quadrata, ma l'immagine è rettangolare,
// come puoi vedere la ritaglia, e questo non va bene per chi ci lavora».
//
// ── LA CORREZIONE, E PERCHÉ COSÌ ──
// Il riquadro non ha più una forma sua: la prende dall'immagine. Il contenitore
// si stringe addosso alla foto (`inline-block`), la foto è limitata dai due lati
// (`max-w`/`max-h`) e le proporzioni le tiene il browser. È lo stesso schema che
// il pannello «Gomma magica» usava già da solo: qui diventa un pezzo unico, così
// il prossimo pannello non ha una terza occasione per sbagliare.
//
// In più due cose che servono a chi lavora:
//  · le **misure vere** in pixel scritte sopra l'immagine — un'anteprima senza
//    numero non dice se stai guardando 400 px o 4000;
//  · la **lente**, sempre visibile: porta al visore ingrandibile
//    (`anteprima-grande`), perché a 320 px non si giudica un bordo.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, type ReactNode } from "react";
import { Maximize2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ImgSemplice } from "@/components/img-semplice";
import {
  AnteprimaGrande,
  SCACCHIERA,
} from "@/features/editor/components/anteprima-grande";

interface AnteprimaImmagineProps {
  src: string;
  /** Durante una lavorazione l'immagine si attenua. */
  attenua?: boolean;
  /** Strato di stato (messaggio, rotella): sta sopra, e non ruba i clic. */
  children?: ReactNode;
}

export const AnteprimaImmagine = ({
  src,
  attenua,
  children,
}: AnteprimaImmagineProps) => {
  const { t } = useI18n();
  const [misure, setMisure] = useState<{ l: number; a: number } | null>(null);
  const [grande, setGrande] = useState(false);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        data-testid="anteprima-riquadro"
        className={cn(
          "relative inline-block overflow-hidden rounded-md border bg-[length:8px_8px] transition",
          SCACCHIERA,
          attenua && "opacity-50",
        )}
      >
        <ImgSemplice
          src={src}
          alt={t("common.image")}
          testid="anteprima-foto"
          draggable={false}
          // Le misure arrivano dall'immagine caricata, non da una variabile
          // scritta a mano: sono le uniche che restano vere quando la foto
          // cambia sotto (per esempio dopo lo scontorno).
          onLoad={(e) =>
            setMisure({
              l: e.currentTarget.naturalWidth,
              a: e.currentTarget.naturalHeight,
            })
          }
          className="block max-h-[380px] max-w-[320px] select-none"
        />
        <button
          type="button"
          data-testid="anteprima-ingrandisci"
          aria-label={t("footer.zoomIn")}
          title={t("footer.zoomIn")}
          onClick={() => setGrande(true)}
          // `cursor-zoom-in` su TUTTA l'immagine: la lente in un angolo dice
          // che si può fare, il cursore dice dove — ed è la convenzione che chi
          // lavora con le foto conosce già da altri programmi.
          className="absolute inset-0 flex cursor-zoom-in items-start justify-end p-2 transition hover:bg-foreground/10 focus-visible:bg-foreground/10"
        >
          <span className="rounded-full bg-card/90 p-2 text-foreground shadow-sm">
            <Maximize2 className="size-4" />
          </span>
        </button>
        {children}
      </div>
      {/* Le misure stanno SOTTO, non sopra la foto: un'etichetta appoggiata su
          un angolo nasconde proprio i pixel che questo pannello esiste per far
          vedere — ed era il difetto da cui e' partito tutto. */}
      {misure && (
        <span
          data-testid="anteprima-misure"
          className="text-[13px] tabular-nums text-muted-foreground"
        >
          {misure.l} × {misure.a} px
        </span>
      )}
      {grande && misure && (
        <AnteprimaGrande
          src={src}
          larghezza={misure.l}
          altezza={misure.a}
          onChiudi={() => setGrande(false)}
        />
      )}
    </div>
  );
};
