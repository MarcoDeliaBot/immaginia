import type { fabric } from "fabric";

import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// LO STATO DI ELABORAZIONE SULL'IMMAGINE (5/8, voce 55 — chiesta da Marco).
//
// ── IL PUNTO DI PARTENZA, MISURATO ──
// Prima di questo file l'unico segnale che Immaginia stesse lavorando era uno
// `<Loader className="animate-spin">` **dentro il pulsante**, ripetuto identico
// in dieci pannelli — e «Rimuovi sfondo» attenuava per giunta la MINIATURA
// nella barra laterale, non l'immagine vera. Sul foglio, dove la persona sta
// guardando, non succedeva niente. Marco: «deve essere immediatamente evidente
// che sta lavorando sull'immagine e non si è bloccata».
//
// ── PERCHÉ LO STATO VIVE IN UNA `WeakMap` LEGATA AL CANVAS ──
// ⚠️ Non è una preferenza: è una trappola già pagata con tre consegne (timbro
// clone, 26/7). L'oggetto `editor` viene **ricostruito** a ogni cambio di
// cronologia — `canUndo`/`canRedo` sono fra le dipendenze del suo `useMemo` —
// quindi qualunque variabile dichiarata dentro `buildEditor` **si azzera al
// primo `save()`**. Un'elaborazione che dura secondi attraversa più salvataggi:
// se lo stato vivesse lì, l'animazione sparirebbe a metà senza un errore.
// La chiave è il **canvas**, che sopravvive a tutto.
//
// ── LE DUE SOGLIE STANNO QUI, E IN UN POSTO SOLO ──
// Marco ne ha chieste due: non lampeggiare per operazioni brevissime, e
// rassicurare quando si allunga. Se ogni chiamante le ridichiarasse, al secondo
// strumento sarebbero già diverse — e la differenza la vedrebbe solo l'utente,
// come un'incoerenza inspiegabile fra un comando e l'altro.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sotto questa soglia non si mostra NIENTE.
 *
 * Un effetto che compare e sparisce in 150 ms non comunica «sto lavorando»:
 * comunica «qualcosa è andato storto». Le operazioni su immagini piccole
 * finiscono spesso in meno di mezzo secondo, e per quelle il silenzio è la
 * risposta giusta.
 */
export const SOGLIA_MOSTRA_MS = 400;

/**
 * Oltre questa, si aggiunge una frase che rassicura.
 *
 * Sei secondi è il punto in cui una persona comincia a chiedersi se si è
 * bloccato — misurato dal comportamento, non dall'orologio: BiRefNet su una
 * foto grande sta fra i tre e i dieci secondi, quindi il messaggio arriva
 * quando l'attesa esce dal previsto, non a ogni giro.
 */
export const SOGLIA_RASSICURA_MS = 6000;

export interface StatoElaborazione {
  /** L'oggetto su cui si lavora: l'effetto sta lì, non su tutto l'editor. */
  oggetto: fabric.Object;
  /** Che cosa sta succedendo, detto all'utente. Chiave, non testo. */
  messaggio: TranslationKey;
  /** Quando è cominciata: da qui si decidono le due soglie. */
  da: number;
  /** In errore, l'animazione lascia il posto al messaggio e a «Riprova». */
  errore?: string;
  /** Che cosa rifà «Riprova». Assente = l'errore si può solo chiudere. */
  riprova?: () => void;
}

// ⚠️ `WeakMap`, non `Map`: quando il canvas viene distrutto (cambio progetto,
// smontaggio dell'editor) lo stato se ne va con lui. Con una `Map` resterebbe
// un riferimento all'oggetto Fabric, e con lui l'immagine intera in memoria.
const statoPer = new WeakMap<fabric.Canvas, StatoElaborazione | null>();
const ascoltatoriPer = new WeakMap<fabric.Canvas, Set<() => void>>();

const avvisa = (canvas: fabric.Canvas) => {
  ascoltatoriPer.get(canvas)?.forEach((fn) => fn());
};

/** Lo stato corrente, o `null`. Lo legge il livello che disegna l'effetto. */
export const leggiElaborazione = (
  canvas: fabric.Canvas | null | undefined,
): StatoElaborazione | null => (canvas ? (statoPer.get(canvas) ?? null) : null);

/** Si iscrive ai cambi. Restituisce la funzione per disiscriversi. */
export const ascoltaElaborazione = (
  canvas: fabric.Canvas | null | undefined,
  fn: () => void,
): (() => void) => {
  if (!canvas) return () => {};
  const set = ascoltatoriPer.get(canvas) ?? new Set<() => void>();
  ascoltatoriPer.set(canvas, set);
  set.add(fn);
  return () => set.delete(fn);
};

/**
 * Comincia. Se un'elaborazione è già in corso sullo stesso canvas **non ne
 * parte una seconda**: è la difesa vera contro il doppio clic, perché i comandi
 * partono da quattro superfici diverse (pannello, barra flottante, menu
 * contestuale, deep-link `?strumento=`) e disabilitare un solo pulsante ne
 * lascia aperte tre.
 *
 * Torna `false` se non è partita: il chiamante deve smettere lì.
 */
export const avviaElaborazione = (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
  messaggio: TranslationKey,
  adesso: number = Date.now(),
): boolean => {
  if (!canvas || !oggetto) return false;
  const corrente = statoPer.get(canvas);
  if (corrente && !corrente.errore) return false;
  statoPer.set(canvas, { oggetto, messaggio, da: adesso });
  avvisa(canvas);
  return true;
};

/** È andata: l'effetto sparisce e il risultato prende il suo posto. */
export const fineElaborazione = (canvas: fabric.Canvas | null | undefined): void => {
  if (!canvas) return;
  statoPer.set(canvas, null);
  avvisa(canvas);
};

/**
 * È andata male. ⚠️ L'animazione **non sparisce e basta**: viene sostituita dal
 * messaggio, perché un effetto che si spegne in silenzio si legge come «fatto».
 * Era il terzo dei tre stati chiesti da Marco, e prima non esisteva da nessuna
 * parte: l'errore era un `toast` che se ne andava da solo.
 */
export const erroreElaborazione = (
  canvas: fabric.Canvas | null | undefined,
  errore: string,
  riprova?: () => void,
): void => {
  if (!canvas) return;
  const corrente = statoPer.get(canvas);
  if (!corrente) return;
  statoPer.set(canvas, { ...corrente, errore, riprova });
  avvisa(canvas);
};

/** Chiude un errore senza rifare niente. */
export const chiudiErrore = fineElaborazione;

/** C'è un'elaborazione viva? Lo chiedono i comandi per disabilitarsi. */
export const elaborazioneInCorso = (
  canvas: fabric.Canvas | null | undefined,
): boolean => {
  const s = leggiElaborazione(canvas);
  return !!s && !s.errore;
};

/**
 * Quale fase mostrare, dato quanto è passata. Funzione pura: è la parte che si
 * prova senza un browser, e contiene le due decisioni che contano.
 */
export const faseVisibile = (
  stato: StatoElaborazione | null,
  adesso: number,
): "niente" | "in-corso" | "rassicura" | "errore" => {
  if (!stato) return "niente";
  if (stato.errore) return "errore";
  const passato = adesso - stato.da;
  if (passato < SOGLIA_MOSTRA_MS) return "niente";
  return passato >= SOGLIA_RASSICURA_MS ? "rassicura" : "in-corso";
};
