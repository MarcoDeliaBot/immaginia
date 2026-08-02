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
  colors: string[];
  backgroundColor: string | null;
  displayValue: boolean;
  customShape?: FormaPersonalizzata;
}

export const SCHEMA_BARCODE = 2;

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
export const ZONA_PROTETTA_MAX = 0.7;
export const ZONA_PROTETTA_PREDEFINITA = 0.5;

export const PRESET_ZONA_PROTETTA = [
  { id: "sicura", ratio: 0.6 },
  { id: "bilanciata", ratio: 0.5 },
  { id: "creativa", ratio: 0.4 },
] as const;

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
  intensity: 80,
  protectedZoneRatio: ZONA_PROTETTA_PREDEFINITA,
  colors: ["#1a1533"],
  backgroundColor: "#ffffff",
  displayValue: true,
});
