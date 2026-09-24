"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DEL PHOTOBOOK (voce 136, stadio 2) — IL LIBRO GUARDABILE.
//
// Mostra le pagine impaginate (dalla legge deterministica CON le modifiche
// dell'utente) e i gesti minimi: spostare una foto alla pagina precedente o
// successiva, cambiare il layout di una pagina, annullare l'ultima modifica.
//
// ⚠️ LA VISTA NON CALCOLA NIENTE: legge `libroConSovrascritti` (la legge
// deterministica + le scelte come dato) e emette GESTI (callback). Ogni gesto
// è un passo — chi ospita la vista lo registra nella sua cronologia, e
// «Annulla» torna esattamente allo stato generato perché i gesti sono un
// dato reversibile, non un'incisione.
// ─────────────────────────────────────────────────────────────────────────────

import * as React from "react";

import { useI18n } from "@/lib/i18n";
import { enVideo } from "@/lib/i18n/en-video";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { cn } from "@/lib/utils";
import { COLLAGE_LAYOUTS } from "../editor/utils/collage";
import { libroConSovrascritti, type GestoPhotobook, type SovrascrittiPhotobook } from "./photobook-sovrascritti";
import type { FotoUtente } from "./photobook";

// Verde vero (lettera 461-bis, punto 2): la vista parla col pezzo en-video e
// non lo registrava — l'idioma è quello di properties/video-anteprima.tsx.
registraDizionarioExtra(enVideo);

interface Props {
  foto: readonly FotoUtente[];
  formato: { larghezza: number; altezza: number };
  sovrascritti: SovrascrittiPhotobook;
  /** Un gesto dell'utente: chi ospita lo salva (un gesto = un passo). */
  onGesto: (gesto: GestoPhotobook) => void;
  /** Annulla l'ultimo gesto. */
  onAnnulla: () => void;
}

export const PhotobookVista = ({
  foto,
  formato,
  sovrascritti,
  onGesto,
  onAnnulla,
}: Props) => {
  const { t } = useI18n();
  const pagine = libroConSovrascritti(foto, formato, sovrascritti);

  return (
    <section data-testid="photobook-vista" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-foreground">
          {t("photobook.titolo")}
        </h3>
        <button
          type="button"
          data-testid="photobook-annulla"
          disabled={sovrascritti.gestite.length === 0}
          onClick={onAnnulla}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition",
            sovrascritti.gestite.length === 0
              ? "cursor-not-allowed border-border text-muted-foreground/50"
              : "text-muted-foreground hover:border-primary/50",
          )}
        >
          {t("photobook.annulla")}
        </button>
      </div>

      {pagine.map((pagina) => (
        <article
          key={pagina.numero}
          data-testid={`photobook-pagina-${pagina.numero}`}
          className="rounded-xl border bg-card p-3"
        >
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-foreground">
              {t("photobook.pagina", { n: String(pagina.numero + 1) })}
            </span>
            <button
              type="button"
              data-testid={`photobook-layout-${pagina.numero}`}
              onClick={() => {
                // il gesto minimo di layout: cicla sui layout che accolgono
                // le foto della pagina (la legge «il più piccolo che le
                // accoglie» resta quella del generatore, il ciclo è una scelta)
                const accogliono = layoutsCheAccolgono(pagina.foto.length);
                const attuale = accogliono.findIndex((l) => l.id === pagina.layout.id);
                const prossimo = accogliono[(attuale + 1) % accogliono.length];
                onGesto({ tipo: "layout", pagina: pagina.numero, layoutId: prossimo.id });
              }}
              className="rounded-lg border px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition hover:border-primary/50"
              title={t("photobook.layout")}
            >
              {pagina.layout.label}
            </button>
          </header>

          <div
            className="relative mt-2 overflow-hidden rounded-lg border border-border/60 bg-background"
            style={{ aspectRatio: `${formato.larghezza} / ${formato.altezza}` }}
          >
            {pagina.foto.map((f, indice) => {
              const riquadro = pagina.riquadri[indice];
              return (
                <div
                  key={f.id}
                  data-testid={`photobook-foto-${f.id}`}
                  className="absolute grid place-items-center rounded-md border border-border/40 bg-muted/40 text-[11px] text-muted-foreground"
                  style={
                    riquadro
                      ? {
                          left: riquadro.left,
                          top: riquadro.top,
                          width: riquadro.width,
                          height: riquadro.height,
                        }
                      : undefined
                  }
                >
                  {f.id}
                </div>
              );
            })}
          </div>

          <footer className="mt-2 flex flex-wrap items-center gap-1.5">
            {pagina.foto.map((f) => (
              <span key={f.id} className="inline-flex items-center gap-1">
                {pagina.numero > 0 && (
                  <button
                    type="button"
                    data-testid={`photobook-sposta-${f.id}-indietro`}
                    aria-label={t("photobook.sposta", { id: f.id })}
                    onClick={() =>
                      onGesto({ tipo: "sposta", fotoId: f.id, da: pagina.numero, a: pagina.numero - 1 })
                    }
                    className="rounded-md border px-1.5 py-0.5 text-[12px] text-muted-foreground transition hover:border-primary/50"
                  >
                    ◀ {f.id}
                  </button>
                )}
                {pagina.numero < pagine.length - 1 && (
                  <button
                    type="button"
                    data-testid={`photobook-sposta-${f.id}-avanti`}
                    aria-label={t("photobook.sposta", { id: f.id })}
                    onClick={() =>
                      onGesto({ tipo: "sposta", fotoId: f.id, da: pagina.numero, a: pagina.numero + 1 })
                    }
                    className="rounded-md border px-1.5 py-0.5 text-[12px] text-muted-foreground transition hover:border-primary/50"
                  >
                    {f.id} ▶
                  </button>
                )}
              </span>
            ))}
          </footer>
        </article>
      ))}
    </section>
  );
};

/** I layout che accolgono N foto, dal più piccolo (la legge dello stadio 1). */
const layoutsCheAccolgono = (quante: number) =>
  [...COLLAGE_LAYOUTS].sort((a, b) => a.slots - b.slots).filter((l) => l.slots >= quante);
