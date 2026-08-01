// ─────────────────────────────────────────────────────────────────────────────
// RICONOSCIMENTO VOCALE NEL BROWSER (26/7).
//
// **L'audio non esce dal computer.** È la ragione per cui questa funzione
// esiste così e non chiamando un servizio: una traccia audio è una delle cose
// più personali che si possano caricare, e mandarla a un fornitore per
// ottenere dei sottotitoli sarebbe un prezzo sproporzionato.
//
// Il modello è Whisper tiny via transformers.js, lo stesso runtime già usato da
// rimuovi-sfondo e OCR: libreria nel nostro bundle, WASM self-hostato.
//
// Dal 1/8 i pesi non entrano più nel build. Alla prima trascrizione arrivano
// da una revisione CDN immutabile, sono verificati byte per byte con SHA-256 e
// poi restano nella cache del browser. Un download incompleto o un'impronta
// diversa falliscono in chiaro: non esiste più un artefatto verde ma diverso.
//
// Onestà sui limiti, scritta qui perché non venga dimenticata nell'interfaccia:
// · «tiny» è il modello piccolo — capisce bene un parlato pulito, fatica con
//   rumore di fondo, accenti marcati e più voci sovrapposte;
// · i sottotitoli che produce vanno **riletti**, non pubblicati alla cieca.
// ─────────────────────────────────────────────────────────────────────────────

import { transformers } from "@/lib/transformers-runtime";
import type { SpeechChunk } from "@/lib/subtitles-transcribe";
import { ensureVerifiedModel, VERIFIED_MODELS } from "@/lib/verified-models";

/** Modello multilingua piccolo: il compromesso giusto per il browser. */
export const SPEECH_MODEL = "Xenova/whisper-tiny";

/** Frequenza che Whisper si aspetta. Convertire prima evita risultati sbagliati. */
export const SPEECH_SAMPLE_RATE = 16_000;

type Progress = (info: { stage: "download" | "transcribe"; ratio: number }) => void;

let pipelinePromise: Promise<unknown> | null = null;

const getPipeline = async (onProgress?: Progress) => {
  if (!pipelinePromise) {
    pipelinePromise = transformers().then(async (library) => {
      await ensureVerifiedModel(SPEECH_MODEL, library.env.cacheKey);
      return library.pipeline("automatic-speech-recognition", SPEECH_MODEL, {
        // Il tipo di transformers.js è un'unione di eventi diversi: solo
        // quello di download porta `progress`. Si legge se c'è, senza
        // pretendere una forma sola.
        progress_callback: (event) => {
          const ratio = (event as { progress?: number }).progress;
          if (typeof ratio === "number") {
            onProgress?.({ stage: "download", ratio: ratio / 100 });
          }
        },
        revision: VERIFIED_MODELS[SPEECH_MODEL].revision,
      });
    });
    // Un errore non deve lasciare la promessa avvelenata per sempre: al
    // tentativo successivo si riparte, invece di fallire per l'eternità.
    pipelinePromise.catch(() => {
      pipelinePromise = null;
    });
  }
  return pipelinePromise;
};

/**
 * Da campioni audio a pezzi riconosciuti.
 * `samples` deve essere mono a 16 kHz: la conversione la fa chi chiama (nello
 * Studio Video la fa ffmpeg, che è già lì).
 */
export const transcribeAudio = async ({
  samples,
  language,
  onProgress,
}: {
  samples: Float32Array;
  language?: string;
  onProgress?: Progress;
}): Promise<SpeechChunk[]> => {
  const pipe = (await getPipeline(onProgress)) as (
    input: Float32Array,
    options: Record<string, unknown>,
  ) => Promise<{ chunks?: SpeechChunk[]; text?: string }>;

  onProgress?.({ stage: "transcribe", ratio: 0 });
  const result = await pipe(samples, {
    // Finestre da 30 secondi con sovrapposizione: è come Whisper affronta un
    // audio più lungo della sua finestra, e la sovrapposizione evita di
    // perdere le parole a cavallo del taglio.
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: true,
    language,
  });
  onProgress?.({ stage: "transcribe", ratio: 1 });

  if (Array.isArray(result?.chunks) && result.chunks.length) return result.chunks;
  // Nessun timestamp: meglio un unico pezzo che niente. Chi chiama gli darà
  // una durata, e resta comunque un sottotitolo modificabile.
  const text = (result?.text ?? "").trim();
  return text ? [{ timestamp: [0, null], text }] : [];
};

/** Il modello è già stato scaricato in questa sessione? */
export const speechModelReady = (): boolean => pipelinePromise !== null;
