// ─────────────────────────────────────────────────────────────────────────────
// SALVARE E RIAPRIRE UN PROGETTO VIDEO (28/7).
//
// ── IL PROBLEMA CHE RISOLVE ──
// Prima le clip tenevano un `File` in memoria. Un `File` non si serializza:
// bastava ricaricare la pagina per perdere il montaggio, e "salva progetto"
// non poteva esistere. Era la ragione per cui lo Studio Video sembrava una
// demo — perché, di fatto, lo era.
//
// ── PERCHÉ IndexedDB E NON IL DATABASE ──
// I filmati pesano decine o centinaia di megabyte. Mandarli su Postgres è
// esattamente ciò che il 27/7 ha esaurito la quota di trasferimento di Neon
// (vedi `scripts/db-egress-audit.mjs`, che esiste per quello). E mandarli su
// R2 a ogni modifica costerebbe un caricamento completo per ogni prova.
// I byte restano sul computer di chi lavora — coerente con la scelta
// privacy-first del resto dell'editor, dove i modelli AI girano nel browser e
// nessun file esce.
//
// Il DOCUMENTO invece è piccolo (JSON): sta in `localStorage`, così l'ultimo
// progetto si riapre da solo. Gli asset stanno in IndexedDB, indicizzati per
// `assetId` — il documento contiene solo quel riferimento.
//
// ── IL LIMITE, DETTO SUBITO ──
// Un progetto salvato così vive su QUEL browser. Non segue l'utente su un
// altro computer. È un limite reale e voluto per ora: il passo successivo è
// caricare gli asset su R2 (già configurato in produzione) e tenere il
// documento nel database, che è un lavoro a sé.
// ─────────────────────────────────────────────────────────────────────────────

import { daMusicaLegacy, type TracciaAudio } from "../durata/audio";
import type { VideoProject } from "./types";

const DB_NAME = "immaginia-video";
// 396: v2 aggiunge lo store del cestino audio (le tracce cestinate
// sopravvivono alla sessione, con scadenza).
const DB_VERSION = 2;
const STORE_ASSETS = "assets";
const STORE_CESTINO = "cestino_audio";
const DOC_KEY = "immaginia.video.project";

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB non disponibile"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ASSETS)) {
        db.createObjectStore(STORE_ASSETS);
      }
      if (!db.objectStoreNames.contains(STORE_CESTINO)) {
        db.createObjectStore(STORE_CESTINO);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB non apribile"));
  });

const tx = async <T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("operazione fallita"));
    t.oncomplete = () => db.close();
  });
};

/** Mette un file nel deposito e torna la chiave con cui ritrovarlo. */
export const putAsset = async (assetId: string, file: Blob): Promise<void> => {
  await tx(STORE_ASSETS, "readwrite", (s) => s.put(file, assetId));
};

export const getAsset = async (assetId: string): Promise<Blob | null> => {
  try {
    const b = await tx<Blob | undefined>(STORE_ASSETS, "readonly", (s) => s.get(assetId));
    return b ?? null;
  } catch {
    return null;
  }
};

export const deleteAsset = async (assetId: string): Promise<void> => {
  try {
    await tx(STORE_ASSETS, "readwrite", (s) => s.delete(assetId));
  } catch {
    /* un asset che non si cancella non deve impedire di lavorare */
  }
};

// ── VOCE 165-t4 (396): IL CESTINO AUDIO PERSISTE ── una riga per traccia
// cestinata (chiave = traccia.id), con la data del cestinamento per la
// scadenza. I BYTE restano nello store asset: la riga del cestino è il
// richiamo, non la copia.
export interface RigaCestinoAudio {
  traccia: TracciaAudio;
  durataSorgente: number;
  cestinatoAt: number;
}

export const salvaCestinoAudio = async (
  traccia: TracciaAudio,
  durataSorgente: number,
): Promise<void> => {
  await tx(STORE_CESTINO, "readwrite", (s) =>
    s.put({ traccia, durataSorgente, cestinatoAt: Date.now() } satisfies RigaCestinoAudio, traccia.id),
  );
};

export const leggiCestinoAudio = async (): Promise<RigaCestinoAudio[]> => {
  try {
    const righe = await tx<RigaCestinoAudio[]>(STORE_CESTINO, "readonly", (s) => s.getAll() as IDBRequest<RigaCestinoAudio[]>);
    return righe ?? [];
  } catch {
    // il cestino che non si legge non deve impedire di lavorare: si torna
    // vuoto (la sessione nasce senza cestino, come prima della 396)
    return [];
  }
};

export const cancellaCestinoAudio = async (id: string): Promise<void> => {
  try {
    await tx(STORE_CESTINO, "readwrite", (s) => s.delete(id));
  } catch {
    /* una riga che non si cancella riproverà alla prossima apertura */
  }
};

/**
 * Toglie dal deposito gli asset che nessuna clip usa più.
 *
 * Senza questo, ogni file importato e poi rimosso resterebbe su disco per
 * sempre: dopo qualche prova il browser comincia a rifiutare le scritture, e
 * il messaggio che dà non fa capire il perché.
 */
export const pruneAssets = async (project: VideoProject): Promise<void> => {
  try {
    const usati = new Set<string>(project.clips.map((c) => c.assetId));
    // voce 160: le tracce audio sono byte come le clip — i loro asset non
    // sono orfani, e cancellarli vorrebbe dire riaprire un progetto muto
    for (const traccia of project.audioTracks ?? []) usati.add(traccia.assetId);
    if (project.music) usati.add(project.music.assetId);
    const chiavi = await tx<IDBValidKey[]>(STORE_ASSETS, "readonly", (s) => s.getAllKeys());
    for (const k of chiavi) {
      if (typeof k === "string" && !usati.has(k)) await deleteAsset(k);
    }
  } catch {
    /* la pulizia è un'ottimizzazione, non deve poter rompere il salvataggio */
  }
};

/** Salva il documento. Piccolo: solo metadati e testi. */
export const saveProjectDoc = (project: VideoProject): boolean => {
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.setItem(
      DOC_KEY,
      JSON.stringify({ ...project, updatedAt: Date.now() }),
    );
    return true;
  } catch {
    // Quota piena o modalità privata: si dice, non si finge che sia andata.
    return false;
  }
};

export const loadProjectDoc = (): VideoProject | null => {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(DOC_KEY);
    if (!raw) return null;
    const doc = JSON.parse(raw) as VideoProject;
    // Un documento di una versione futura non si apre a metà: meglio ricominciare
    // che mostrare un progetto con pezzi mancanti e non dirlo.
    if (!doc || doc.version !== 1 || !Array.isArray(doc.clips)) return null;
    if (!Array.isArray(doc.overlays)) doc.overlays = [];
    // VOCE 160 — la migrazione della musica: un documento salvato con la
    // musica di una volta sola si riapre con la sua traccia, al posto giusto
    // del modello nuovo. Senza questo passaggio chi ha lavorato ieri
    // ritroverebbe oggi un progetto muto, e non saprebbe nemmeno perché.
    if (!doc.audioTracks?.length && doc.music) {
      doc.audioTracks = [daMusicaLegacy(doc.music)].filter(
        (t): t is NonNullable<typeof t> => t !== null,
      );
    }
    return doc;
  } catch {
    return null;
  }
};

export const clearProjectDoc = (): void => {
  try {
    localStorage.removeItem(DOC_KEY);
  } catch {
    /* niente da fare, e non è un errore da mostrare */
  }
};
