import { fabric } from "fabric";

import { inDemo } from "@/features/editor/utils/demo-blocco";
import { useCallback, useRef } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const enliveniSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["enliveniSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.enliveniSenzaCongelare(...a));

interface UseClipboardProps {
  canvas: fabric.Canvas | null;
};

// Marcatore scritto nella clipboard di SISTEMA quando copi dentro l'editor:
// così Ctrl+V sa se incollare l'elemento interno o il contenuto esterno
// (immagine/testo copiati da altre app). Stessa strategia di Canva.
export const INTERNAL_CLIP_MARKER = "__immaginia_clip__";

// ── Clipboard PERSISTENTE cross-project / cross-tab (Marco 23/7) ────────────
// Il vecchio clipboard viveva solo in un `ref` in memoria: copiavi in un
// progetto e in un ALTRO progetto (o in un'altra scheda) non c'era più nulla da
// incollare. Ora, oltre al ref veloce per l'incolla nella stessa sessione,
// serializziamo l'oggetto (con TUTTE le prop custom dell'editor, `JSON_KEYS`)
// in localStorage, che è condiviso tra le schede della stessa origine. Al paste,
// se il ref è vuoto (altro progetto/scheda) reidratiamo da lì con
// `enlivenObjects` — immagini, gruppi, gradienti, effetti e metadati inclusi.
const CLIP_STORAGE_KEY = "__immaginia_clipboard_v1";

export const useClipboard = ({
  canvas
}: UseClipboardProps) => {
  const clipboard = useRef<any>(null);
  // offset progressivo per incolli ripetuti dal clipboard persistente
  const storeOffset = useRef(0);

  // Aggiunge al canvas un oggetto già "vivo" (singolo o activeSelection),
  // spostato di `offset`, e lo seleziona. Logica condivisa dai due percorsi.
  const place = useCallback(
    (obj: any, offset: number) => {
      if (!canvas) return;
      canvas.discardActiveObject();
      obj.set({
        left: (obj.left ?? 0) + offset,
        top: (obj.top ?? 0) + offset,
        evented: true,
      });
      if (obj.type === "activeSelection") {
        obj.canvas = canvas;
        obj.forEachObject((o: any) => canvas.add(o));
        obj.setCoords();
      } else {
        canvas.add(obj);
      }
      canvas.setActiveObject(obj);
      canvas.requestRenderAll();
    },
    [canvas],
  );

  const copy = useCallback(() => {
    const active = canvas?.getActiveObject();
    if (!active) return;

    // ── ⚠️ LO SCATTO SI PRENDE ADESSO, NON DENTRO LA CALLBACK ────────────
    // `clone` è **asincrona**: la callback qui sotto gira più tardi, e in
    // mezzo può succedere di tutto — fra le altre cose lo smontaggio
    // dell'editor, che spegne il blocco della demo. Leggendo `inDemo()`
    // là dentro, una copia partita in demo e clonata dopo la navigazione
    // avrebbe trovato l'interruttore già spento e scritto il disegno in
    // `localStorage`: cioè la demo che persiste, per una manciata di
    // millisecondi di sfasamento e senza che niente lo segnali.
    // La domanda giusta è «da dove è partita questa copia», e la risposta
    // esiste solo qui.
    const copiaDallaDemo = inDemo();

    active.clone((cloned: any) => {
      clipboard.current = cloned;
      // segna la clipboard di sistema: "l'ultima copia è interna"
      navigator.clipboard?.writeText(INTERNAL_CLIP_MARKER).catch(() => {});
      // ── ⚠️ IN DEMO IL COPIA/INCOLLA RESTA, MA SOLO PER QUESTA SESSIONE ──
      // Copiare e incollare dentro il foglio e' uno strumento creativo, e
      // la voce 105 dice che gli strumenti restano tutti usabili: infatti
      // la clipboard in memoria qui sopra non si tocca, e incollare
      // funziona esattamente come prima.
      // Quello che non deve restare e' la copia in `localStorage`: quella
      // sopravvive alla chiusura della scheda ed e' pensata per portare un
      // elemento in un ALTRO progetto — cioe' e' conservazione e uscita
      // insieme, dalla porta piu' defilata che ci sia.
      // ⛔ Il marcatore negli appunti di sistema resta: non e' il disegno,
      // e' la sentinella che dice a `paste` «l'ultima copia e' interna».
      // Toglierlo avrebbe rotto l'incolla, che deve continuare a funzionare.
      if (copiaDallaDemo) return;
      // clipboard persistente cross-project/tab
      try {
        const payload = {
          v: 1,
          ts: Date.now(),
          data: cloned.toObject(JSON_KEYS),
        };
        localStorage.setItem(CLIP_STORAGE_KEY, JSON.stringify(payload));
        storeOffset.current = 0;
      } catch {
        // quota superata / storage assente → resta la sola clipboard in memoria
      }
    }, JSON_KEYS);
  }, [canvas]);

  const paste = useCallback(() => {
    // percorso veloce: copia fatta in QUESTA sessione dell'editor
    if (clipboard.current) {
      clipboard.current.clone((clonedObj: any) => {
        place(clonedObj, 10);
        clipboard.current.top += 10;
        clipboard.current.left += 10;
      }, JSON_KEYS);
      return;
    }

    // ── ⚠️ IN DEMO NON SI LEGGE NEMMENO (voce 105) ────────────────────────
    // Non bastava non SCRIVERE. `__immaginia_clipboard_v1` è condiviso fra
    // le schede della stessa origine e sopravvive alle sessioni: chi aveva
    // usato l'editor da abbonato e poi apriva `/demo` si ritrovava, con un
    // Ctrl+V, un pezzo di un suo progetto vero dentro la prova anonima.
    // È il verso opposto del divieto — non «esce», «entra» — e sarebbe
    // arrivato lo stesso a una conservazione che la demo dichiara di non
    // fare: quell'oggetto è contenuto persistito, e qui dentro non deve
    // esisterne.
    // ⛔ Si esce PRIMA della lettura, non dopo: leggere e poi scartare
    // lascerebbe comunque il disegno di qualcun altro nella memoria di
    // questa pagina.
    // Il copia/incolla dentro la sessione non passa di qui — lo serve il
    // `ref` qui sopra — quindi resta intatto, che è quello che la voce 105
    // pretende dagli strumenti creativi.
    if (inDemo()) return;

    // percorso cross-project / cross-tab: reidrata da localStorage
    let stored: any = null;
    try {
      const raw = localStorage.getItem(CLIP_STORAGE_KEY);
      stored = raw ? JSON.parse(raw) : null;
    } catch {
      stored = null;
    }
    if (!stored || stored.v !== 1 || !stored.data) return;

    void enliveniSenzaCongelare([stored.data])
      .then((objects: any[]) => {
        const obj = objects?.[0];
        if (!obj) return;
        storeOffset.current += 10;
        place(obj, storeOffset.current);
      })
      .catch((e) => console.error("[incolla]", e));
  }, [place]);

  return { copy, paste };
};
