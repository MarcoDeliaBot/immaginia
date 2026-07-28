// Provider S3/R2 per l'astrazione storage (Marco 23/7). S3-compatibile: funziona
// con Cloudflare R2, MinIO self-hosted e AWS S3. L'SDK `@aws-sdk/client-s3` è
// importato in modo DINAMICO e opzionale: questo file compila e il bundle resta
// pulito anche se l'SDK non è installato. Quando Marco configurerà lo storage
// (env STORAGE_* + `npm i @aws-sdk/client-s3`), il provider diventa operativo.
//
// Codice SOLO server (API routes / server actions): non va importato nei client.
import type {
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
    await client.send(
      new PutObjectCommand({
        Bucket: this.env.bucket,
        Key: key,
        Body: toBody(data),
        ContentType: opts?.contentType,
        CacheControl: opts?.cacheControl ?? "public, max-age=31536000, immutable",
      }),
    );
    return { key, url: this.publicUrl(key) };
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

  /** Le chiavi sotto un prefisso. Torna elenco vuoto se il bucket non risponde. */
  async list(prefisso: string, max = 100): Promise<string[]> {
    try {
      const { ListObjectsV2Command } = await loadS3Sdk();
      const client = await this.client();
      const res = await client.send(
        new ListObjectsV2Command({
          Bucket: this.env.bucket,
          Prefix: prefisso,
          MaxKeys: Math.min(1000, Math.max(1, max)),
        }),
      );
      const contenuti = (res?.Contents ?? []) as { Key?: string }[];
      return contenuti
        .map((o) => String(o.Key ?? ""))
        .filter((k) => k && !k.endsWith("/"));
    } catch {
      // Un recupero che fallisce deve dire «non trovo niente», non esplodere
      // in faccia a chi sta gia' cercando di rimettere insieme un lavoro.
      return [];
    }
  }

  publicUrl(key: string): string {
    const base = (this.env.publicUrl ?? `${this.env.endpoint}/${this.env.bucket}`).replace(
      /\/+$/,
      "",
    );
    return `${base}/${key.replace(/^\/+/, "")}`;
  }
}
