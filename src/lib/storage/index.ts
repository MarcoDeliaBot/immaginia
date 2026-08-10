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
  /**
   * Metadati utente scritti sull'oggetto (8/8). Serve a `scriviConTetto` per
   * marcare l'oggetto con il suo sha256: senza, il raccoglitore non ha modo di
   * riconoscere «e' arrivato proprio quello che avevo prenotato» e dovrebbe
   * lasciare ambigua ogni prenotazione, per sempre.
   * ⚠️ Le chiavi diventano intestazioni `x-amz-meta-*`: solo ASCII, minuscole.
   */
  metadata?: Record<string, string>;
}

export interface StoredObject {
  /** chiave dell'oggetto nel bucket (es. "thumbs/<projectId>.jpg") */
  key: string;
  /** URL pubblica per servire l'oggetto (CDN se STORAGE_PUBLIC_URL è impostata) */
  url: string;
  /**
   * L'ETag restituito da R2 (8/8). ⚠️ Prima non c'era, e `storage-guard.ts`
   * lo leggeva lo stesso con un cast: `user_file.etag` finiva **sempre a NULL**
   * senza che niente lo segnalasse. Una colonna che non si riempie mai e' peggio
   * di una colonna che manca — sembra un dato, e non lo e'.
   */
  etag?: string;
}

/** Un oggetto come lo descrive un elenco: chiave, peso, ETag. */
export interface OggettoElencato {
  chiave: string;
  peso: number;
  etag: string | null;
  modificatoIl: Date | null;
}

/**
 * Una pagina di elenco (8/8).
 *
 * ⚠️ `proseguiDa` esiste perche' il vecchio `list()` **troncava in silenzio**:
 * chiedeva al massimo 1000 chiavi e restituiva un elenco che sembrava completo.
 * Su un bucket con 40.000 oggetti una riconciliazione avrebbe concluso «ci sono
 * 1000 file» e dichiarato orfano tutto il resto. Un elenco parziale che non
 * dichiara di esserlo e' peggio di un errore.
 */
export interface PaginaOggetti {
  oggetti: OggettoElencato[];
  /** Il segnalibro per la pagina dopo. `null` = l'elenco e' finito davvero. */
  proseguiDa: string | null;
}

/** Cosa sa R2 di un oggetto, senza scaricarlo. Una operazione Class B. */
export interface MetadatiOggetto {
  peso: number;
  etag: string | null;
  /**
   * Lo sha256 che abbiamo scritto NOI nei metadati al momento del PUT.
   * ⚠️ `null` per ogni oggetto caricato prima dell'8/8: quelli restano
   * indecidibili, ed e' giusto che il raccoglitore li lasci ambigui invece di
   * inventarsi una conferma.
   */
  sha256: string | null;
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
  /**
   * Una pagina di elenco, con peso ed ETag (8/8). **Una operazione Class A.**
   *
   * ⚠️ Al contrario di `list()`, questa **LANCIA** se R2 non risponde. E' la
   * differenza che conta per una riconciliazione: `list()` risponde «elenco
   * vuoto» sia quando il bucket e' vuoto sia quando e' irraggiungibile, e chi
   * conta gli orfani leggerebbe un guasto di rete come «non c'e' niente».
   */
  elenca?(opts: {
    prefisso?: string;
    max?: number;
    proseguiDa?: string | null;
  }): Promise<PaginaOggetti>;
  /**
   * I metadati di un oggetto senza scaricarlo (8/8). Una operazione Class B.
   * `null` = non c'e'. Un guasto di R2 **lancia**: «non lo so» non e' «non c'e'».
   */
  head?(chiave: string): Promise<MetadatiOggetto | null>;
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
  // ─────────────────────────────────────────────────────────────────────────
  // ⚠️ QUESTA SOLLEVA, E FINO AL 10/8 ERA UN `no-op` SILENZIOSO.
  //
  // Trovata preparando la prova a fuoco del cestino (voce 79). `potaCestino`
  // conta un file come **tolto** se `storage.delete()` non solleva, e subito
  // dopo cancella righe, contatori e progetto. Con un `delete()` che non fa
  // niente e riesce lo stesso, la potatura concludeva che il file era sparito
  // e distruggeva **l'unica traccia** di un oggetto rimasto nel bucket:
  // pagato per sempre e irraggiungibile.
  //
  // ⚠️ Non e' un problema del solo ambiente di prova. Se le `STORAGE_*`
  // mancassero in produzione — una rotazione, un errore di battitura, un
  // deploy senza variabili — la corsa notturna farebbe esattamente questo, in
  // silenzio e ogni notte.
  //
  // Che il no-op fosse l'anomalia lo dicono i chiamanti, scritti tutti
  // aspettandosi il contrario: `cestino-pota.ts` («un file che non si cancella
  // NON blocca il resto, e la sua riga RESTA: cosi' il giro dopo riprova») e
  // `immagini-generate.ts` («perdere la riga qui vorrebbe dire perdere l'unica
  // traccia»). Quelle `catch` esistono per un errore che non arrivava mai.
  //
  // E `put()`, dieci righe piu' su, solleva da sempre: scrivere rifiutava ad
  // alta voce, cancellare fingeva di riuscire.
  // ─────────────────────────────────────────────────────────────────────────
  async delete(): Promise<void> {
    throw new Error(
      "Storage oggetti non configurato: impostare le env STORAGE_* e installare @aws-sdk/client-s3.",
    );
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
