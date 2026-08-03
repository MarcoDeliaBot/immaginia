// ─────────────────────────────────────────────────────────────────────────────
// BARCODE ARTISTICO — il modello dati (2/8, richiesta di Marco).
//
// ── IL PRINCIPIO CHE VINCOLA TUTTO IL RESTO ──
// Un barcode artistico parte da un barcode **canonico e valido** e ne modifica
// SOLTANTO la parte alta delle barre. Restano invariati, per costruzione:
// posizione X, larghezza, spazi, quiet zone, ordine, valore, checksum.
//
// Da qui discende una conseguenza che decide l'architettura, e va scritta prima
// del codice: **la risoluzione orizzontale di qualunque sagoma è il numero di
// barre**. Non si può disegnare un dettaglio più fine di una barra, perché
// spezzare una barra vorrebbe dire cambiarne la geometria — che è vietato.
// Quindi campionare una colonna per barra non è un'approssimazione: è il
// massimo esprimibile. Tutto il renderer poggia su questo.
//
// ── PERCHÉ NON SI USA `clipPath` ──
// Sembrerebbe la strada naturale, e non funziona qui: l'inserimento nel foglio
// passa da `editor.addSvg` → `fabric.loadSVGFromString`, e Fabric 5.3 non
// riporta le maschere SVG in modo affidabile. Un barcode con `clipPath`
// arriverebbe sul foglio **senza la sagoma**: bello nell'anteprima, sbagliato
// nel progetto. È il difetto che questo progetto chiama «l'anteprima promette
// una cosa e il file ne consegna un'altra».
//
// Si calcola quindi l'intersezione fra barre e sagoma, e si emettono
// **rettangoli**. Conseguenza gradita: l'SVG esportato non contiene né maschere
// né raster nemmeno quando il logo è un PNG — solo geometria.
//
// Modulo puro: nessun DOM, nessun fabric.
// ─────────────────────────────────────────────────────────────────────────────

export const FORMATI_BARCODE = [
  "CODE128",
  "EAN13",
  "EAN8",
  "UPC",
  "CODE39",
  "ITF14",
] as const;
export type FormatoBarcode = (typeof FORMATI_BARCODE)[number];

export type ModoBarcode = "standard" | "artistic";

export const CATEGORIE_SAGOMA = [
  "geometric",
  "landscape",
  "nature",
  "animal",
  "object",
  "food",
  "custom",
] as const;
export type CategoriaSagoma = (typeof CATEGORIE_SAGOMA)[number];

/**
 * Le tre famiglie tecniche, che si distinguono per COME producono la sagoma:
 * · `envelope` — una funzione da x normalizzata ad altezza. Esatta, nessun
 *   campionamento: il profilo si valuta nel centro di ogni barra;
 * · `silhouette` — una geometria chiusa, che va intersecata con le barre;
 * · `custom-logo` — la stessa cosa, ma la geometria la porta l'utente.
 */
export type FamigliaSagoma = "envelope" | "silhouette" | "custom-logo";

/** Come il logo agisce sulle barre. */
export type ModoApplicazione = "silhouette" | "top-profile";

export type Adattamento = "contain" | "cover" | "stretch";

export interface FormaPersonalizzata {
  assetType: "svg" | "png";
  /** Riferimento all'asset, quando è stato caricato nel sistema. */
  assetId?: string;
  /** SVG già sanificato e normalizzato: è la forma persistente per gli SVG. */
  sanitizedSvg?: string;
  /**
   * La maschera di copertura ridotta e serializzata, per i raster.
   *
   * ⚠️ NON è il PNG originale. È la griglia di copertura già calcolata e
   * ridotta a una misura piccola: qualche kilobyte invece di qualche megabyte.
   * Il motivo è scritto in `db-egress-audit`: un'immagine dentro il progetto
   * viaggia per intero a ogni apertura E a ogni salvataggio automatico, ed è il
   * modo esatto in cui il 26/7 è finita la quota del database.
   */
  mascheraCompatta?: MascheraCompatta;
  originalFileName?: string;
  mimeType?: string;
  fit: Adattamento;
  applicationMode: ModoApplicazione;
  /** 0..2 — 1 = misura naturale dentro l'area artistica. */
  scale: number;
  /** −1..1, frazione della larghezza. */
  offsetX: number;
  /** −1..1, frazione dell'altezza dell'area artistica. */
  offsetY: number;
  /** 0..0.4 — margine interno come frazione dell'area. */
  padding: number;
  preserveAspectRatio: boolean;
  invert: boolean;
  /** 0..255, solo per i raster senza trasparenza. */
  threshold: number;
  removeLightBackground?: boolean;
}

