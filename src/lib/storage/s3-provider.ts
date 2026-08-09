// Provider S3/R2 per l'astrazione storage (Marco 23/7). S3-compatibile: funziona
// con Cloudflare R2, MinIO self-hosted e AWS S3. L'SDK `@aws-sdk/client-s3` è
// importato in modo DINAMICO e opzionale: questo file compila e il bundle resta
// pulito anche se l'SDK non è installato. Quando Marco configurerà lo storage
// (env STORAGE_* + `npm i @aws-sdk/client-s3`), il provider diventa operativo.
//
// Codice SOLO server (API routes / server actions): non va importato nei client.
import type {
  MetadatiOggetto,
  OggettoElencato,
  PaginaOggetti,
  PutOptions,
  StorageEnv,
  StorageProvider,
  StoredObject,
} from "@/lib/storage";

// Carica l'SDK a runtime con import dinamico: resta fuori dal bundle iniziale e
// viene caricato solo quando si legge/scrive davvero su R2. @aws-sdk/client-s3 è
// ora una dipendenza vera del progetto.
const loadS3Sdk = async (): Promise<any> => {
  try {
    return await import("@aws-sdk/client-s3");
  } catch {
    throw new Error(
      "Storage a oggetti: manca @aws-sdk/client-s3. Installalo con `npm i @aws-sdk/client-s3`.",
    );
  }
};

const toBody = (data: Uint8Array | Buffer | string): Uint8Array | string => data;

export class S3StorageProvider implements StorageProvider {
  readonly name = "s3";
  private env: Required<Pick<StorageEnv, "endpoint" | "bucket" | "accessKeyId" | "secretAccessKey">> &
    Pick<StorageEnv, "region" | "publicUrl">;
  private clientPromise: Promise<any> | null = null;

  constructor(env: StorageEnv) {
    if (!env.endpoint || !env.bucket || !env.accessKeyId || !env.secretAccessKey) {
      throw new Error("S3StorageProvider: configurazione env incompleta.");
    }
    this.env = {
      endpoint: env.endpoint,
      bucket: env.bucket,
      accessKeyId: env.accessKeyId,
      secretAccessKey: env.secretAccessKey,
      region: env.region ?? "auto",
      publicUrl: env.publicUrl,
    };
  }

  isConfigured(): boolean {
    return true;
  }

