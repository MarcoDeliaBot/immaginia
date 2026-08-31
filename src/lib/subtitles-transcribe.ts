// ─────────────────────────────────────────────────────────────────────────────
// DA PARLATO A SOTTOTITOLI — modulo puro (26/7).
//
// Il riconoscimento vocale restituisce pezzi di testo con un tempo di inizio e
// uno di fine. Sono quasi sottotitoli, ma non ancora: i pezzi sono spesso
// troppo lunghi per stare su due righe, a volte finiscono a metà frase, e i
// tempi possono arrivare nulli sull'ultimo pezzo.
//
// Qui si fa la traduzione da «pezzi riconosciuti» a «sottotitoli leggibili».
// Nessun modello, nessun audio: entra un elenco, esce un elenco.
// ─────────────────────────────────────────────────────────────────────────────

import {
  MAX_CHARS_PER_SECOND,
  MIN_CUE_DURATION,
  normalizeCues,
  wrapCueText,
  type SubtitleCue,
} from "@/lib/subtitles";

/** Un pezzo come lo restituisce il riconoscimento vocale. */
export interface SpeechChunk {
  /** `[inizio, fine]` in secondi. La fine può mancare sull'ultimo pezzo. */
  timestamp: [number, number | null];
  text: string;
}

let counter = 0;
const nextId = () => `asr${++counter}`;

/**
 * Divide un pezzo troppo lungo in più sottotitoli, tagliando alla punteggiatura
 * quando c'è e alle parole quando non c'è, e distribuendo il tempo in
 * proporzione alla lunghezza.
 */
const splitLong = (
  text: string,
  start: number,
  end: number,
  maxChars: number,
): SubtitleCue[] => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) {
    return [{ id: nextId(), start, end, text: clean }];
  }

  // Prima si prova a tagliare dove finisce una frase: è il taglio che il
  // lettore non percepisce come taglio.
  const pieces: string[] = [];
  let current = "";
  for (const sentence of clean.split(/(?<=[.!?…])\s+/)) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxChars && current) {
      pieces.push(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current) pieces.push(current);

  // Se una frase da sola sfora, si taglia alle parole.
  const finals: string[] = [];
  for (const piece of pieces) {
    if (piece.length <= maxChars) {
      finals.push(piece);
      continue;
    }
    let buffer = "";
    for (const word of piece.split(" ")) {
      const candidate = buffer ? `${buffer} ${word}` : word;
      if (candidate.length > maxChars && buffer) {
        finals.push(buffer);
        buffer = word;
      } else {
        buffer = candidate;
      }
    }
    if (buffer) finals.push(buffer);
  }

  const total = finals.reduce((sum, piece) => sum + piece.length, 0) || 1;
  const span = Math.max(0.1, end - start);
  let cursor = start;
  return finals.map((piece, index) => {
    const share = (piece.length / total) * span;
    const cueEnd = index === finals.length - 1 ? end : cursor + share;
    const cue: SubtitleCue = { id: nextId(), start: cursor, end: cueEnd, text: piece };
    cursor = cueEnd;
    return cue;
  });
};

/**
 * Converte i pezzi riconosciuti in sottotitoli pronti.
 *
 * · un pezzo senza tempo di fine prende quello del pezzo successivo, o una
 *   durata calcolata sulla velocità di lettura — mai zero, che sarebbe un
 *   sottotitolo invisibile;
 * · i pezzi troppo lunghi vengono divisi;
 * · il testo viene mandato a capo su due righe equilibrate;
 * · alla fine si passa da `normalizeCues`, che toglie le sovrapposizioni.
 */
export const chunksToCues = ({
  chunks,
  maxChars = 84,
  totalDuration,
}: {
  chunks: SpeechChunk[];
  maxChars?: number;
  totalDuration?: number;
}): SubtitleCue[] => {
  const cues: SubtitleCue[] = [];

  for (let index = 0; index < chunks.length; index++) {
    const chunk = chunks[index];
    const text = (chunk?.text ?? "").replace(/\s+/g, " ").trim();
    if (!text) continue;

    const start = Number.isFinite(chunk.timestamp?.[0]) ? Number(chunk.timestamp[0]) : 0;
    let end = Number.isFinite(chunk.timestamp?.[1] as number)
      ? Number(chunk.timestamp[1])
      : Number.NaN;

    if (!Number.isFinite(end) || end <= start) {
      // La fine manca (capita sull'ultimo pezzo): si guarda l'inizio del
      // successivo, altrimenti si stima dal testo con una velocità di lettura
      // comoda, e si resta comunque dentro la durata del video.
      const nextStart = Number(chunks[index + 1]?.timestamp?.[0]);
      if (Number.isFinite(nextStart) && nextStart > start) {
        end = nextStart;
      } else {
        const estimated = Math.max(MIN_CUE_DURATION, text.length / MAX_CHARS_PER_SECOND);
        end = start + estimated;
        if (typeof totalDuration === "number" && totalDuration > start) {
          end = Math.min(end, totalDuration);
        }
      }
    }

    cues.push(...splitLong(text, start, end, maxChars));
  }

  return normalizeCues(cues).map((cue) => ({ ...cue, text: wrapCueText(cue.text) }));
};

/**
 * Quanto pesa la trascrizione, detto prima di cominciare.
 * Serve a scrivere l'avviso: un'attesa dichiarata è attesa, un'attesa muta è
 * un blocco.
 */
// Voce 256: la trascrizione gira sul SERVIZIO self-hosted — niente modello
// da scaricare nel browser, quindi niente «downloadMB». Resta la stima di
// TEMPO, che l'utente deve leggere PRIMA di premere: un'attesa dichiarata è
// attesa, un'attesa muta è un blocco.
export const transcriptionEstimate = (durationSeconds: number) => ({
  /** Stima larga: coda e lunghezza del montaggio contano, e prometterlo
   * veloce sarebbe una bugia. */
  minutes: Math.max(1, Math.ceil((durationSeconds / 60) * 1.5)),
});
