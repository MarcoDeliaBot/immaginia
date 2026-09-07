"use client";

import Image from "next/image";
import {Sparkles} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

// ─────────────────────────────────────────────────────────────────────────────
// UN TEMPLATE SENZA MINIATURA FACEVA SPARIRE TUTTA LA RIGA (28/7, punto 1f).
//
// `imageSrc` arrivava come `template.thumbnailUrl || ""`, e la stringa vuota
// finiva dentro `next/image`. Il browser tratta `src=""` come «ricarica la
// pagina intera», React fallisce l'idratazione di quel sottoalbero e **l'intera
// sezione template scompare**: non una card rotta — nessuna card, nessun
// titolo, nessun «Vedi tutti i template».
//
// Non era un caso di laboratorio: la miniatura si genera al salvataggio, quindi
// un template appena pubblicato, o uno la cui generazione è fallita, bastava a
// togliere la sezione a **tutti**. In silenzio: nessun errore a schermo, solo
// una riga che non c'è.
//
// Trovato guardando, non da un test: la sezione non era montata nell'anteprima
// di sviluppo, ed è esattamente il motivo per cui il punto 1f esisteva.
// ─────────────────────────────────────────────────────────────────────────────

interface TemplateCardProps {
  /** `null` quando la miniatura non c'è ancora: si disegna un segnaposto. */
  imageSrc: string | null;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  description: string;
  width: number;
  height: number;
  isPro: boolean | null;
};

export const TemplateCard = ({
  imageSrc,
  title,
  onClick,
  disabled,
  description,
  height,
  width,
  isPro
}: TemplateCardProps) => {
  const { t } = useI18n();

  return (
    <button
      // Un appiglio che non dipende da una parola tradotta: il nome del
      // template cambia, questo no (regola del 27/7, ramo rosso).
      data-testid="template-card"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "space-y-2 group text-left transition flex flex-col",
        disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
      )}
    >
      {/* RIQUADRO UNIFORME, RIEMPIMENTO ADATTIVO (28/7, punto 1f).
          Qui c'era `aspectRatio: w/h` insieme a `h-full`, e `h-full` vinceva:
          in una griglia le card si allungano tutte quanto la più alta, quindi
          il riquadro prendeva la forma della storia 9:16 **per ogni formato**.
          Con `object-cover` sopra, un post quadrato e una presentazione
          orizzontale venivano tagliati ai fianchi — misurato: 191×342 per
          tutti e sei, comprese le miniature 1080×1080 e 1920×1080.
          È lo stesso difetto delle anteprime dei progetti («-50%» che si
          leggeva «50%»), e si chiude con la stessa regola già approvata:
          riquadro 4:5 per tutti, i verticali veri riempiono, gli altri si
          vedono interi. */}
      <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-xl border bg-[#f5f6fa]">
        {imageSrc ? (
          <Image
            unoptimized
            fill
            src={imageSrc}
            alt={title}
            className={cn(
              "transition transform group-hover:scale-105",
              // 0,85 è la stessa soglia delle card progetto: dentro un 4:5
              // riempie senza tagliare soltanto ciò che gli somiglia.
              width / height <= 0.85 ? "object-cover" : "object-contain p-2",
            )}
          />
        ) : (
          // Stesso segnaposto delle card progetto: il template resta
          // apribile, che è ciò che conta. Una card senza immagine è un
          // inconveniente; una sezione che sparisce è un pezzo di prodotto
          // che smette di esistere.
          <div
            data-testid="template-thumb-missing"
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-50 to-fuchsia-50"
          >
            <Sparkles className="size-6 text-violet-300" />
          </div>
        )}
        {isPro && (
          <div className="absolute top-2 right-2 h-10 w-10 flex items-center justify-center bg-palcoscenico/50 rounded-full -z[10]">
            <SegnoPro taglia="l" />
          </div>
        )}
        <div className="opacity-0 group-hover:opacity-100 transition absolute inset-0 bg-palcoscenico/50 flex items-center justify-center rounded-xl backdrop-filter backdrop-blur-sm">
          <p className="text-primary-foreground font-medium">
            {t("dash.openInEditor")}
          </p>
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-nota font-semibold leading-tight text-foreground">
          {title}
        </p>
        {/* 13px, non 12: è il minimo della regola permanente sui testi. La
            misura sotto il nome era l'unica riga della Dashboard rimasta
            sotto la soglia — trovata misurando, non guardando. */}
        <p className="text-[13px] text-muted-foreground opacity-0 transition group-hover:opacity-100">
          {description}
        </p>
      </div>
    </button>
  )
}