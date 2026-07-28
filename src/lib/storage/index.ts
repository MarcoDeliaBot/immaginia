// Astrazione storage oggetti (Marco 23/7). Prepara il terreno per togliere i
// BLOB pesanti (thumbnail base64, JSON progetti) da Postgres e metterli su uno
// storage a oggetti S3-compatibile (Cloudflare R2, MinIO self-hosted, AWS S3…).
//
// COME SI ATTIVA (serve una chiave di Marco — 🔑): impostare le env
//   STORAGE_ENDPOINT   (es. https://<account>.r2.cloudflarestorage.com)
//   STORAGE_REGION     (es. auto per R2, us-east-1 per S3)
//   STORAGE_BUCKET     (nome del bucket)
//   STORAGE_ACCESS_KEY / STORAGE_SECRET_KEY
//   STORAGE_PUBLIC_URL (opz. — base URL pubblica/CDN per servire gli oggetti)
// e installare `@aws-sdk/client-s3` (import dinamico, non appesantisce il bundle
// finché non è configurato).
//
// Finché NON è configurato, getStorage() ritorna un provider "null" con
// isConfigured() === false: i chiamanti continuano col comportamento attuale
// (blob inline nel DB), senza rompere nulla. L'astrazione è pronta; il cablaggio
// dei singoli percorsi (upload, autosave, thumbnail) è un passo successivo.

import { S3StorageProvider } from "@/lib/storage/s3-provider";

export interface PutOptions {
  contentType?: string;
  cacheControl?: string;
}

export interface StoredObject {
  /** chiave dell'oggetto nel bucket (es. "thumbs/<projectId>.jpg") */
  key: string;
  /** URL pubblica per servire l'oggetto (CDN se STORAGE_PUBLIC_URL è impostata) */
  url: string;
}

export interface StorageProvider {
  readonly name: string;
  /** true solo se le env necessarie sono presenti e valide */
  isConfigured(): boolean;
  put(
    key: string,
    data: Uint8Array | Buffer | string,
    opts?: PutOptions,
  ): Promise<StoredObject>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
  /** URL pubblica dell'oggetto (non garantisce che esista) */
  publicUrl(key: string): string;
  /**
   * Elenca le chiavi che iniziano per `prefisso` (28/7).
   *
   * Serve al recupero: quando un progetto perde il riferimento a un'immagine,
   * il FILE resta nel bucket sotto `assets/<idProgetto>/`. Senza un elenco,
   * l'unico modo di ritrovarlo è aprire la console di Cloudflare e cercare a
   * mano fra le cartelle — che è esattamente ciò che non si può chiedere a
   * qualcuno a cui è appena sparita una foto.
   */
  list?(prefisso: string, max?: number): Promise<string[]>;
}

// Provider "non configurato": nessun bucket. Consente ai chiamanti di rilevare
// l'assenza di storage (isConfigured === false) e fare fallback al DB inline.
class NullStorageProvider implements StorageProvider {
  readonly name = "null";
  isConfigured(): boolean {
    return false;
  }
  async put(): Promise<StoredObject> {
    throw new Error(
      "Storage oggetti non configurato: impostare le env STORAGE_* e installare @aws-sdk/client-s3.",
    );
  }
  async get(): Promise<Uint8Array | null> {
    return null;
  }
  async delete(): Promise<void> {
    /* no-op */
  }
  publicUrl(key: string): string {
    return key;
  }
}

export interface StorageEnv {
  endpoint?: string;
  region?: string;
  bucket?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  publicUrl?: string;
}

export const readStorageEnv = (): StorageEnv => ({
  endpoint: process.env.STORAGE_ENDPOINT,
  region: process.env.STORAGE_REGION,
  bucket: process.env.STORAGE_BUCKET,
  accessKeyId: process.env.STORAGE_ACCESS_KEY,
  secretAccessKey: process.env.STORAGE_SECRET_KEY,
  publicUrl: process.env.STORAGE_PUBLIC_URL,
});

// ─────────────────────────────────────────────────────────────────────────────
// `STORAGE_PUBLIC_URL` È OBBLIGATORIA (28/7 — segnalazione di Marco: «quando
// apro qualunque progetto le immagini spariscono»).
//
// Prima non lo era, e questo era il difetto: senza di lei `publicUrl()` ripiega
// sull'**endpoint API** di R2 (`…r2.cloudflarestorage.com/<bucket>/…`), che a
// una richiesta non firmata risponde 401. Il sistema si considerava
// configurato, spostava le immagini fuori dal database e scriveva nel progetto
// un indirizzo **che nessun browser può aprire**. Il disegno restava intatto,
// le immagini sparivano — e non c'era nessun avviso, perché il caricamento su
// R2 riusciva benissimo: a fallire era la lettura, altrove, dopo.
//
// La regola che ne esce, ed è la stessa già scritta nella bonifica: **meglio
// pesante che mancante**. Senza un indirizzo pubblico verificato le immagini
// restano in linea nel progetto — costa egress, ma si vedono. Un'immagine che
// non si apre non è un risparmio: è un lavoro perso.
// ─────────────────────────────────────────────────────────────────────────────
export const isStorageConfigured = (env: StorageEnv = readStorageEnv()): boolean =>
  Boolean(
    env.endpoint &&
      env.bucket &&
      env.accessKeyId &&
      env.secretAccessKey &&
      env.publicUrl?.trim(),
  );

let cached: StorageProvider | null = null;

/**
 * Ritorna il provider di storage attivo. S3/R2 se le env sono complete,
 * altrimenti il provider "null" (isConfigured === false → fallback inline).
 * Il provider S3 è caricato in modo pigro per non trascinare l'SDK quando non
 * serve.
 */
export const getStorage = (): StorageProvider => {
  if (cached) return cached;
  const env = readStorageEnv();
  if (isStorageConfigured(env)) {
    // Import statico della CLASSE: è leggera e importa l'SDK AWS solo in modo
    // dinamico dentro i suoi metodi, quindi il bundle resta pulito finché non
    // si legge/scrive davvero (e solo se lo storage è configurato).
    cached = new S3StorageProvider(env);
  } else {
    cached = new NullStorageProvider();
  }
  return cached;
};

/** Solo per i test: azzera la cache del provider. */
export const __resetStorageCache = () => {
  cached = null;
};
