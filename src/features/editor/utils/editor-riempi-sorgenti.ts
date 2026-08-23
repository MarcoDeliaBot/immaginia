// ─────────────────────────────────────────────────────────────────────────────
// DA DOVE ARRIVA LA FOTO CHE ENTRA NELLA FORMA (23/8)
//
// ── IL FATTO MISURATO ──
// «Riempi con immagine…» apriva il selettore file del sistema e basta: una
// strada sola. Chi aveva appena fatto uno screenshot, o aveva gia' la foto sul
// foglio, doveva salvarla su disco per poterla usare. Marco l'ha provato e ha
// detto «non va bene».
//
// Qui stanno le due sorgenti che mancavano — gli **appunti** e le **foto gia'
// nel progetto** — tenute fuori dal menu perche' il menu e' un disegno, non un
// posto dove far vivere della logica che si deve poter provare da sola.
//
// ── ⚠️ GLI APPUNTI SI LEGGONO IN DUE MODI, E UNO SOLO NON BASTA ──
// `navigator.clipboard.read()` esiste (misurato in Chromium: c'e', ed e'
// `read()` non solo `readText()`) ma **vuole un permesso**, e senza permesso
// esce `NotAllowedError: Read permission denied`. Su Firefox e Safari, quando
// c'e', chiede una conferma a mano.
// Dentro un evento `paste` VERO, invece, gli appunti si leggono **senza
// permessi**: e' la scorciatoia onesta. Quindi la voce prova prima la via
// diretta, e se il permesso non c'e' passa all'attesa dell'incolla — che dice
// a schermo che cosa deve premere l'utente, invece di non fare niente.
//
// ── ⚠️ E CTRL+V DA SOLO NON CAMBIA ──
// L'attesa qui sotto e' un interruttore che si accende **solo** quando qualcuno
// sceglie «Dagli appunti» dal menu, dura trenta secondi e si spegne con Esc.
// Fuori da quella finestra `editor.tsx` non la vede nemmeno, e Ctrl+V continua
// a fare quello che ha sempre fatto: aggiungere una foto NUOVA sul foglio.
// Dirottare una scorciatoia che la gente conosce sarebbe stato il modo
// piu' veloce e il piu' sbagliato.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

/** Quante foto del progetto si offrono: un menu non e' una galleria. */
const MAX_FOTO_PROGETTO = 9;

/** Quanto dura l'attesa dell'incolla prima di spegnersi da sola. */
export const DURATA_ATTESA_INCOLLA_MS = 30_000;

/** Una foto gia' presente nel documento, pronta da riusare. */
export interface FotoDelProgetto {
  /** Chiave stabile per React: e' l'indirizzo, che qui e' gia' unico. */
  id: string;
  src: string;
}

/**
 * Le foto che stanno gia' sul foglio, senza doppioni.
 *
 * ⚠️ Guarda anche **dentro i gruppi**: una foto dentro un collage e' una foto
 * che l'utente vede, e non offrirgliela perche' e' annidata sarebbe una
 * distinzione che ha senso solo per il programma.
 */
export const fotoDelProgetto = (
  canvas: fabric.Canvas | undefined,
): FotoDelProgetto[] => {
  if (!canvas) return [];
  const viste = new Set<string>();
  const risultato: FotoDelProgetto[] = [];

  const scendi = (oggetti: fabric.Object[]) => {
    for (const oggetto of oggetti) {
      if (risultato.length >= MAX_FOTO_PROGETTO) return;
      const nome = (oggetto as { name?: string }).name;
      if (nome === "clip" || (oggetto as { isGuide?: boolean }).isGuide) continue;
      if (oggetto.type === "image") {
        const src = (oggetto as fabric.Image).getSrc?.();
        if (src && !viste.has(src)) {
          viste.add(src);
          risultato.push({ id: src, src });
        }
        continue;
      }
      const figli = (oggetto as { _objects?: fabric.Object[] })._objects;
      if (figli?.length) scendi(figli);
    }
  };

  scendi(canvas.getObjects());
  return risultato;
};

/**
 * Vero se questo browser puo' **provare** a leggere gli appunti da solo.
 *
 * ⚠️ E' una domanda sulla CAPACITA', non sul permesso: `read()` puo' esserci
 * ed essere negata al momento del clic. Per questo chi la usa deve avere
 * comunque una seconda strada — e' l'attesa dell'incolla qui sotto.
 */
export const appuntiLeggibili = (): boolean => {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  if (!window.isSecureContext) return false;
  return typeof navigator.clipboard?.read === "function";
};

/**
 * «Premi Ctrl+V» e' un'istruzione eseguibile qui?
 *
 * ⚠️ Su un telefono no: non c'e' una tastiera, e la seconda strada — quella
 * che non chiede permessi — passa da li'. La domanda si fa al puntatore,
 * perche' e' l'unica cosa che il browser dice davvero: grosso e senza
 * passaggio del mouse = dito. Se `matchMedia` non c'e', si risponde di si':
 * meglio una voce in piu' su un browser vecchio che una in meno su tutti.
 */
export const incollaDaTastieraPossibile = (): boolean => {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return true;
  return !window.matchMedia("(pointer: coarse) and (hover: none)").matches;
};

