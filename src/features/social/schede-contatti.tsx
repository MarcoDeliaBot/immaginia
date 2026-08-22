"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «RICEVUTE» E «INVIATE» — una barra di schede vera (voce 36, 15/8).
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// Le due schede erano definite dentro `app/contatti/page.tsx`, in una funzione
// annidata nel componente della pagina. Funzionava, ma erano due `<button>` con
// un attributo `data-attiva`: quale delle due fosse aperta si capiva SOLO dal
// colore. Chi non vede il gradiente non aveva modo di saperlo — `data-attiva`
// serviva alle prove, non alle persone, e le tecnologie assistive non lo
// leggono.
//
// Portarle fuori non è ordine per l'ordine: dentro una funzione annidata il
// componente non si può importare, quindi non si può rendere in una prova. Da
// qui invece si rende davvero, e gli attributi che escono si leggono.
//
// ── CHE COSA SERVE PERCHÉ SIANO SCHEDE E NON DUE BOTTONI ──
//  · `role="tablist"` intorno, `role="tab"` su ognuna;
//  · `aria-selected`, che è l'unica cosa che dice quale è aperta a chi non
//    guarda i colori;
//  · `aria-controls` verso il pannello, e un `id` per farsi nominare da lui;
//  · il FUOCO MOBILE: nella sequenza di Tab la barra è UNA fermata sola
//    (`tabIndex` 0 sull'attiva, -1 sulle altre) e fra le schede ci si sposta
//    con le frecce. Due bottoni normali facevano il contrario: due fermate di
//    Tab e le frecce che non facevano niente.
//
// ⚠️ La tastiera sta in `prossimaScheda`, che è una funzione pura: è lì che si
// prova, senza DOM e senza browser. Il componente non deve contenere altra
// logica di tastiera oltre a chiamarla.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useRef, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export const SCHEDE_CONTATTI = ["ricevute", "inviate"] as const;

export type ValoreScheda = (typeof SCHEDE_CONTATTI)[number];

/** L'id del pannello che una scheda comanda, e che il pannello si mette addosso. */
export const idPannello = (valore: ValoreScheda) => `pannello-contatti-${valore}`;

/** L'id della scheda, che il pannello nomina con `aria-labelledby`. */
export const idScheda = (valore: ValoreScheda) => `scheda-contatti-${valore}`;

/**
 * Dove va il fuoco quando si preme un tasto dentro la barra.
 *
 * ⚠️ Restituisce `null` per tutto quello che non è suo — Tab, Invio, le
 * lettere. Una barra di schede che intercetta Tab imprigiona chi naviga da
 * tastiera, e una che intercetta le lettere rompe la scrittura.
 *
 * Le frecce GIRANO (dall'ultima si torna alla prima) perché è quello che fa una
 * barra di schede: il giro è il modo di dire «siamo in un gruppo chiuso».
 */
export const prossimaScheda = (
  tasto: string,
  corrente: number,
  totale: number,
): number | null => {
  if (totale <= 0) return null;
  switch (tasto) {
    case "ArrowRight":
      return (corrente + 1) % totale;
    case "ArrowLeft":
      return (corrente - 1 + totale) % totale;
    case "Home":
      return 0;
    case "End":
      return totale - 1;
    default:
      return null;
  }
};

export const SchedeContatti = ({
  attiva,
  onCambia,
  conteggi,
  etichette,
}: {
  attiva: ValoreScheda;
  onCambia: (valore: ValoreScheda) => void;
  conteggi: Record<ValoreScheda, number>;
  etichette: Record<ValoreScheda, string>;
}) => {
  const bottoni = useRef<(HTMLButtonElement | null)[]>([]);

  const tasti = useCallback(
    (evento: KeyboardEvent<HTMLDivElement>) => {
      const corrente = SCHEDE_CONTATTI.indexOf(attiva);
      const prossima = prossimaScheda(evento.key, corrente, SCHEDE_CONTATTI.length);
      if (prossima === null) return;
      evento.preventDefault();
      // Attivazione automatica: nella barra di schede il fuoco e la selezione
      // viaggiano insieme, così una freccia mostra subito quello che nomina.
      onCambia(SCHEDE_CONTATTI[prossima]);
      bottoni.current[prossima]?.focus();
    },
    [attiva, onCambia],
  );

  return (
    <div
      role="tablist"
      aria-label={etichette.ricevute + " / " + etichette.inviate}
      onKeyDown={tasti}
      className="mb-4 flex flex-wrap gap-2"
    >
      {SCHEDE_CONTATTI.map((valore, indice) => {
        const selezionata = valore === attiva;
        return (
          <button
            key={valore}
            ref={(elemento) => {
              bottoni.current[indice] = elemento;
            }}
            type="button"
            role="tab"
            id={idScheda(valore)}
            aria-selected={selezionata}
            aria-controls={idPannello(valore)}
            // ⚠️ Il fuoco mobile: una sola fermata di Tab per tutta la barra.
            tabIndex={selezionata ? 0 : -1}
            // Restano per le prove in browser già scritte, che cercano queste
            // due chiavi: si aggiunge l'accessibilità, non si rompe l'esistente.
            data-testid={`tab-${valore}`}
            data-attiva={selezionata ? "1" : "0"}
            onClick={() => onCambia(valore)}
            className={cn(
              "h-11 rounded-full px-5 text-nota font-medium transition",
              selezionata
                ? "grad-magia text-primary-foreground shadow-sm"
                : "border bg-card text-foreground hover:border-primary/40",
            )}
          >
            {etichette[valore]}{" "}
            {conteggi[valore] > 0 && (
              <span className="tabular-nums">({conteggi[valore]})</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
