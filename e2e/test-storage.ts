// Test dell'astrazione storage (Marco 23/7): senza env → provider "null"; la
// logica isStorageConfigured; put() del null provider rifiuta con messaggio chiaro.
import {
  getStorage,
  isStorageConfigured,
  __resetStorageCache,
} from "@/lib/storage";

let ok = true;
const check = (c: boolean, l: string) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

async function main() {
  delete process.env.STORAGE_ENDPOINT;
  delete process.env.STORAGE_BUCKET;
  delete process.env.STORAGE_ACCESS_KEY;
  delete process.env.STORAGE_SECRET_KEY;
  __resetStorageCache();

  const s = getStorage();
  check(s.name === "null", `provider senza env è "null" (è "${s.name}")`);
  check(s.isConfigured() === false, "isConfigured() === false senza env");
  check(isStorageConfigured({}) === false, "isStorageConfigured({}) false");
  check(
    isStorageConfigured({ endpoint: "https://x", bucket: "b", accessKeyId: "k", secretAccessKey: "s" }) === true,
    "isStorageConfigured(env completa) true",
  );
  check(
    isStorageConfigured({ endpoint: "https://x", bucket: "b" }) === false,
    "isStorageConfigured(env parziale) false",
  );

  const g = await s.get("qualsiasi");
  check(g === null, "null provider get() → null");
  await s.delete("qualsiasi");
  let threw = false;
  try { await s.put("k", "dati"); } catch (e: any) { threw = /non configurato/i.test(String(e.message)); }
  check(threw, "null provider put() lancia 'non configurato'");

  // provider S3 quando le env ci sono (senza SDK installato: put deve dire di
  // installarlo, NON crashare all'istanziazione)
  process.env.STORAGE_ENDPOINT = "https://acc.r2.cloudflarestorage.com";
  process.env.STORAGE_BUCKET = "immaginia";
  process.env.STORAGE_ACCESS_KEY = "k";
  process.env.STORAGE_SECRET_KEY = "s";
  __resetStorageCache();
  const s3 = getStorage();
  check(s3.name === "s3", `con env completa il provider è "s3" (è "${s3.name}")`);
  check(s3.publicUrl("thumbs/x.jpg").includes("immaginia/thumbs/x.jpg"), "publicUrl compone la chiave");
  // Con l'SDK installato e un endpoint fittizio, put() deve comunque FALLIRE
  // (tenta davvero la connessione) — non deve andare a buon fine con dati falsi.
  let threw2 = false;
  try { await s3.put("k", "dati"); } catch { threw2 = true; }
  check(threw2, "S3 put() con endpoint fittizio fallisce (tenta davvero)");

  console.log(ok ? "\n✅ STORAGE OK" : "\n❌ STORAGE FALLITO");
  process.exit(ok ? 0 : 1);
}
main();