/**
 * Una maschera di copertura ridotta all'osso e serializzabile.
 *
 * `celle` è una stringa base64 di byte 0..255 (uno per cella, riga per riga):
 * un array di numeri in JSON peserebbe da tre a quattro volte tanto per la
 * stessa informazione, e questo oggetto finisce dentro ogni salvataggio.
 */
export interface MascheraCompatta {
  larghezza: number;
  altezza: number;
  celle: string;
}

export interface ConfigBarcode {
  /** Cambia solo quando cambia la FORMA dei dati, non a ogni funzione nuova. */
  schemaVersion: number;
  value: string;
  normalizedValue: string;
  format: FormatoBarcode;
  mode: ModoBarcode;
  styleId?: string;
  category?: CategoriaSagoma;
  /** 0..100 — quanto la sagoma si allontana dal barcode standard. */
  intensity: number;
  /** 0.4..0.7 — quota inferiore che resta regolare. */
  protectedZoneRatio: number;
  /**
   * Quanto è alta l'area del disegno, in multipli dell'altezza delle barre (3/8).
   * Facoltativa: i progetti salvati prima non ce l'hanno e prendono il valore
   * predefinito — che è ciò che li fa somigliare a un disegno invece che a un
   * barcode qualunque.
   */
  artHeight?: number;
  /**
   * Quanto spazio resta fra il fondo del disegno e la cima del codice (3/8),
   * in multipli dell'altezza delle barre. **A zero si toccano.**
   *
   * Chiesto da Marco guardando l'anteprima: il vuoto c'era e non si governava.
   * Nasce da qui e non da `padding`, che è il margine INTERNO della sagoma
   * dentro la sua area: due cose diverse che sommandosi darebbero un numero
   * mostrato che non corrisponde alla distanza vera.
   */
  artGap?: number;
  colors: string[];
  backgroundColor: string | null;
  displayValue: boolean;
  customShape?: FormaPersonalizzata;
}

/**
 * 3 dal 3/8: è cambiato il SIGNIFICATO del disegno, non solo un campo. La
 * sagoma non vive più dentro le barre ma sopra, quindi un progetto salvato ieri
 * riaperto oggi si vede diverso — più alto e finalmente riconoscibile. Il
 * numero serve a saperlo, non a impedirlo.
 */
export const SCHEMA_BARCODE = 3;

/** Il nome che identifica un barcode sul foglio, per ritrovarlo e modificarlo. */
export const NOME_OGGETTO_BARCODE = "barcode";

// ── I CONFINI, in un posto solo ────────────────────────────────────────────
/**
 * ⚠️ Il minimo non è negoziabile e non è un'opinione: sotto il 40% la parte
 * regolare del codice diventa così bassa che un lettore fatica ad agganciare le
 * barre. Non promettiamo che al 40% funzioni sempre — promettiamo di non
 * lasciare scendere sotto, che è una cosa diversa e vera.
 */
export const ZONA_PROTETTA_MIN = 0.4;
/**
 * 1 = la striscia del codice resta INTERA (3/8).
 *
 * Prima il tetto era 0,7 «perché oltre non è più una transizione». Ragionamento
 * giusto per il modello vecchio, in cui la sagoma viveva DENTRO le barre: lì
 * proteggere tutto voleva dire non disegnare niente. Adesso il disegno sta
 * sopra, quindi proteggere l'intera striscia è la scelta **migliore**, non un
 * estremo: il codice resta esattamente quello del generatore e l'arte non ci
 * rinuncia a nulla.
 */
export const ZONA_PROTETTA_MAX = 1;
export const ZONA_PROTETTA_PREDEFINITA = 1;

export const PRESET_ZONA_PROTETTA = [
  { id: "intera", ratio: 1 },
  { id: "sicura", ratio: 0.6 },
  { id: "creativa", ratio: 0.4 },
] as const;

