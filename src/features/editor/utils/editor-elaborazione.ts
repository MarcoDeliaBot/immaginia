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

/**
 * Quanto resta visibile «completata».
 *
 * ⚠️ È una SOGLIA, non un'attesa: nessuno dorme per questo tempo. Il lavoro è
 * già finito, la fila è già libera (`elaborazioneInCorso` torna `false`), e
 * questo numero decide soltanto per quanto `faseVisibile` continua a
 * rispondere «completata». Sta qui con le altre due per la stessa ragione
 * scritta sopra: se ogni chiamante la ridichiarasse, divergerebbero.
 */
export const SOGLIA_COMPLETATA_MS = 1400;

export interface StatoElaborazione {
  /** L'oggetto su cui si lavora: l'effetto sta lì, non su tutto l'editor. */
  oggetto: fabric.Object;
  /** Che cosa sta succedendo, detto all'utente. Chiave, non testo. */
  messaggio: TranslationKey;
  /** Quando è cominciata: da qui si decidono le due soglie. */
  da: number;
  /** In errore, l'animazione lascia il posto al messaggio e a «Riprova». */
  errore?: string;
  /**
   * Quando il lavoro è finito BENE. Da qui parte la finestra in cui la fase è
   * «completata» — il terzo stato che ROADMAP #95 chiede e che, per i filtri,
   * non è mai esistito: `fineElaborazione` spegneva tutto nello stesso turno.
   */
  completataDa?: number;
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
  // Sveglia leggera (voce 95, riduzione eager): un ascoltatore montato
  // nell'editor PRIMA di ogni interazione monta `StatoElaborazione` solo dopo
  // il primo stato, cosi' il suo chunk — e con esso il core co-bundlato col
  // kernel dei filtri — non scende all'apertura. Nessun import in chi ascolta:
  // usa `addEventListener("immaginia:elaborazione")`.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("immaginia:elaborazione"));
  }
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
const avviaCon = (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
  messaggio: TranslationKey,
  adesso: number,
): boolean => {
  if (!canvas || !oggetto) return false;
  const corrente = statoPer.get(canvas);
  // ⚠️ Un lavoro COMPLETATO non tiene la fila: la sua finestra serve solo a
  // farsi leggere. Senza questa condizione, dopo un filtro riuscito il filtro
  // successivo verrebbe rifiutato per 1,4 secondi senza dire perché.
  if (corrente && !corrente.errore && corrente.completataDa === undefined) return false;
  statoPer.set(canvas, { oggetto, messaggio, da: adesso });
  avvisa(canvas);
  return true;
};

export const avviaElaborazione = (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
  messaggio: TranslationKey,
  adesso: number = Date.now(),
): boolean => avviaCon(canvas, oggetto, messaggio, adesso);


/**
 * È andata, e **lo dice** invece di limitarsi a sparire.
 *
 * ⚠️ È IL TERZO STATO CHE MANCAVA AI FILTRI (ROADMAP.md:768). Per le
 * operazioni asincrone `fineElaborazione` basta: il risultato compare al posto
 * dell'attesa, e il risultato È il completamento. Per un filtro sincrono non
 * c'era né l'una né l'altro — attesa mai dipinta, chiusura nello stesso turno —
 * e restava osservabile solo l'errore: uno stato su tre.
 *
 * La fila resta libera per tutta la finestra: questo stato serve a farsi
 * leggere, non a trattenere l'editor.
 */
export const completaElaborazione = (
  canvas: fabric.Canvas | null | undefined,
  adesso: number = Date.now(),
): void => {
  if (!canvas) return;
  const corrente = statoPer.get(canvas);
  if (!corrente) return;
  statoPer.set(canvas, { ...corrente, completataDa: adesso });
  avvisa(canvas);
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
  return !!s && !s.errore && s.completataDa === undefined;
};

/**
 * Perché un avvio non è partito.
 *
 * ⚠️ ESISTE PERCHÉ `avviaElaborazione` TORNA `false` PER DUE RAGIONI DIVERSE, e
 * confonderle è costato un difetto vero (voce 95, trovato da Codex in
 * revisione). «Occupato» = la fila ha già un'operazione viva. «Senza ancora» =
 * manca l'oggetto su cui posare l'attesa — che per «Rimuovi sfondo» è la foto
 * selezionata e per la generazione AI è il FOGLIO.
 *
 * ⚠️ In tutti e due i casi **non si parte**, e `lavora()` non viene chiamata.
 * Distinguerli serve al MESSAGGIO, non al permesso: chi legge un solo `false`
 * non sa dire all'utente quale dei due sia successo. La prima stesura di questa
 * voce aveva invece letto nella seconda ragione un via libera — «l'immagine non
 * esiste ancora, quindi l'ancora è facoltativa» — e proseguiva: scavalcava la
 * fila globale e, senza foglio, spendeva la richiesta per inserire un oggetto
 * scalato a zero. Il foglio non è il supporto dell'animazione: è il posto dove
 * l'immagine deve andare.
 */
export type EsitoAvvio = "avviata" | "occupato" | "senza-ancora";

/**
 * Come `avviaElaborazione`, ma dice PERCHÉ non è partita.
 *
 * ⚠️ NON È UNA SECONDA CODA: non tiene stato proprio, chiede a
 * `elaborazioneInCorso` e delega ad `avviaElaborazione`. La fila resta una,
 * quella della `WeakMap` qui sopra.
 */
