import type { fabric } from "fabric";

import type { TranslationKey } from "@/lib/i18n";
import type {
  CorsaImmagine,
  EsitoCorsa,
} from "@/features/editor/utils/editor-elaborazione";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFRONTO PRIMA/DOPO DENTRO L'OPERAZIONE (voce 114).
//
// ── CHE COSA RISOLVE, E PERCHÉ NON È LA VOCE 41 ──
// La 41 confronta due **versioni salvate** del progetto: due fotografie di ieri
// e di oggi. Qui il confronto vive dentro **una singola operazione** — nel
// momento esatto in cui «Rimuovi sfondo» finisce — ed è lì che la persona
// decide se fidarsi. Quindi il «prima» NON si va a prendere da una revisione
// del documento: si cattura **sull'immagine, un istante prima di toccarla**.
// Se lo si leggesse da un salvataggio si mostrerebbe lo stato di un altro
// momento, con dentro anche le modifiche fatte nel frattempo.
//
// ── PERCHÉ IL «PRIMA» È UN'ISTANTANEA E NON L'ELEMENTO ORIGINALE ──
// La strada ovvia era tenere il vecchio `_originalElement` di Fabric, che è già
// decodificato e costerebbe zero. Non regge su due dei quattro casi:
//  · con i **filtri** quell'elemento è ancora in uso da Fabric — portarselo via
//    romperebbe il disegno;
//  · con l'**ingrandimento** e la **gomma** l'elemento vecchio verrebbe tenuto
//    in vita per intero, cioè una foto da 12 megapixel in memoria per tutto il
//    tempo del confronto, in aggiunta al risultato.
// L'istantanea invece è **limitata a `MAX_LATO`**: il confronto è una cosa che
// si guarda a schermo, non un file da esportare, e a schermo l'immagine non
// supera mai qualche centinaio di pixel. Il tetto rende il costo prevedibile
// anche sulle immagini enormi, che è metà del confine di questa voce.
//
// ── PERCHÉ LO STATO VIVE IN UNA `WeakMap` LEGATA AL CANVAS ──
// Stessa trappola già pagata con tre consegne dal timbro clone (26/7) e già
// scritta in `editor-elaborazione.ts`: l'oggetto `editor` viene **ricostruito**
// a ogni cambio di cronologia, quindi qualunque variabile dichiarata dentro
// `buildEditor` si azzera al primo `save()`. Il canvas invece sopravvive.
// ⚠️ `WeakMap` e non `Map`: con una `Map` resterebbe un riferimento all'oggetto
// Fabric — e con lui l'immagine intera — anche dopo che il canvas è morto.
//
// ── LE COSE CHE QUESTO FILE NON FA, DI PROPOSITO ──
// Non crea oggetti Fabric e non tocca la cronologia. Il confronto è **solo
// DOM**: non entra in un export, non compare nel pannello Livelli, non produce
// un passo di Annulla e non ruba i clic al foglio. Sono le stesse tre ragioni
// scritte in testa a `stato-elaborazione.tsx`, e valgono qui identiche.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il lato massimo dell'istantanea del «prima».
 *
 * Non è una scelta di qualità: è il tetto di memoria. A schermo l'immagine
 * occupa al massimo qualche centinaio di pixel CSS, e 1600 lascia margine
 * abbondante anche a chi ingrandisce la vista. Sopra questo lato l'istantanea
 * viene ridotta mantenendo le proporzioni — mai deformata, perché il confronto
 * si regge tutto sul fatto che le due immagini si sovrappongano esatte.
 */
export const MAX_LATO = 1600;

/** Dove parte il cursore, e dove torna il pulsante «Al centro». */
export const POSIZIONE_INIZIALE = 50;

/** Di quanto si sposta il cursore con le frecce, e con Pagina su/giù. */
export const PASSO_FRECCIA = 1;
export const PASSO_PAGINA = 10;

/** L'asse lungo cui il cursore scorre. */
export type Asse = "verticale" | "orizzontale";

