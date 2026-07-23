// ─────────────────────────────────────────────────────────────────────────────
// DIAGNOSI STORAGE — pubblica ma SENZA SEGRETI (Marco 23/7). Serve a capire dal
// vivo, in produzione, se le env STORAGE_* sono DAVVERO presenti nella funzione
// deployata (causa numero uno di "bucket vuoto": le env aggiunte su Vercel non
// vengono applicate finché non parte un nuovo deploy, o sono sull'ambiente
// sbagliato). Espone SOLO booleani "questa env è impostata?": nessun valore,
// nessuna chiave, nessun endpoint. Non fa NESSUNA chiamata a R2, quindi non è
// abusabile per generare scritture. Il round-trip vero (put/get/delete) sta
// nell'endpoint admin protetto /api/admin/storage-health.
// ─────────────────────────────────────────────────────────────────────────────
import { readStorageEnv, isStorageConfigured } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = readStorageEnv();
  const set = (v?: string) => Boolean(v && v.trim());
  return Response.json(
    {
      ok: true,
      // "configured" = tutte le env indispensabili presenti (endpoint, bucket,
      // access key, secret). Se è false ma qui sotto vedi che mancano solo
      // alcune, sai ESATTAMENTE quale reimpostare su Vercel.
      configured: isStorageConfigured(env),
      env: {
        STORAGE_ENDPOINT: set(env.endpoint),
        STORAGE_REGION: set(env.region),
        STORAGE_BUCKET: set(env.bucket),
        STORAGE_ACCESS_KEY: set(env.accessKeyId),
        STORAGE_SECRET_KEY: set(env.secretAccessKey),
        STORAGE_PUBLIC_URL: set(env.publicUrl),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
