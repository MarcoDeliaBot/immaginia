// ─────────────────────────────────────────────────────────────────────────────
// Self-host del modello RIMUOVI SFONDO — BiRefNet_lite (licenza MIT, general-
// purpose: funziona su QUALSIASI soggetto, non solo i ritratti come MODNet).
//
// Il peso ONNX fp16 (~114 MB) SUPERA il limite di 100 MB per file di GitHub,
// quindi NON è committato nel repo. Lo scarichiamo QUI, a build-time: su Vercel
// (e in locale con rete libera) Hugging Face è raggiungibile, il file finisce
// in public/models/… ed è servito dal NOSTRO dominio come per MODNet — niente
// dipendenza da CDN a runtime.
//
// Robustezza: se il download non riesce (rete bloccata, HF giù) NON blocchiamo
// il build. A runtime transformers.js ripiega sull'hub HF (allowRemoteModels =
// true in transformers-runtime.ts): la feature resta funzionante, solo meno
// "self-hosted" finché il prossimo build non riesce a scaricarlo.
// ─────────────────────────────────────────────────────────────────────────────
import { createWriteStream, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { dirname, join } from "node:path";

const REL = "public/models/onnx-community/BiRefNet_lite/onnx/model_fp16.onnx";
const SRC =
  "https://huggingface.co/onnx-community/BiRefNet_lite/resolve/main/onnx/model_fp16.onnx?download=true";
// il file atteso è ~114 MB; sotto i 50 MB è sicuramente un download incompleto
const MIN_BYTES = 50_000_000;

const dest = join(process.cwd(), REL);
const tmp = `${dest}.part`;

async function main() {
  if (existsSync(dest) && statSync(dest).size > MIN_BYTES) {
    console.log(`[fetch-model] BiRefNet già presente (${statSync(dest).size} byte) — salto.`);
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  console.log("[fetch-model] scarico BiRefNet_lite fp16 da Hugging Face…");
  const res = await fetch(SRC, { redirect: "follow" });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(tmp));
  const size = statSync(tmp).size;
  if (size < MIN_BYTES) {
    try { unlinkSync(tmp); } catch {}
    throw new Error(`file troppo piccolo (${size} byte)`);
  }
  renameSync(tmp, dest); // pubblicazione atomica
  console.log(`[fetch-model] ok: ${size} byte → ${REL}`);
}

main().catch((e) => {
  try { if (existsSync(tmp)) unlinkSync(tmp); } catch {}
  console.warn(
    `[fetch-model] modello NON scaricato (${e.message}). ` +
      "Il build continua: a runtime si usa l'hub HF come fallback.",
  );
  // exit 0: mai bloccare il build per questo
});