export interface Istantanea {
  /** L'indirizzo `blob:` da mostrare. Va **revocato**, o è una perdita. */
  url: string;
  /** Larghezza vera dei pixel catturati (può essere ridotta da `MAX_LATO`). */
  larghezza: number;
  /** Altezza vera dei pixel catturati. */
  altezza: number;
}

export interface StatoConfronto {
  /** L'oggetto che porta il RISULTATO: il confronto sta sopra di lui. */
  oggetto: fabric.Object;
  /** Il «prima», catturato un istante prima dell'operazione. */
  prima: Istantanea;
  /** Quale operazione l'ha prodotto, detto all'utente. Chiave, non testo. */
  operazione: TranslationKey;
  /** 0 = tutto risultato, 100 = tutto originale. */
  posizione: number;
  /** L'asse scelto: si deriva dalla forma, e l'utente può girarlo. */
  asse: Asse;
}

const statoPer = new WeakMap<fabric.Canvas, StatoConfronto | null>();
const ascoltatoriPer = new WeakMap<fabric.Canvas, Set<() => void>>();

const avvisa = (canvas: fabric.Canvas) => {
  ascoltatoriPer.get(canvas)?.forEach((fn) => fn());
};

/** Lo stato corrente, o `null`. Lo leggono l'imbuto e le prove. */
export const leggiConfronto = (
  canvas: fabric.Canvas | null | undefined,
): StatoConfronto | null => (canvas ? (statoPer.get(canvas) ?? null) : null);

// ─────────────────────────────────────────────────────────────────────────────
// IL PONTE VERSO REACT: `useSyncExternalStore`, non una lettura nel render
//
// ⚠️ La prima stesura leggeva `leggiConfronto(canvas)` DIRETTAMENTE nel corpo
// del componente e si svegliava con un contatore. Funziona quasi sempre, e
// «quasi sempre» qui vuol dire: in modalità concorrente React può cominciare un
// render, essere interrotto, e riprenderlo dopo che questa `WeakMap` è
// cambiata — due parti dello stesso fotogramma disegnate su due stati diversi.
// `useSyncExternalStore` è il modo dichiarato di leggere uno stato che vive
// fuori da React, e in più toglie il contatore.
//
// ⚠️⚠️ IL PATTO CHE `getSnapshot` DEVE RISPETTARE: **stesso riferimento finché
// niente è cambiato**. Se costruisse un oggetto nuovo a ogni chiamata React
// entrerebbe in un ciclo infinito di render — un guasto che non somiglia per
// niente alla sua causa. Qui è rispettato per costruzione: la `WeakMap` tiene
// l'oggetto di stato e lo sostituisce **solo** quando cambia davvero, e tutte
// le mutazioni qui sotto passano da `statoPer.set`. C'è una prova che lo
// misura, e non è pignoleria: è la condizione di correttezza dell'aggancio.
// ─────────────────────────────────────────────────────────────────────────────

/** `getSnapshot`. Vedi il patto qui sopra: il riferimento è stabile. */
export const istantaneaConfronto = (
  canvas: fabric.Canvas | null | undefined,
): StatoConfronto | null => (canvas ? (statoPer.get(canvas) ?? null) : null);

/**
 * `getServerSnapshot`. Sul server non esiste nessun canvas e nessun confronto:
 * torna sempre `null`, così il primo disegno del client combacia con quello del
 * server invece di far gridare React a un disallineamento di idratazione.
 */
export const istantaneaConfrontoSulServer = (): StatoConfronto | null => null;

