// ─────────────────────────────────────────────────────────────────────────────
// LA PENNA, CARICATA A RICHIESTA (27/7).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Aggiungendo la penna, il budget «JavaScript iniziale editor» è passato a
// 1 401 429 B contro un tetto di 1 400 000. La regola del progetto non è alzare
// il tetto: è **estrarre**. E qui l'estrazione non è un espediente per far
// tornare un numero — è la cosa giusta a prescindere dal numero.
//
// La geometria delle curve e il disegno delle guide servono a chi **usa** la
// penna. Chi apre l'editor per spostare un testo non ha ragione di scaricarli,
// e oggi li scaricava. Il pannello era già a caricamento differito; il motore
// no, e questo lo rendeva inutile.
//
// ── IL PUNTO DELICATO: I CHIAMANTI NON POSSONO ASPETTARE ──
// `penState()` viene chiamata durante il render di React: non può tornare una
// promessa. E il pannello chiama `penBegin()` e subito dopo `penSubscribe()`,
// quando il modulo potrebbe non essere ancora arrivato — se l'iscrizione si
// perdesse lì, il pannello resterebbe fermo a «0 punti» mentre l'utente
// disegna. Nessun errore, solo un contatore che non si muove.
//
// Quindi: chi si iscrive prima del caricamento viene agganciato appena il
// modulo arriva e subito svegliato, e `penState()` nel frattempo risponde la
// verità — la penna non è attiva e non c'è nessun punto.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

type PenTools = Awaited<
  ReturnType<typeof import("@/features/editor/utils/editor-pen").createPenTools>
>;

type PenStyle = Partial<{ stroke: string; strokeWidth: number; fill: string | null }>;

const SPENTA = { attiva: false, punti: 0, chiuso: false, confermabile: false } as const;

/** Il modulo caricato, legato al canvas: sopravvive alla ricostruzione di `buildEditor`. */
const PONTI = new WeakMap<
  fabric.Canvas,
  { strumenti: PenTools | null; caricamento: Promise<PenTools> | null }
>();

export const createPenBridge = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  // ── LA TRAPPOLA, PAGATA UNA QUARTA VOLTA (27/7) ──
  // La prima versione teneva `strumenti` e `caricamento` in due variabili qui
  // dentro. Sembra il posto naturale. Ma `createPenBridge` viene chiamata da
  // `buildEditor`, che React RICOSTRUISCE a ogni cambio di cronologia: appena
  // si salva, nasce un ponte nuovo con `strumenti` a `null`, e `penState()`
  // comincia a rispondere «penna spenta, zero punti» mentre l'utente sta
  // disegnando. Il pannello si congelava a «Punti posati: 0» e i comandi
  // restavano tutti grigi. Nessun errore, tsc pulito, unitari verdi.
  //
  // Ciò che deve sopravvivere alla ricostruzione sta nella `WeakMap` legata al
  // canvas — che invece è sempre lo stesso.
  const cassetto = PONTI.get(opts.canvas) ?? { strumenti: null, caricamento: null };
  PONTI.set(opts.canvas, cassetto);

  // Una sola volta, anche se `penBegin` e `penSubscribe` arrivano insieme:
  // due `import()` darebbero due `createPenTools`, e con loro due iscrizioni
  // allo stesso stato.
  const carica = (): Promise<PenTools> => {
    cassetto.caricamento ??= import("@/features/editor/utils/editor-pen").then((modulo) => {
      cassetto.strumenti = modulo.createPenTools(opts);
      return cassetto.strumenti;
    });
    return cassetto.caricamento;
  };

  return {
    penBegin: (stile?: PenStyle) => {
      if (cassetto.strumenti) cassetto.strumenti.penBegin(stile);
      else void carica().then((t) => t.penBegin(stile));
    },
    penEnd: () => cassetto.strumenti?.penEnd(),
    penUndoNode: () => cassetto.strumenti?.penUndoNode(),
    penCommit: (): boolean => cassetto.strumenti?.penCommit() ?? false,
    /** Prima del caricamento la verità è questa: penna spenta, nessun punto. */
    penState: () => cassetto.strumenti?.penState() ?? { ...SPENTA },
    penSubscribe: (f: () => void): (() => void) => {
      let disiscrivi: (() => void) | null = null;
      let annullato = false;
      if (cassetto.strumenti) {
        disiscrivi = cassetto.strumenti.penSubscribe(f);
      } else {
        void carica().then((t) => {
          // Il pannello può essersi chiuso mentre il modulo arrivava: iscriverlo
          // adesso vorrebbe dire lasciare in giro un ascoltatore su un
          // componente smontato.
          if (annullato) return;
          disiscrivi = t.penSubscribe(f);
          // E fra la richiesta e l'arrivo può essere già successo qualcosa: una
          // sveglia, o il pannello resterebbe fermo a «0 punti» mentre si
          // disegna. Nessun errore, solo un contatore che non si muove.
          f();
        });
      }
      return () => {
        annullato = true;
        disiscrivi?.();
      };
    },
  };
};