  private async client(): Promise<any> {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const { S3Client } = await loadS3Sdk();
        return new S3Client({
          region: this.env.region,
          endpoint: this.env.endpoint,
          forcePathStyle: true, // R2/MinIO vogliono path-style
          credentials: {
            accessKeyId: this.env.accessKeyId,
            secretAccessKey: this.env.secretAccessKey,
          },
          // ⚠️ UN TENTATIVO SOLO, E NON È UNA RINUNCIA ALLA ROBUSTEZZA (9/8).
          //
          // Senza questa riga vale il valore predefinito dell'SDK, che è **3**
          // (verificato in `@smithy/core`: `DEFAULT_MAX_ATTEMPTS = 3`, con la
          // condizione `attempts < maxAttempts`). Su un 429 o un 503 — cioè
          // proprio quando R2 è sotto carico — una `send()` diventava fino a
          // **tre richieste fatturate** mentre il nostro contatore ne segnava
          // una.
          //
          // Il difetto non era la lentezza: era che **il tetto non limitava la
          // bolletta**. Tutta l'aritmetica («900.000 sotto il milione») aveva
          // dentro un moltiplicatore nascosto fino a 3, quindi la frase «zero
          // addebiti dimostrabile nel caso peggiore» era falsa — e una
          // promessa falsa sui soldi è peggio di un limite più basso.
          //
          // Con un tentativo solo: **una operazione contata è una operazione
          // fatturata**, e il conto torna a essere una promessa.
          //
          // ⚠️ Il prezzo, detto: un guasto passeggero non viene più assorbito
          // in silenzio. Per le SCRITTURE non è grave — dal 9/8 riprovare
          // riusa la prenotazione esistente invece di sbatterci contro, quindi
          // un secondo tentativo dell'utente funziona e non riconta i byte.
          // Per le LETTURE si vede un'immagine rotta che un ricaricamento
          // sistema. Chi vuole ritentare lo decide **sapendo** cosa costa.
          maxAttempts: 1,
          // Cloudflare R2 NON supporta i checksum CRC32 di integrità che le
          // versioni recenti dell'SDK AWS aggiungono di default (→ "XML parse
          // error"). Li chiediamo solo quando strettamente necessari.
          requestChecksumCalculation: "WHEN_REQUIRED",
          responseChecksumValidation: "WHEN_REQUIRED",
        });
      })();
    }
    return this.clientPromise;
  }

  async put(
    key: string,
    data: Uint8Array | Buffer | string,
    opts?: PutOptions,
  ): Promise<StoredObject> {
    const { PutObjectCommand } = await loadS3Sdk();
    const client = await this.client();
    const res = await client.send(
      new PutObjectCommand({
        Bucket: this.env.bucket,
        Key: key,
        Body: toBody(data),
        ContentType: opts?.contentType,
        CacheControl: opts?.cacheControl ?? "public, max-age=31536000, immutable",
        Metadata: opts?.metadata,
      }),
    );
    // ⚠️ L'ETag torna fra virgolette (`"abc123"`): e' cosi' nel protocollo S3.
    // Toglierle qui evita che meta' del codice confronti la forma con le
    // virgolette e meta' quella senza.
    const etag = (res as { ETag?: string } | undefined)?.ETag?.replace(/^"|"$/g, "");
    return { key, url: this.publicUrl(key), etag };
  }

  /**
   * Cosa sa R2 di un oggetto, senza scaricarlo (8/8). **Una operazione Class B.**
   *
   * ⚠️ Distingue «non c'e'» da «non lo so»: se l'oggetto manca torna `null`,
   * ma se R2 non risponde **lancia**. Sono due fatti diversi e il raccoglitore
   * deve poterli distinguere — trattare un guasto di rete come «non c'e'»
   * porterebbe a decidere sul vuoto.
   */
  async head(key: string): Promise<MetadatiOggetto | null> {
    const { HeadObjectCommand } = await loadS3Sdk();
    const client = await this.client();
    try {
      const res = (await client.send(
        new HeadObjectCommand({ Bucket: this.env.bucket, Key: key }),
      )) as { ContentLength?: number; ETag?: string; Metadata?: Record<string, string> };
      return {
        peso: Number(res?.ContentLength ?? 0),
        etag: res?.ETag?.replace(/^"|"$/g, "") ?? null,
        // S3 restituisce i nomi dei metadati in minuscolo.
        sha256: res?.Metadata?.sha256 ?? null,
      };
    } catch (e: unknown) {
      const err = e as { name?: string; $metadata?: { httpStatusCode?: number } };
      if (err?.name === "NotFound" || err?.$metadata?.httpStatusCode === 404) return null;
      throw e;
    }
  }

  async get(key: string): Promise<Uint8Array | null> {
    const { GetObjectCommand } = await loadS3Sdk();
    const client = await this.client();
    try {
      const res = await client.send(
        new GetObjectCommand({ Bucket: this.env.bucket, Key: key }),
      );
      const body = res?.Body;
      if (!body) return null;
      // Body è uno stream (Node) o un web ReadableStream: normalizziamo a bytes.
      if (typeof body.transformToByteArray === "function") {
        return await body.transformToByteArray();
      }
      const chunks: Uint8Array[] = [];
      for await (const chunk of body as AsyncIterable<Uint8Array>) {
        chunks.push(chunk);
      }
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const out = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) {
        out.set(c, off);
        off += c.length;
      }
      return out;
    } catch (e: any) {
      if (e?.name === "NoSuchKey" || e?.$metadata?.httpStatusCode === 404) return null;
      throw e;
    }
  }

  async delete(key: string): Promise<void> {
    const { DeleteObjectCommand } = await loadS3Sdk();
    const client = await this.client();
    await client.send(
      new DeleteObjectCommand({ Bucket: this.env.bucket, Key: key }),
    );
  }

  /**
   * Una pagina di elenco, con peso ed ETag. **Una operazione Class A a chiamata.**
   *
   * ⚠️ LANCIA se R2 non risponde, di proposito: chi riconcilia deve poter
   * distinguere «il bucket e' vuoto» da «non ho potuto guardare».
   */
  async elenca(opts: {
    prefisso?: string;
    max?: number;
    proseguiDa?: string | null;
  }): Promise<PaginaOggetti> {
    const { ListObjectsV2Command } = await loadS3Sdk();
    const client = await this.client();
    const res = (await client.send(
      new ListObjectsV2Command({
        Bucket: this.env.bucket,
        Prefix: opts.prefisso || undefined,
        MaxKeys: Math.min(1000, Math.max(1, opts.max ?? 1000)),
        ContinuationToken: opts.proseguiDa || undefined,
      }),
    )) as {
      Contents?: { Key?: string; Size?: number; ETag?: string; LastModified?: Date }[];
      IsTruncated?: boolean;
      NextContinuationToken?: string;
    };

    const oggetti = (res?.Contents ?? [])
      .map((o) => ({
        chiave: String(o.Key ?? ""),
        peso: Number(o.Size ?? 0),
        etag: o.ETag?.replace(/^"|"$/g, "") ?? null,
        modificatoIl: o.LastModified ?? null,
      }))
      // Le "cartelle" sono chiavi finte che finiscono con `/`: non sono oggetti
      // e non occupano spazio.
      .filter((o) => o.chiave && !o.chiave.endsWith("/"));

    // ⚠️ Il segnalibro si prende SOLO se R2 dice che l'elenco e' troncato.
    // Fidarsi del solo token porterebbe a un giro infinito sull'ultima pagina.
    const proseguiDa = res?.IsTruncated ? (res.NextContinuationToken ?? null) : null;
    return { oggetti, proseguiDa };
  }

  /**
   * Le chiavi sotto un prefisso. Torna elenco vuoto se il bucket non risponde.
   *
   * ⚠️ Contratto INDULGENTE, e resta tale apposta: i due chiamanti sono il
   * recupero delle immagini di un progetto, dove esplodere in faccia a chi sta
   * gia' cercando di rimettere insieme un lavoro non aiuta nessuno e niente
   * viene cancellato in base a questo elenco.
   * ⚠️ **Tronca a `max` senza dirlo.** Per contare, riconciliare o decidere si
   * usa `elenca()`, che pagina e lancia. Questa serve a mostrare, non a contare.
   */
  async list(prefisso: string, max = 100): Promise<string[]> {
    try {
      const pagina = await this.elenca({ prefisso, max });
      return pagina.oggetti.map((o) => o.chiave);
    } catch {
      return [];
    }
  }

  /**
   * Scorre TUTTE le pagine sotto un prefisso, fermandosi al tetto di operazioni.
   *
   * ⚠️ Torna anche `completo`: se le pagine finiscono prima del tetto e' `true`,
   * se il tetto arriva prima e' `false`. Chi riconcilia **deve** guardarlo — un
   * elenco parziale scambiato per completo dichiara orfani migliaia di oggetti
   * veri. `suPagina` viene chiamata prima di chiedere la pagina dopo, cosi' chi
   * chiama puo' contare le operazioni Class A e fermare.
   */
  async elencaTutto(opts: {
    prefisso?: string;
    massimePagine: number;
    suPagina?: (pagina: PaginaOggetti, numero: number) => Promise<void> | void;
  }): Promise<{ oggetti: OggettoElencato[]; completo: boolean; pagine: number }> {
    const oggetti: OggettoElencato[] = [];
    let proseguiDa: string | null = null;
    let pagine = 0;
    do {
      const pagina: PaginaOggetti = await this.elenca({
        prefisso: opts.prefisso,
        max: 1000,
        proseguiDa,
      });
      pagine += 1;
      oggetti.push(...pagina.oggetti);
      await opts.suPagina?.(pagina, pagine);
      proseguiDa = pagina.proseguiDa;
      if (pagine >= opts.massimePagine) {
        return { oggetti, completo: proseguiDa === null, pagine };
      }
    } while (proseguiDa);
    return { oggetti, completo: true, pagine };
  }

  publicUrl(key: string): string {
    const base = (this.env.publicUrl ?? `${this.env.endpoint}/${this.env.bucket}`).replace(
      /\/+$/,
      "",
    );
    return `${base}/${key.replace(/^\/+/, "")}`;
  }
}