/** `subscribe`. Restituisce la funzione per disiscriversi. */
export const sottoscriviConfronto = (
  canvas: fabric.Canvas | null | undefined,
  fn: () => void,
): (() => void) => {
  if (!canvas) return () => {};
  const set = ascoltatoriPer.get(canvas) ?? new Set<() => void>();
  ascoltatoriPer.set(canvas, set);
  set.add(fn);
  return () => {
    set.delete(fn);
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// GEOMETRIA — funzioni pure, provate senza browser
// ─────────────────────────────────────────────────────────────────────────────

/** Una trasformazione affine, nella convenzione di Fabric e di CSS: a b c d e f. */
export type Matrice = [number, number, number, number, number, number];

/**
 * `m1 × m2`, cioè «applica prima m2, poi m1».
 *
 * Esiste già come `fabric.util.multiplyTransformMatrices`, ed è riscritta qui
 * per un motivo solo: così la geometria del confronto si prova con `node
 * --test`, senza montare un canvas. La stessa convenzione vale per la funzione
 * `matrix()` del CSS, ed è la ragione per cui il livello può essere DOM.
 */
export const moltiplicaMatrici = (m1: Matrice, m2: Matrice): Matrice => [
  m1[0] * m2[0] + m1[2] * m2[1],
  m1[1] * m2[0] + m1[3] * m2[1],
  m1[0] * m2[2] + m1[2] * m2[3],
  m1[1] * m2[2] + m1[3] * m2[3],
  m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
  m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
];

/**
 * L'inversa. Serve per il trascinamento: il dito si muove **a schermo**, e la
 * posizione del cursore si misura **nello spazio dell'immagine** — altrimenti
 * su un'immagine ruotata trascinare in orizzontale muoverebbe il cursore in
 * diagonale.
 *
 * Torna `null` se la matrice non è invertibile (scala zero): il chiamante in
 * quel caso non ha niente da mostrare, e non deve dividere per zero.
 */
export const invertiMatrice = (m: Matrice): Matrice | null => {
  const det = m[0] * m[3] - m[1] * m[2];
  if (!det || !Number.isFinite(det)) return null;
  return [
    m[3] / det,
    -m[1] / det,
    -m[2] / det,
    m[0] / det,
    (m[2] * m[5] - m[3] * m[4]) / det,
    (m[1] * m[4] - m[0] * m[5]) / det,
  ];
};

/** Applica una matrice a un punto. */
export const applicaMatrice = (
  m: Matrice,
  x: number,
  y: number,
): { x: number; y: number } => ({
  x: m[0] * x + m[2] * y + m[4],
  y: m[1] * x + m[3] * y + m[5],
});

/** Tiene la posizione dentro 0..100 e la arrotonda a un decimale. */
export const limitaPosizione = (n: number): number => {
  if (!Number.isFinite(n)) return POSIZIONE_INIZIALE;
  return Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
};

/**
 * L'asse **utile** per una certa forma.
 *
 * Non è una preferenza estetica: un cursore verticale su un'immagine alta e
 * stretta ha pochi pixel di corsa, quindi ogni pixel di trascinamento fa un
 * salto grosso e la regolazione fine diventa impossibile. Si sceglie l'asse che
 * attraversa il **lato lungo**: immagine larga → tenda che scorre in
 * orizzontale (asse verticale), immagine alta → tenda che scende (asse
 * orizzontale). Sul quadrato vince il verticale, che è il gesto atteso.
 */
export const asseUtile = (larghezza: number, altezza: number): Asse =>
  altezza > larghezza ? "orizzontale" : "verticale";

/** L'altro asse. Il pulsante «Gira» passa da qui. */
export const asseOpposto = (a: Asse): Asse =>
  a === "verticale" ? "orizzontale" : "verticale";

/**
 * Quanto deve misurare l'istantanea, dato il tetto.
 *
 * ⚠️ Le proporzioni si conservano sempre, e i lati non scendono mai sotto 1:
 * un canvas di larghezza 0 fa fallire `drawImage` senza dire perché.
 */
export const misuraIstantanea = (
  larghezza: number,
  altezza: number,
  max: number = MAX_LATO,
): { larghezza: number; altezza: number } => {
  const w = Math.max(1, Math.floor(larghezza) || 1);
  const h = Math.max(1, Math.floor(altezza) || 1);
  const lato = Math.max(w, h);
  if (lato <= max) return { larghezza: w, altezza: h };
  const k = max / lato;
  return {
    larghezza: Math.max(1, Math.round(w * k)),
    altezza: Math.max(1, Math.round(h * k)),
  };
};

/**
 * Il ritaglio di `clip-path` che scopre il «prima».
 *
 * `inset()` vuole quanto TOGLIERE da ogni lato. A posizione 100 si vede tutto
 * l'originale, a 0 non se ne vede niente — cioè resta il risultato, che è già
 * disegnato sul canvas sotto.
 */
export const ritaglioPrima = (posizione: number, asse: Asse): string => {
  const p = limitaPosizione(posizione);
  return asse === "verticale"
    ? `inset(0 ${100 - p}% 0 0)`
    : `inset(0 0 ${100 - p}% 0)`;
};

/**
 * Dove mettere il centro della barra perché non esca dalla finestra.
 *
 * ⚠️ Serve la LARGHEZZA VERA della barra, misurata dopo il disegno: la barra
 * porta un'etichetta tradotta, e «Sfondo rimosso» in tedesco o in giapponese non
 * è larga uguale. Stimarla vorrebbe dire indovinare in 36 lingue. Su un telefono
 * da 390 px una barra centrata su un'immagine vicina al bordo esce dallo
 * schermo, e i pulsanti «Al centro» e «Chiudi» diventano irraggiungibili.
 */
export const centroBarra = (
  centroDesiderato: number,
  larghezzaBarra: number,
  larghezzaContenitore: number,
  margine = 8,
): number => {
  const mezza = larghezzaBarra / 2;
  // Barra più larga del contenitore: si centra, e ci pensa `max-width` a
  // stringerla. Senza questo caso i due limiti si incrocerebbero e il
  // `Math.min` sputerebbe un numero fuori da entrambi.
  if (larghezzaBarra + margine * 2 >= larghezzaContenitore) return larghezzaContenitore / 2;
  return Math.min(
    Math.max(centroDesiderato, mezza + margine),
    larghezzaContenitore - mezza - margine,
  );
};

/**
 * Che cosa fa un tasto sulla posizione. Torna `null` se il tasto non è nostro —
 * e allora l'evento deve proseguire, invece di essere mangiato in silenzio.
 *
 * ⚠️ Le frecce sono **quattro**, non due: chi arriva con la tastiera su un
 * cursore orizzontale prova Su/Giù, e trovare un comando morto è peggio che non
 * averlo. Home/Fine sono la convenzione di `role="slider"`; Invio riporta al
 * centro, che è la stessa cosa che fa il doppio clic per chi usa il mouse.
 */
export const passoTastiera = (
  tasto: string,
  posizione: number,
): number | null => {
  switch (tasto) {
    case "ArrowRight":
    case "ArrowUp":
      return limitaPosizione(posizione + PASSO_FRECCIA);
    case "ArrowLeft":
    case "ArrowDown":
      return limitaPosizione(posizione - PASSO_FRECCIA);
    case "PageUp":
      return limitaPosizione(posizione + PASSO_PAGINA);
    case "PageDown":
      return limitaPosizione(posizione - PASSO_PAGINA);
    case "Home":
      return 0;
    case "End":
      return 100;
    case "Enter":
      return POSIZIONE_INIZIALE;
    default:
      return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CATTURA — l'unico punto che tocca i pixel
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I pixel **come si vedono adesso**, ridotti sotto il tetto e messi in un
 * `blob:`.
 *
 * ⚠️ Si legge `_element` e non `_originalElement`: con un filtro già applicato
 * Fabric tiene in `_element` il risultato filtrato e in `_originalElement` la
 * sorgente pulita. Il «prima» di un cambio di filtro è ciò che c'era **un
 * attimo fa**, cioè l'immagine filtrata: prendere l'originale mostrerebbe un
 * confronto con uno stato che l'utente non ha mai visto.
 *
 * ⚠️ Torna `null` invece di sollevare: su un'immagine di altra origine il
 * canvas è «sporco» e `toBlob` non può leggerlo (è il caso già noto di
 * `smoke-thumbs-tainted`). In quel caso l'operazione deve riuscire lo stesso e
 * il confronto semplicemente non compare — un confronto mancante è un peccato,
 * un'operazione che fallisce per colpa del confronto è un guasto.
 */
export const catturaIstantanea = async (
  oggetto: fabric.Object | null | undefined,
): Promise<Istantanea | null> => {
  // ⚠️ Le misure si leggono da un tipo a parte, NON intersecando
  // `CanvasImageSource & { width: number }`: quello è un'unione che comprende
  // `SVGImageElement`, dove `width` è un `SVGAnimatedLength` — l'intersezione
  // con `number` diventa `never` e il file non compila.
  const img = oggetto as unknown as {
    _element?: unknown;
    _originalElement?: unknown;
  } | null;
  const sorgente = (img?._element || img?._originalElement) as
    | CanvasImageSource
    | undefined;
  if (!sorgente) return null;
  const misure = sorgente as unknown as {
    naturalWidth?: number;
    naturalHeight?: number;
    width?: number;
    height?: number;
  };

  // `naturalWidth` per un `<img>`, `width` per un canvas — che è quello che
  // Fabric mette in `_element` quando l'immagine ha già un filtro applicato.
  const naturaleW = misure.naturalWidth || misure.width || 0;
  const naturaleH = misure.naturalHeight || misure.height || 0;
  if (!naturaleW || !naturaleH) return null;

  const misura = misuraIstantanea(naturaleW, naturaleH);
  try {
    const tela = document.createElement("canvas");
    tela.width = misura.larghezza;
    tela.height = misura.altezza;
    const ctx = tela.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(sorgente, 0, 0, misura.larghezza, misura.altezza);
    const blob = await new Promise<Blob | null>((resolve) => {
      tela.toBlob((b) => resolve(b), "image/png");
    });
    if (!blob) return null;
    return {
      url: URL.createObjectURL(blob),
      larghezza: misura.larghezza,
      altezza: misura.altezza,
    };
  } catch {
    // Immagine di altra origine, memoria esaurita, canvas troppo grande: in
    // tutti i casi il confronto salta e l'operazione prosegue.
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CICLO DI VITA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Chiude il confronto e **revoca il `blob:`**.
 *
 * ⚠️ La revoca è l'unica cosa che questo file non può dimenticare: senza,
 * ogni operazione lascerebbe in memoria una copia dell'immagine per tutta la
 * vita della scheda, e nessuno se ne accorgerebbe finché il computer non
 * rallenta. È il motivo per cui il «prima» passa da un solo punto di uscita.
 */
export const chiudiConfronto = (canvas: fabric.Canvas | null | undefined): void => {
  if (!canvas) return;
  const corrente = statoPer.get(canvas);
  if (!corrente) return;
  URL.revokeObjectURL(corrente.prima.url);
  statoPer.set(canvas, null);
  avvisa(canvas);
};

/**
 * Cattura il «prima» e lo tiene da parte.
 *
 * Si chiama **prima** che l'operazione tocchi i pixel. Il confronto non compare
 * ancora: se l'operazione fallisce, il chiamante butta l'istantanea con
 * `scartaIstantanea` e l'utente non vede niente — mostrare un «prima/dopo» dove
 * il «dopo» non esiste sarebbe peggio del silenzio.
 *
 * ⚠️ Chiude un eventuale confronto già aperto: una nuova operazione rende
 * vecchio quello di prima, e due tende sovrapposte non vogliono dire niente.
 */
export const preparaConfronto = async (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
): Promise<Istantanea | null> => {
  if (!canvas || !oggetto) return null;
  chiudiConfronto(canvas);
  return catturaIstantanea(oggetto);
};

/** Butta un'istantanea non usata, revocando il `blob:`. */
export const scartaIstantanea = (prima: Istantanea | null | undefined): void => {
  if (prima) URL.revokeObjectURL(prima.url);
};

/**
 * Accende il confronto sul risultato.
 *
 * `oggetto` è quello che porta il **risultato**, che non sempre è quello di
 * partenza: «Rimuovi sfondo» produce un livello nuovo, e la tenda va sopra
 * quello. Le due immagini restano allineate perché il ritaglio conserva le
 * dimensioni naturali della sorgente.
 */
export const mostraConfronto = (
  canvas: fabric.Canvas | null | undefined,
  oggetto: fabric.Object | null | undefined,
  prima: Istantanea | null | undefined,
  operazione: TranslationKey,
): boolean => {
  if (!canvas || !oggetto || !prima) {
    scartaIstantanea(prima);
    return false;
  }
  const precedente = statoPer.get(canvas);
  if (precedente) URL.revokeObjectURL(precedente.prima.url);
  const largo = (oggetto.width ?? 0) * Math.abs(oggetto.scaleX ?? 1);
  const alto = (oggetto.height ?? 0) * Math.abs(oggetto.scaleY ?? 1);
  statoPer.set(canvas, {
    oggetto,
    prima,
    operazione,
    posizione: POSIZIONE_INIZIALE,
    asse: asseUtile(largo, alto),
  });
  avvisa(canvas);
  return true;
};

/** Sposta il cursore. Lo chiamano trascinamento, tastiera e «Al centro». */
export const spostaConfronto = (
  canvas: fabric.Canvas | null | undefined,
  posizione: number,
): void => {
  if (!canvas) return;
  const corrente = statoPer.get(canvas);
  if (!corrente) return;
  const nuova = limitaPosizione(posizione);
  if (nuova === corrente.posizione) return;
  statoPer.set(canvas, { ...corrente, posizione: nuova });
  avvisa(canvas);
};

/** Gira l'asse del cursore, tenendo la posizione. */
export const giraConfronto = (canvas: fabric.Canvas | null | undefined): void => {
  if (!canvas) return;
  const corrente = statoPer.get(canvas);
  if (!corrente) return;
  statoPer.set(canvas, { ...corrente, asse: asseOpposto(corrente.asse) });
  avvisa(canvas);
};

/**
 * Il confronto ha ancora senso?
 *
 * ⚠️ È il controllo che tiene insieme il confronto e l'**Annulla**. `undo()`
 * fa `canvas.clear()` e poi `loadFromJSON`: gli oggetti non vengono modificati,
 * vengono **distrutti e ricostruiti**. L'oggetto a cui la tenda era appesa non
 * sta più sul foglio, quindi il confronto non descrive più niente e deve
 * sparire da solo. Senza questa riga resterebbe una tenda appesa nel vuoto,
 * ancorata a un oggetto che non esiste — e con lei il `blob:` mai revocato.
 */
export const confrontoAncoraValido = (
  canvas: fabric.Canvas | null | undefined,
): boolean => {
  const stato = leggiConfronto(canvas);
  if (!stato || !canvas) return false;
  return canvas.getObjects().includes(stato.oggetto);
};

// ─────────────────────────────────────────────────────────────────────────────
// L'IMBUTO: UN'OPERAZIONE COL SUO CONFRONTO
//
// ── PERCHÉ ESISTE, INVECE DI RIPETERE TRE RIGHE IN QUATTRO POSTI ──
// Le quattro operazioni facevano tutte la stessa sequenza a mano: cattura,
// esegui, mostra — e ognuna sbagliava un pezzo diverso. I filtri non avevano
// nessun `try`, quindi un errore dentro `changeImageFilter` lasciava
// l'istantanea in memoria per sempre. Lo scontorno si affidava a una callback
// che, se l'immagine non si carica, non viene mai chiamata: stessa perdita,
// per un'altra strada.
//
// ⚠️ E c'è un terzo caso che nessuna delle due strade vedeva: la corsa che
// **non parte**. `corsaConImmagine` si rifiuta di partire se la fila è già
// occupata (la difesa contro il doppio clic) o se manca l'ancora, e in
// quel caso l'istantanea è già stata presa. Passando da qui viene buttata:
// senza, ogni doppio clic lascerebbe in memoria una copia dell'immagine.
//
// ⚠️ Sono perdite invisibili: nessun errore, nessun messaggio, solo una copia
// dell'immagine che resta in memoria per tutta la vita della scheda. È il
// motivo per cui il «prima» deve passare da un punto solo, e quel punto è qui.
//
// ── LA DIFFERENZA FRA «NON TORNA NIENTE» E «TORNA `null`» ──
// Non è pignoleria, sono due casi opposti:
//  · `undefined` (la funzione non ha un `return`) → l'operazione ha lavorato
//    SUL BERSAGLIO: ingrandimento, gomma, filtro. La tenda va lì.
//  · `null` → l'operazione non ha prodotto nessun risultato da mostrare. Il
//    confronto NON si accende, perché un «dopo» che non esiste non si mostra.
//  · un oggetto → il risultato è un livello NUOVO (è la forma di «Rimuovi
//    sfondo»), e la tenda va sopra quello.
// ─────────────────────────────────────────────────────────────────────────────

// ── ⚠️ QUI NON C'È UN'OPZIONE «ANNULLATO», ED È UNA DECISIONE (15/8) ──
// La prima stesura ne portava una: `annullato?: () => boolean`, documentata a
// lungo e provata dalla sua prova. Non la passava **nessuno** dei cinque punti
// di partenza, e non poteva: il prodotto non ha un annullamento raggiungibile —
// la sovrapposizione dell'elaborazione offre «Riprova» e «chiudi», e
// `editor-elaborazione.ts` non ha nessun abort. Era codice morto con una prova
// verde davanti, che è il modo peggiore di sbagliare. Se un giorno arriverà un
// annullamento vero, l'opzione si rimette **insieme al percorso che la chiama**.

/**
 * Esegue l'operazione tenendo il «prima», e accende il confronto solo se c'è
 * davvero un «dopo».
 *
 * ⚠️ L'errore viene **rilanciato**, non ingoiato: ogni chiamante ha il suo
 * avviso da mostrare («Riprova» sull'immagine, il messaggio del pannello), e
 * mangiarlo qui vorrebbe dire un'operazione che fallisce in silenzio. Questa
 * funzione si occupa dell'istantanea, non della faccia dell'errore.
 *
 * ⚠️ E se il confronto non si può preparare, l'operazione gira lo stesso. Il
 * confronto è un di più; un'operazione che fallisce PER COLPA del confronto
 * sarebbe un guasto vero.
 */
export const conConfronto = async (
  canvas: fabric.Canvas | null | undefined,
  bersaglio: fabric.Object | null | undefined,
  operazione: TranslationKey,
  esegui: () => Promise<fabric.Object | null | void> | fabric.Object | null | void,
): Promise<fabric.Object | null> => {
  // ⚠️ LA TENDA E' UN ORNAMENTO, L'OPERAZIONE E' LA COSA: se l'istantanea del
  // «prima» non si puo' catturare (canvas sporco, foglio illeggibile), il
  // lavoro procede SENZA confronto — non si e' mai visto un ritocco rifiutato
  // perche' la sua foto di partenza non si scattava (trovato dalla smoke
  // dell'elaborazione, 18/8).
  let prima: Istantanea | null = null;
  try {
    prima = await preparaConfronto(canvas, bersaglio);
  } catch {
    prima = null;
  }
  let risultato: fabric.Object | null | void;
  try {
    risultato = await esegui();
  } catch (errore) {
    scartaIstantanea(prima);
    throw errore;
  }
  // `undefined` vuol dire «ho lavorato sul bersaglio»; `null` vuol dire «non ho
  // prodotto niente». Un `??` li tratterebbe uguali, ed è proprio la confusione
  // che farebbe comparire una tenda su un'operazione senza risultato.
  const finale = risultato === undefined ? (bersaglio ?? null) : risultato;
  if (!finale) {
    scartaIstantanea(prima);
    return null;
  }
  return mostraConfronto(canvas, finale, prima, operazione) ? finale : null;
};

// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA DI UN'IMMAGINE, COL SUO CONFRONTO
//
// ── PERCHÉ ESISTE, E PERCHÉ NON È UN SECONDO CANCELLO ──
// «Rimuovi sfondo» ha due porte — il pannello e la barra flottante — e main le
// ha già portate tutte e due dentro `corsaConImmagine` (voce 95): fila unica,
// completamento **dopo l'inserimento vero**, errore sull'immagine col «Riprova».
// Quel meccanismo resta esattamente com'è. Qui il confronto ci si **avvolge
// attorno**: non lo sostituisce, non lo duplica, e non apre una seconda fila.
//
// ⚠️ L'ORDINE È L'UNICA COSA CHE CONTA, e non è ovvio:
//   1. si cattura il «prima»  →  2. la corsa decide se partire  →  3. si lavora
// La cattura sta PRIMA perché dopo `lavora()` i pixel di partenza non esistono
// più. Ma la corsa può rifiutarsi di partire — fila occupata (la difesa contro
// il doppio clic) o ancora mancante — e in quel caso l'istantanea è già presa.
// `conConfronto` la butta, perché riceve `null`. Senza questo giro ogni doppio
// clic lascerebbe in memoria una copia dell'immagine, senza nessun errore.
//
// ⚠️ E `inserisci` qui torna L'OGGETTO, non un `true`. È la ragione per cui
// `addImage` è stata allargata: «Rimuovi sfondo» crea un livello NUOVO, e la
// tenda va posata sopra quello — sapere soltanto CHE è entrato non basta a
// sapere DOVE. La verità/falsità si conserva (un oggetto è vero, `null` è
// falso), quindi la riga di `corsaConImmagine` che decide il successo non
// cambia di una virgola, e i dieci chiamanti che ignorano il valore nemmeno se
// ne accorgono.
// ─────────────────────────────────────────────────────────────────────────────

export interface CorsaConfronto extends Omit<CorsaImmagine, "inserisci"> {
  /** L'inserimento vero: l'oggetto appena creato, o `null` se non è entrato. */
  inserisci: (src: string) => Promise<fabric.Image | null>;
  /** Quale operazione si sta guardando, detto all'utente. Chiave, non testo. */
  operazione: TranslationKey;
}

export const corsaConConfronto = async (o: CorsaConfronto): Promise<EsitoCorsa> => {
  // Il core della corsa viaggia DIFFERITO, come vuole il budget dell'apertura
  // dell'editor: questo modulo e' leggero per costruzione, la corsa arriva
  // quando serve davvero.
  const { corsaConImmagine } = await import(
    "@/features/editor/utils/editor-elaborazione"
  );
  // ⚠️ Due caselle invece di due `let`: TypeScript restringe una variabile
  // assegnata dentro una callback e poi letta fuori, e la lettura finirebbe per
  // avere tipo `never`. La casella è il modo dichiarato di dirgli che il valore
  // cambia altrove.
  const scatola: { creata: fabric.Image | null; esito: EsitoCorsa } = {
    creata: null,
    esito: "fallita",
  };
  const { operazione, inserisci, ...corsa } = o;
  await conConfronto(o.canvas, o.ancora, operazione, async () => {
    scatola.esito = await corsaConImmagine({
      ...corsa,
      inserisci: async (src) => {
        scatola.creata = await inserisci(src);
        return scatola.creata;
      },
    });
    // Solo una corsa «fatta» ha prodotto un «dopo» da mostrare. «occupato»,
    // «senza-ancora» e «fallita» tornano `null`, e con `null` l'imbuto revoca
    // l'istantanea invece di accendere una tenda che non descrive niente.
    return scatola.esito === "fatta" ? scatola.creata : null;
  });
  return scatola.esito;
};
