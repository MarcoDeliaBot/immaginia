type ModelAsset = {
  file: string;
  bytes: number;
  sha256: string;
};

type VerifiedModel = {
  revision: string;
  assets: readonly ModelAsset[];
};

export const VERIFIED_MODELS = {
  "studioludens/birefnet-lite-512": {
    revision: "4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7",
    assets: [
      { file: "config.json", bytes: 82, sha256: "8cd623ca0304697e28bcf7bb5678bca3916eb9368f77903a3d876a304d431606" },
      { file: "preprocessor_config.json", bytes: 390, sha256: "3229021e2c11386fc2566d6db84cc51f92ff924b70a50273b49c45849b131ed0" },
      { file: "onnx/model_fp16.onnx", bytes: 98_484_532, sha256: "eff9216bb2f9d3f023d9c2b7196845a7485739ab1f231593633e4d2344ffc516" },
    ],
  },
  "Xenova/whisper-tiny": {
    revision: "5332fcc35e32a33b86612b9a57a89be7906102b1",
    assets: [
      { file: "config.json", bytes: 2_401, sha256: "60fc7d5f35695792ba3eb582127ac09867ed861773d6ee68887166e5b022b91a" },
      { file: "generation_config.json", bytes: 3_963, sha256: "abe379396f45a12acf89cc6571a2f1dccd43c2e870e4a2d8e55b86450ebe5d0c" },
      { file: "preprocessor_config.json", bytes: 353, sha256: "86c752c0f26ae2cc92699a1805eb66366b01c9260b7d31c7bd142d6b9e56017a" },
      { file: "tokenizer.json", bytes: 2_595_318, sha256: "2eda9a75eb73d43029e4f99fb86729210e151481214e09899fd34e8ca83bbfa6" },
      { file: "tokenizer_config.json", bytes: 295_672, sha256: "8093b880503a60ceaaaa808c6006cbbb21c037b7a200b22362554d29efcd6aed" },
      { file: "onnx/encoder_model_quantized.onnx", bytes: 10_124_910, sha256: "fd9d995b9dcb0520f0dbf6cf68651af639fc385f594d9d876e69ca2802dc438e" },
      { file: "onnx/decoder_model_merged_quantized.onnx", bytes: 30_727_765, sha256: "6c0c125986b007d2e3734bec84c18bda0152071b90b87fadac6d7764499927a0" },
    ],
  },
} as const satisfies Record<string, VerifiedModel>;

export type VerifiedModelId = keyof typeof VERIFIED_MODELS;

const pending = new Map<VerifiedModelId, Promise<void>>();

const digest = async (bytes: ArrayBuffer): Promise<string> =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const verify = async (response: Response, asset: ModelAsset, label: string) => {
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== asset.bytes) {
    throw new Error(`Modello ${label} non valido: ${bytes.byteLength} byte, attesi ${asset.bytes}.`);
  }
  const actual = await digest(bytes);
  if (actual !== asset.sha256) {
    throw new Error(`Modello ${label} non valido: impronta SHA-256 diversa.`);
  }
  return bytes;
};

async function populateVerifiedCache(modelId: VerifiedModelId, cacheKey: string) {
  if (typeof caches === "undefined" || !crypto?.subtle) {
    throw new Error("Il browser non supporta la cache verificata richiesta dai modelli AI.");
  }

  const model = VERIFIED_MODELS[modelId];
  const cache = await caches.open(cacheKey);

  for (const asset of model.assets) {
    const url = `https://huggingface.co/${modelId}/resolve/${model.revision}/${asset.file}`;
    const cached = await cache.match(url);
    if (cached) {
      try {
        await verify(cached, asset, `${modelId}/${asset.file}`);
        continue;
      } catch {
        await cache.delete(url);
      }
    }

    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) {
      throw new Error(`Download modello ${modelId}/${asset.file} fallito: HTTP ${response.status}.`);
    }
    const bytes = await verify(response, asset, `${modelId}/${asset.file}`);
    const headers = new Headers(response.headers);
    headers.set("content-length", String(bytes.byteLength));
    await cache.put(url, new Response(bytes, { status: 200, headers }));
  }
}

export function ensureVerifiedModel(modelId: VerifiedModelId, cacheKey: string) {
  let promise = pending.get(modelId);
  if (!promise) {
    promise = populateVerifiedCache(modelId, cacheKey).catch((error) => {
      pending.delete(modelId);
      throw error;
    });
    pending.set(modelId, promise);
  }
  return promise;
}