export const avviaSeLibero = (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
  messaggio: TranslationKey,
  adesso: number = Date.now(),
): EsitoAvvio => {
  if (elaborazioneInCorso(canvas)) return "occupato";
  return avviaElaborazione(canvas, oggetto, messaggio, adesso)
    ? "avviata"
    : "senza-ancora";
};

/** Com'è finita una corsa completa. */
export type EsitoCorsa = EsitoAvvio | "fatta" | "fallita";

export interface CorsaImmagine {
  canvas: fabric.Canvas | null | undefined;
  /**
   * L'oggetto su cui posare l'attesa, ed è **obbligatorio**: la foto
   * selezionata per «Rimuovi sfondo», il foglio per la generazione AI. Se
   * manca non parte niente e non si spedisce niente — vedi `EsitoAvvio`.
   */
  ancora: fabric.Object | null | undefined;
  messaggio: TranslationKey;
  /** Il lavoro lento. **Solleva** quando va male, col suo messaggio. */
  lavora: () => Promise<string>;
  /**
   * L'inserimento vero: qualcosa di VERO solo a immagine DAVVERO sul foglio.
   *
   * ⚠️ Il tipo si è allargato con la voce 114, e la riga che decide il successo
   * qui sotto non è cambiata: `addImage` adesso torna il livello creato invece
   * di un `true`, perché il confronto prima/dopo deve posare la tenda proprio
   * su quello. Un oggetto è vero e `null` è falso, quindi `if (!(await
   * inserisci(src)))` continua a voler dire esattamente ciò che diceva.
   * ⚠️ Chi legge questo valore deve continuare a leggerlo come VERO/FALSO. Un
   * `=== true` qui spegnerebbe in silenzio tutti i chiamanti, e c'è una prova
   * che presidia proprio quella riga.
   */
  inserisci: (src: string) => Promise<fabric.Image | boolean | null>;
  /** Il testo da mostrare a chi ha aspettato. */
  testoErrore: (err: unknown) => string;
  /** Che cosa rifà «Riprova». */
  riprova: () => void;
}

/**
 * Una corsa intera che finisce con un'immagine sul foglio.
 *
 * ⚠️ ESISTE PER DUE RAGIONI, ENTRAMBE PAGATE (voce 95).
 * 1. Il completamento arriva **dopo l'inserimento vero**. `addImage` rientra
 *    prima che Fabric abbia caricato l'URL: chiudere l'attesa lì la chiudeva
 *    su un foglio ancora vuoto, e un caricamento fallito passava per riuscito.
 * 2. «Rimuovi sfondo» viveva in DUE copie identiche — il pannello e la barra
 *    flottante — e il difetto qui sopra stava in tutte e due. Una correzione
 *    che si scrive due volte è una correzione che la terza volta si dimentica.
 *
 * ⚠️ NIENTE PARTE SE LO STATO NON È PARTITO, e non è una regola di stile: è la
 * difesa contro una richiesta pagata a vuoto. `lavora()` sta **dopo** il
 * controllo, quindi «occupato» e «senza ancora» non spediscono niente. Una
 * versione precedente lasciava proseguire chi non aveva l'ancora, e per la
 * generazione AI l'ancora è il foglio: senza foglio spendeva la chiamata e
 * l'immagine finiva scalata a zero, invisibile e dichiarata inserita.
 */
export const corsaConImmagine = async (o: CorsaImmagine): Promise<EsitoCorsa> => {
  const avvio = avviaSeLibero(o.canvas, o.ancora, o.messaggio);
  if (avvio !== "avviata") return avvio;
  try {
    const src = await o.lavora();
    // Un inserimento che non è avvenuto non è un successo: `false` diventa un
    // errore come qualunque altro, col «Riprova» attaccato.
    if (!(await o.inserisci(src))) throw new Error();
    fineElaborazione(o.canvas);
    return "fatta";
  } catch (err) {
    erroreElaborazione(o.canvas, o.testoErrore(err), o.riprova);
    return "fallita";
  }
};

/**
 * Quale fase mostrare, dato quanto è passata. Funzione pura: è la parte che si
 * prova senza un browser, e contiene le due decisioni che contano.
 */
export const faseVisibile = (
  stato: StatoElaborazione | null,
  adesso: number,
): "niente" | "in-corso" | "rassicura" | "completata" | "errore" => {
  if (!stato) return "niente";
  if (stato.errore) return "errore";
  // Il completamento vince sul tempo trascorso, e si spegne da solo: non serve
  // un timer suo, basta che qualcuno richieda la fase.
  if (stato.completataDa !== undefined) {
    return adesso - stato.completataDa < SOGLIA_COMPLETATA_MS ? "completata" : "niente";
  }
  const passato = adesso - stato.da;
  // ⚠️ La soglia esiste perché un lampo su un’operazione brevissima direbbe
  // «guasto», non «sto lavorando». Ora che anche i filtri lavorano FUORI dal
  // thread (voce 95), non c’è più il caso «un solo frame»: ogni operazione ha
  // i suoi frame, e la stessa soglia vale per tutte.
  if (passato < SOGLIA_MOSTRA_MS) return "niente";
  return passato >= SOGLIA_RASSICURA_MS ? "rassicura" : "in-corso";
};

// ⚠️ Qui vivevano `cediUnFrame` e `corsaSincronaVisibile`: la corsa
// «paint then freeze» dei filtri sincroni. Rimossi con la voce 95 — i filtri
// ora lavorano fuori dal thread (`filtri-fuori-thread.ts`), quindi non c’è
// più un lavoro bloccante da rendere «osservabile»: non blocca affatto.
