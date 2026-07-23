// ─────────────────────────────────────────────────────────────────────────────
// Self-host del modello RIMUOVI SFONDO — BiRefNet Lite 512 browser-ready
// (licenza MIT, general-purpose: funziona su QUALSIASI soggetto, non solo i
// ritratti come MODNet).
//
// Il peso ONNX fp16 (~98.5 MB) è troppo grande per essere mantenuto nel repo,
// quindi NON è committato nel repo. Lo scarichiamo QUI, a build-time: su Vercel
// (e in locale con rete libera) Hugging Face è raggiungibile, il file finisce
// in public/models/… ed è servito dal NOSTRO dominio come per MODNet — niente
// dipendenza da CDN a runtime.
//
// La variante upstream a 1024 px esauriva la memoria del runtime WASM nel
// browser (`OrtRun(): std::bad_alloc`). Questa conversione a 512 px riduce di
// 4× i tensori intermedi e mantiene la stessa architettura/qualità BiRefNet.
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

const REL = "public/models/studioludens/birefnet-lite-512/onnx/model_fp16.onnx";
const SRC =
  "https://huggingface.co/studioludens/birefnet-lite-512/resolve/main/onnx/model_fp16.onnx?download=true";
// il file atteso è ~98.5 MB; sotto i 50 MB è sicuramente un download incompleto
const MIN_BYTES = 50_000_000;

const dest = join(process.cwd(), REL);
const tmp = `${dest}.part`;

async function main() {
  if (existsSync(dest) && statSync(dest).size > MIN_BYTES) {
    console.log(`[fetch-model] BiRefNet già presente (${statSync(dest).size} byte) — salto.`);
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  console.log("[fetch-model] scarico BiRefNet Lite 512 fp16 da Hugging Face…");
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
