"use client";

import { useEffect, useState } from "react";
import type { fabric } from "fabric";

import { useI18n } from "@/lib/i18n";
import {
  ascoltaElaborazione,
  chiudiErrore,
  faseVisibile,
  fineElaborazione,
  leggiElaborazione,
  SOGLIA_MOSTRA_MS,
} from "@/features/editor/utils/editor-elaborazione";

// ─────────────────────────────────────────────────────────────────────────────
// IL LIVELLO CHE MOSTRA L'ELABORAZIONE (5/8, voce 55 — chiesta da Marco).
//
// ── PERCHÉ È DOM E NON UN OGGETTO FABRIC ──
// La strada ovvia era disegnare la scansione sul canvas. Tre ragioni contro,
// tutte pagate in passato da questo progetto:
//  · un oggetto sopra la foto **ruba i clic** (26/7, timbro clone: dal secondo
//    clic era LUI l'oggetto attivo e lo strumento non partiva più);
//  · un oggetto sul canvas può finire in un **export** o essere selezionato dal
//    pannello Livelli — cioè comparire in un PNG che qualcuno pubblica;
//  · l'animazione costerebbe JavaScript e cicli di render, e il pacchetto
//    dell'editor ha un tetto che il 5/8 mi ha fermato tre volte in un giorno.
// In DOM non può succedere niente di tutto questo, e l'animazione la fa la CSS.
//
// ── COME SEGUE L'OGGETTO ──
// `obj.getBoundingRect()` dà il rettangolo **a schermo** (Fabric applica già la
// trasformazione della vista). È lo stesso meccanismo della barra flottante, che
// risolve lo stesso problema — un elemento DOM che insegue un oggetto del
// canvas — e riusarlo vuol dire che i due si comportano allo stesso modo.
//
// ── LE DUE SOGLIE NON SONO QUI ──
// Stanno in `editor-elaborazione.ts`, in un posto solo. Qui si legge soltanto
// `faseVisibile()`, che è una funzione pura e si prova senza browser.
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  canvas: fabric.Canvas | null | undefined;
}

interface Riquadro {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const StatoElaborazione = ({ canvas }: Props) => {
  const { t } = useI18n();
  // Un contatore che cambia a ogni evento: fa da sola sveglia sia per lo stato
  // sia per lo scorrere del tempo (le soglie).
  const [tick, setTick] = useState(0);
  const [riquadro, setRiquadro] = useState<Riquadro | null>(null);

  const stato = leggiElaborazione(canvas);

  // ── Sveglia sui cambi di stato ──
  useEffect(() => ascoltaElaborazione(canvas, () => setTick((n) => n + 1)), [canvas]);

  // ── Sveglia sul TEMPO. Senza, un'elaborazione che parte e non emette altri
  //    eventi non supererebbe mai la soglia dei 400 ms: l'effetto non
  //    comparirebbe affatto. Mezzo secondo basta: le soglie sono grossolane per
  //    natura, e un timer più fitto sarebbe lavoro per niente.
  useEffect(() => {
    if (!stato || stato.errore) return;
    const id = setInterval(() => setTick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [stato, tick]);

  // ── Il completamento si ritira da solo ──
  // ⚠️ Nessun timer suo: il tick da mezzo secondo qui sopra continua a girare
  // finché uno stato c'è, e quando la finestra di «completata» è passata lo
  // stato esaurito viene tolto qui. Senza, resterebbe nella `WeakMap` a far
  // ticchettare l'intervallo per sempre.
  useEffect(() => {
    if (!canvas || !stato || stato.completataDa === undefined) return;
    if (faseVisibile(stato, Date.now()) === "niente") fineElaborazione(canvas);
  }, [canvas, stato, tick]);

  // ── Insegue l'oggetto: al render, e a ogni cosa che muove la vista ──
  useEffect(() => {
    if (!canvas || !stato) {
      setRiquadro(null);
      return;
    }
    const misura = () => {
      const r = stato.oggetto.getBoundingRect();
      setRiquadro({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    misura();
    canvas.on("after:render", misura);
    return () => {
      canvas.off("after:render", misura);
    };
  }, [canvas, stato]);

  if (!canvas || !stato || !riquadro) return null;

  const fase = faseVisibile(stato, Date.now());
  if (fase === "niente") return null;


  const stile = {
    left: riquadro.left,
    top: riquadro.top,
    width: riquadro.width,
    height: riquadro.height,
  };

  // ── ERRORE: l'animazione lascia il posto al messaggio e a «Riprova» ──
  if (fase === "errore") {
    return (
      <div data-testid="elaborazione-errore" className="elab-errore" style={stile}>
        <p className="elab-errore-testo">{stato.errore}</p>
        <div className="flex gap-2">
          {stato.riprova && (
            <button
              type="button"
              data-testid="elaborazione-riprova"
              className="elab-riprova"
              onClick={() => {
                const rifai = stato.riprova;
                chiudiErrore(canvas);
                rifai?.();
              }}
            >
              {t("elab.riprova")}
            </button>
          )}
          <button
            type="button"
            data-testid="elaborazione-chiudi"
            className="elab-riprova"
            onClick={() => chiudiErrore(canvas)}
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      // ⚠️ Un `data-testid` diverso per il completamento, e non è pedanteria:
      // le prove che pretendono «a lavoro finito non resta lo strato» devono
      // continuare a vedere sparire lo strato, non trovarne uno che dice
      // «Fatto» e chiamarlo attesa.
      data-testid={fase === "completata" ? "elaborazione-completata" : "elaborazione-strato"}
      data-fase={fase}
      className="elab-strato"
      style={stile}
      // Un lettore di schermo deve sapere che sta succedendo qualcosa: senza,
      // l'attesa è silenziosa esattamente per chi non vede l'animazione. E vale
      // anche per la fine: «completata» è uno dei tre stati, non un dettaglio.
      role="status"
      aria-live="polite"
    >
      {/* Nessuna banda su «completata»: lì non sta più scorrendo niente. */}
      {fase !== "completata" && <span className="elab-scansione" aria-hidden />}
      <span className="elab-messaggio">
        {fase === "completata"
          ? t("draw.done")
          : fase === "rassicura"
            ? t("elab.quasi")
            : t(stato.messaggio)}
      </span>
    </div>
  );
};

/** Quanto aspetta il livello prima di comparire. Esportata per le prove. */
export const ATTESA_PRIMA_DI_MOSTRARE = SOGLIA_MOSTRA_MS;
