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
      { file: "config.json", bytes: 81, sha256: "561965f7aa366c48b95ab1c24220d59a718df4025c2ecb359dd5736ceb49e912" },
      { file: "preprocessor_config.json", bytes: 389, sha256: "a79663b311d8404dfb329f7b45bc9f970a0c155aeedae8ac15b6b77d76789613" },
      { file: "onnx/model_fp16.onnx", bytes: 98_484_532, sha256: "eff9216bb2f9d3f023d9c2b7196845a7485739ab1f231593633e4d2344ffc516" },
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