/**
 * La voce «Dagli appunti» va MOSTRATA in questo browser?
 *
 * ⚠️ E' la domanda che decide se il menu ha due sorgenti o tre, e la risposta
 * non e' «c'e' l'API»: e' «esiste almeno una strada che porta a una foto».
 * Sono due, e ne basta una — la lettura diretta, oppure l'incolla vero. Se non
 * c'e' nessuna delle due la voce **non compare**: un pulsante che a volte non
 * fa niente e' peggio di un pulsante che non c'e'.
 */
export const sorgenteAppuntiDisponibile = (): boolean =>
  appuntiLeggibili() || incollaDaTastieraPossibile();

/** Come e' andata la lettura diretta degli appunti. */
export type EsitoAppunti =
  | { esito: "foto"; url: string }
  | { esito: "vuoto" }
  | { esito: "negato" };

const blobInDataUrl = (blob: Blob): Promise<string> =>
  new Promise((risolvi, rifiuta) => {
    const lettore = new FileReader();
    lettore.onload = () => risolvi(String(lettore.result));
    lettore.onerror = () => rifiuta(lettore.error ?? new Error("lettura fallita"));
    lettore.readAsDataURL(blob);
  });

/**
 * Prova a leggere una foto dagli appunti senza passare da un incolla.
 *
 * `negato` vuol dire «il browser non me lo lascia fare»: e' l'unico caso in cui
 * ha senso chiedere all'utente di premere Ctrl+V. `vuoto` invece e' una
 * risposta vera — negli appunti non c'e' una foto — e ripiegare sull'incolla
 * li' significherebbe far aspettare la gente per niente.
 */
export const leggiFotoDagliAppunti = async (): Promise<EsitoAppunti> => {
  if (!appuntiLeggibili()) return { esito: "negato" };
  let elementi: ClipboardItem[];
  try {
    elementi = await navigator.clipboard.read();
  } catch {
    return { esito: "negato" };
  }
  for (const elemento of elementi) {
    const tipo = elemento.types.find((t) => t.startsWith("image/"));
    if (!tipo) continue;
    try {
      return { esito: "foto", url: await blobInDataUrl(await elemento.getType(tipo)) };
    } catch {
      // un tipo dichiarato che poi non si legge non e' un permesso negato:
      // e' un elemento rotto, e si prova il successivo.
      continue;
    }
  }
  return { esito: "vuoto" };
};

// ── L'ATTESA DELL'INCOLLA ────────────────────────────────────────────────────

/** Che cosa fare quando (o se) l'incolla arriva. */
export interface AttesaIncolla {
  /** E' arrivata una foto: eccola. */
  usa: (url: string) => void;
  /** L'attesa e' finita senza foto, e il motivo si dice all'utente. */
  chiudi: (motivo: "senzaFoto" | "annullata" | "scaduta") => void;
}

let attesa: AttesaIncolla | null = null;
let orologio: ReturnType<typeof setTimeout> | null = null;
let ascoltatoreEsc: ((e: KeyboardEvent) => void) | null = null;

const spegni = () => {
  if (orologio) clearTimeout(orologio);
  orologio = null;
  if (ascoltatoreEsc && typeof window !== "undefined") {
    window.removeEventListener("keydown", ascoltatoreEsc, true);
  }
  ascoltatoreEsc = null;
  const precedente = attesa;
  attesa = null;
  return precedente;
};

/**
 * Accende l'attesa: il prossimo incolla riempie la forma invece di aggiungere
 * una foto nuova. Se ne era gia' accesa un'altra, quella viene annullata —
 * due attese insieme vorrebbero dire che il prossimo Ctrl+V e' un'incognita.
 */
export const attendiIncolla = (
  nuova: AttesaIncolla,
  durataMs = DURATA_ATTESA_INCOLLA_MS,
): void => {
  spegni()?.chiudi("annullata");
  attesa = nuova;
  orologio = setTimeout(() => spegni()?.chiudi("scaduta"), durataMs);
  if (typeof window !== "undefined") {
    ascoltatoreEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") spegni()?.chiudi("annullata");
    };
    // In cattura: la modalita' deve potersi spegnere anche se qualcun altro
    // ferma il tasto lungo la strada.
    window.addEventListener("keydown", ascoltatoreEsc, true);
  }
};

/** C'e' un'attesa accesa? La domanda che si fa `editor.tsx` a ogni incolla. */
export const attesaIncollaInCorso = (): boolean => attesa !== null;

/**
 * Consegna all'attesa quello che l'incolla ha trovato, e la spegne.
 *
 * Torna `false` se non c'era nessuna attesa: cosi' chi chiama sa di dover
 * proseguire con il comportamento normale invece di indovinarlo.
 */
export const consegnaIncolla = (url: string | null): boolean => {
  const corrente = spegni();
  if (!corrente) return false;
  if (url) corrente.usa(url);
  else corrente.chiudi("senzaFoto");
  return true;
};

/** Spegne l'attesa dall'esterno (la forma non e' piu' selezionata, per dire). */
export const annullaAttesaIncolla = (): void => {
  spegni()?.chiudi("annullata");
};
