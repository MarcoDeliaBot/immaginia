// ─────────────────────────────────────────────────────────────────────────────
// SELF-HOST DEI MODELLI AI — scaricati a build-time, serviti dal nostro dominio.
//
// Nato il 24/7 per il solo «rimuovi sfondo»; generalizzato il 26/7 quando i
// sottotitoli hanno aggiunto Whisper. Un secondo script copiaincollato sarebbe
// stato il modo più veloce per far divergere le due logiche di ripiego: qui
// c'è **un elenco** e una sola procedura di download.
//
// Perché self-hostare invece di lasciar fare all'hub di Hugging Face:
// · alla prima esecuzione l'utente non aspetta un dominio terzo che non ha
//   scelto, e non gli si comunica il suo indirizzo IP;
// · se domani l'hub cambia percorso o va giù, la funzione continua a esistere.
//
// **Il build non si ferma mai per un download mancato.** A runtime
// transformers.js ha `allowRemoteModels = true` (`lib/transformers-runtime.ts`)
// e ripiega sull'hub: la funzione resta viva, solo meno self-hostata finché il
// build successivo non riesce. Un deploy bloccato perché una CDN esterna aveva
// il singhiozzo sarebbe un danno peggiore del problema che risolve.
//
// I pesi NON sono committati: sono decine di MB e cambiano solo quando
// cambiamo modello. `public/models/**/*.onnx` è escluso da Git.
// ─────────────────────────────────────────────────────────────────────────────
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
  statSync,
  unlinkSync,
} from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { dirname, join } from "node:path";

const HF = "https://huggingface.co";

/**
 * Ogni voce dichiara anche una **dimensione minima attesa**: un file che
 * arriva troncato è peggio di un file assente, perché ha l'aria di essere a
 * posto e fallisce solo davanti all'utente. Sotto la soglia si butta.
 */
const ASSETS = [
  // ── Rimuovi sfondo: BiRefNet Lite 512, licenza MIT, qualsiasi soggetto ──
  // La variante upstream a 1024 px esauriva la memoria del runtime WASM nel
  // browser (`OrtRun(): std::bad_alloc`): questa riduce di 4× i tensori
  // intermedi mantenendo la stessa architettura.
  {
    group: "rimuovi sfondo (BiRefNet Lite 512)",
    repo: "studioludens/birefnet-lite-512",
    file: "onnx/model_fp16.onnx",
    minBytes: 50_000_000,
  },

  // ── Sottotitoli: Whisper tiny quantizzato ──
  // Servono anche i file di configurazione, non solo i pesi: senza
  // `preprocessor_config.json` transformers.js torna comunque sull'hub, e il
  // self-host non avrebbe fatto nulla. ~43 MB in tutto.
  ...[
    ["config.json", 1_000],
    ["preprocessor_config.json", 200],
    ["tokenizer.json", 1_000_000],
    ["tokenizer_config.json", 10_000],
    ["generation_config.json", 1_000],
    ["onnx/encoder_model_quantized.onnx", 5_000_000],
    ["onnx/decoder_model_merged_quantized.onnx", 15_000_000],
  ].map(([file, minBytes]) => ({
    group: "sottotitoli (Whisper tiny)",
    repo: "Xenova/whisper-tiny",
    file,
    minBytes,
  })),
];

const fetchAsset = async ({ repo, file, minBytes }) => {
  const rel = join("public", "models", repo, file);
  const dest = join(process.cwd(), rel);
  const tmp = `${dest}.part`;

  if (existsSync(dest) && statSync(dest).size >= minBytes) {
    return { rel, skipped: true };
  }

  mkdirSync(dirname(dest), { recursive: true });
  const response = await fetch(`${HF}/${repo}/resolve/main/${file}?download=true`, {
    redirect: "follow",
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(tmp));

  const size = statSync(tmp).size;
  if (size < minBytes) {
    try {
      unlinkSync(tmp);
    } catch {
      /* il file di lavoro può già non esserci: non è un problema */
    }
    throw new Error(`file troncato (${size} byte, attesi ≥ ${minBytes})`);
  }
  renameSync(tmp, dest); // pubblicazione atomica: mai un file a metà in public/
  return { rel, size };
};

const main = async () => {
  let failed = 0;
  for (const asset of ASSETS) {
    try {
      const result = await fetchAsset(asset);
      if (result.skipped) {
        console.log(`[modelli] già presente · ${result.rel}`);
      } else {
        console.log(`[modelli] scaricato · ${result.rel} (${result.size} byte)`);
      }
    } catch (error) {
      failed += 1;
      console.warn(
        `[modelli] NON scaricato · ${asset.group} → ${asset.file} (${error.message})`,
      );
    }
  }
  if (failed) {
    console.warn(
      `[modelli] ${failed} file mancanti: il build continua e a runtime si usa ` +
        "l'hub Hugging Face come ripiego.",
    );
  }
};

// Nessun `exitCode` diverso da zero: vedi la nota in testa al file.
await main();
