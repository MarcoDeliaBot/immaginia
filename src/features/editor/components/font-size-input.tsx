import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { useI18n } from "@/lib/i18n";

interface FontSizeInputProps {
  value: number;
  onChange: (value: number) => void;
};

// ─────────────────────────────────────────────────────────────────────────────
// UN NUMERO SCRITTO A MANO È FINITO QUANDO LO DICE LA MANO (voce 43, 15/8).
//
// Fino a ieri questa casella chiamava `onChange` a OGNI tasto. Tre conseguenze,
// e nessuna si vedeva provando la funzione che sta a valle:
//  · scrivere «44» erano DUE scelte — 4, poi 44 — quindi due Annulla, con in
//    mezzo un corpo 4 che nessuno aveva chiesto e che l'adattamento si
//    prendeva pure come tetto;
//  · svuotare la casella per riscriverla mandava giù `parseInt("") = NaN`, che
//    arrivava fino al progetto salvato e lì diventava `null`: riaperto, quel
//    progetto ha una scritta senza corpo;
//  · «abc» o «-3» passavano allo stesso modo.
//
// Adesso, mentre si scrive, c'è una **bozza**: è testo, e vive solo qui. Il
// numero esce quando la mano ha finito — Invio, o uscita dal campo — e solo se
// è un numero buono; `Esc` butta via la bozza. Non è un ritardo a tempo: un
// `debounce` avrebbe reso il pannello impreciso senza rendere il gesto uno.
//
// `bozza === null` vuol dire «non sto scrivendo», ed è ciò che tiene la casella
// onesta quando il numero arriva da FUORI — un'altra casella selezionata,
// oppure l'adattamento che ha stretto la scritta: il valore nuovo si vede
// subito e una bozza rimasta a metà non lo copre, né gli si appiccica addosso.
//
// ⚠️ Il «+» e il «−» NON passano dalla bozza: un clic è già un gesto finito, e
// farlo confermare a parte lo renderebbe inutile. Un clic, un passo. Venti
// clic SONO venti gesti: la regola è «un clic, un passo», non «meno passi».
// ─────────────────────────────────────────────────────────────────────────────

/** Il corpo più piccolo che ha senso consegnare. Sotto, non è un corpo. */
const CORPO_MINIMO_PANNELLO = 1;

/**
 * Solo cifre, e almeno 1. Niente `parseInt`: `parseInt("44px")` dà 44 e
 * `parseInt("")` dà `NaN`, cioè accetta quello che non deve e rompe sul vuoto.
 */
const numeroBuono = (testo: string): number | null => {
  const pulito = testo.trim();
  if (!/^\d+$/.test(pulito)) return null;
  const n = Number(pulito);
  return Number.isFinite(n) && n >= CORPO_MINIMO_PANNELLO ? n : null;
};

export const FontSizeInput = ({
  value,
  onChange,
}: FontSizeInputProps) => {

  const { t } = useI18n();  const [bozza, setBozza] = useState<string | null>(null);
  // Il valore visto all'ultimo giro: quando cambia da fuori, la bozza non vale
  // più niente e sparisce. È l'aggiustamento di stato in fase di render, il
  // modo previsto da React per non tenere allineate due verità a mano.
  const [visto, setVisto] = useState(value);
  if (value !== visto) {
    setVisto(value);
    setBozza(null);
  }

  /**
   * Il numero esce di qui, e da nessun'altra parte.
   *
   * ⚠️ Un numero uguale a quello mostrato si consegna LO STESSO: il pannello
   * mostra il corpo che si VEDE, che dopo un adattamento è quello TROVATO, non
   * quello scelto. Chi riscrive a mano il numero che la ricerca aveva già
   * trovato sta fissando un tetto, e zittirlo perché «non è cambiato niente»
   * gli toglierebbe proprio il gesto che stava facendo.
   */
  const conferma = () => {
    if (bozza === null) return;
    const n = numeroBuono(bozza);
    setBozza(null);
    if (n !== null) onChange(n);
  };

  const passo = (delta: number) => {
    setBozza(null);
    const nuovo = Math.max(CORPO_MINIMO_PANNELLO, value + delta);
    // A 1 il «−» non ha più niente da fare: un passo di Annulla che non cambia
    // niente è un passo che l'utente dovrà annullare per sbaglio.
    if (nuovo !== value) onChange(nuovo);
  };

  // LEGENDA GRAFICA (docs/07-brief-design.md §2, «Forme»: angoli arrotondati
  // 10–14px, niente doppioni): UNA pillola sola, un bordo solo. I tre pezzi
  // prima erano tre componenti col bordo loro ciascuno — radii in lotta
  // (rounded-12 contro rounded-none) e doppio bordo alle cuciture: è quello
  // che Marco ha visto e rifiutato. Qui il bordo ce l'ha il contenitore; i
  // pulsanti dentro sono trasparenti e il campo non ha bordo suo. Il colore
  // è quello dei token (text-marchio-testo, hover primary/5), non inventato.
  return (
    <div className="flex h-8 w-[108px] shrink-0 items-center overflow-hidden rounded-12 border-[1.5px] border-border bg-background transition-[border-color] duration-200 ease-out focus-within:border-primary">
      <button
        type="button"
        onClick={() => passo(-1)}
        aria-label={t("a11y.font-size.diminuisci")}
        data-testid="font-size-minus"
        className="flex h-full w-9 shrink-0 items-center justify-center text-marchio-testo transition-colors duration-200 ease-out hover:bg-primary/5 hover:text-primary active:translate-y-px"
      >
        <Minus className="size-4" />
      </button>
      <input
        data-testid="font-size-input"
        inputMode="numeric"
        onChange={(e) => setBozza(e.target.value)}
        onBlur={conferma}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            conferma();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setBozza(null);
          }
        }}
        value={bozza ?? String(value)}
        className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-center text-forte outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => passo(1)}
        aria-label={t("a11y.font-size.aumenta")}
        data-testid="font-size-plus"
        className="flex h-full w-9 shrink-0 items-center justify-center text-marchio-testo transition-colors duration-200 ease-out hover:bg-primary/5 hover:text-primary active:translate-y-px"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
};