// ── QUANTO È ALTO IL DISEGNO ────────────────────────────────────────────────
/**
 * L'altezza dell'area artistica, in multipli dell'altezza delle barre.
 *
 * ⚠️ 0 NON è «nessun disegno»: è il comportamento di ieri, cioè la sagoma
 * spremuta dentro le barre. Resta raggiungibile perché su un'etichetta piccola
 * può servire, ma non è più il valore di partenza — a quel valore un gatto e un
 * cuore producevano lo stesso identico barcode.
 */
export const ALTEZZA_ARTE_MIN = 0;
/**
 * 6, non 4. La sagoma si adatta all'area **conservando le proporzioni**, quindi
 * una forma quadrata dentro un'area larga e bassa si stringe fino a occupare
 * una colonna centrale: misurato, a 2,5× un gatto copriva metà della larghezza
 * del codice e sembrava un errore del disegno. Il tetto deve permettere un'area
 * alta quanto il codice è largo, e su un CODE 128 lungo servono cinque volte
 * l'altezza delle barre.
 */
export const ALTEZZA_ARTE_MAX = 6;
export const ALTEZZA_ARTE_PREDEFINITA = 3.5;

export const altezzaArteValida = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? clamp(v, ALTEZZA_ARTE_MIN, ALTEZZA_ARTE_MAX)
    : ALTEZZA_ARTE_PREDEFINITA;

// ── LA DISTANZA FRA IL DISEGNO E IL CODICE ─────────────────────────────────
/**
 * ⚠️ Il minimo è ZERO, e zero vuol dire **si toccano** — non «quasi».
 *
 * È la richiesta di Marco alla lettera. Un minimo di sicurezza qui non
 * servirebbe a niente: il disegno che sfiora la striscia non toglie un solo
 * pixel al codice, perché la fascia protetta è calcolata a parte e resta
 * intera. Quello che si tocca è il bordo, non il contenuto.
 */
export const DISTANZA_ARTE_MIN = 0;
export const DISTANZA_ARTE_MAX = 1.5;
export const DISTANZA_ARTE_PREDEFINITA = 0.25;

export const distanzaArteValida = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? clamp(v, DISTANZA_ARTE_MIN, DISTANZA_ARTE_MAX)
    : DISTANZA_ARTE_PREDEFINITA;

/** 5 MB: oltre, il tempo di lettura e di elaborazione si sente sul dito. */
export const LIMITE_FILE_BYTE = 5 * 1024 * 1024;
/** La griglia della maschera: più fine di così non si vedrebbe. */
export const MASCHERA_ALTEZZA = 160;
export const MASCHERA_LARGHEZZA_MAX = 512;

export const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

/** La zona protetta, riportata dentro i suoi limiti. Non si può azzerare. */
export const zonaProtettaValida = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v)
    ? clamp(v, ZONA_PROTETTA_MIN, ZONA_PROTETTA_MAX)
    : ZONA_PROTETTA_PREDEFINITA;

export const FORMA_PREDEFINITA: FormaPersonalizzata = {
  assetType: "svg",
  fit: "contain",
  applicationMode: "silhouette",
  scale: 0.9,
  offsetX: 0,
  offsetY: 0,
  padding: 0.05,
  preserveAspectRatio: true,
  invert: false,
  threshold: 128,
};

export const configPredefinita = (
  format: FormatoBarcode,
  value: string,
): ConfigBarcode => ({
  schemaVersion: SCHEMA_BARCODE,
  value,
  normalizedValue: value,
  format,
  mode: "standard",
  // ⚠️ 100, non 80 (3/8). Sotto il 100% `conIntensita` fonde i segmenti di
  // una colonna in uno solo, ancorato al fondo: i VUOTI della sagoma spariscono
  // e un gatto diventa un blocco pieno fino alla striscia. Misurato guardando
  // il disegno, non il codice. Il cursore resta, e serve proprio a tornare
  // verso il barcode pieno quando lo si vuole — ma il valore di partenza deve
  // mostrare la sagoma, non nasconderla.
  intensity: 100,
  protectedZoneRatio: ZONA_PROTETTA_PREDEFINITA,
  artHeight: ALTEZZA_ARTE_PREDEFINITA,
  artGap: DISTANZA_ARTE_PREDEFINITA,
  colors: ["#1a1533"],
  backgroundColor: "#ffffff",
  displayValue: true,
});
