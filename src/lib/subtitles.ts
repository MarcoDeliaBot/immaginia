// ─────────────────────────────────────────────────────────────────────────────
// SOTTOTITOLI TEMPORIZZATI — modulo puro (25/7).
//
// Legge e scrive SRT e WebVTT, normalizza i tempi e dice quando un sottotitolo
// è illeggibile. Nessun DOM, nessuna rete: tutto verificabile.
//
// Perché non basta "un testo per clip" (che c'era già): un sottotitolo non
// segue il montaggio, segue la voce. Deve poter comparire a metà clip e finire
// prima della fine, e deve poter uscire e rientrare in un file .srt che altri
// programmi capiscono.
// ─────────────────────────────────────────────────────────────────────────────

export interface SubtitleCue {
  id: string;
  /** secondi dall'inizio del montaggio */
  start: number;
  end: number;
  text: string;
}

/** Durata minima sensata: sotto, l'occhio non fa in tempo a leggere. */
export const MIN_CUE_DURATION = 0.7;
/** Caratteri al secondo oltre i quali si legge a fatica (standard di settore). */
export const MAX_CHARS_PER_SECOND = 21;
/** Righe massime per sottotitolo prima che copra l'immagine. */
export const MAX_CUE_LINES = 2;

// ── Tempo ────────────────────────────────────────────────────────────────────

/**
 * `00:01:02,500`, `00:01:02.500`, `01:02.5` → secondi.
 * `null` se non è un tempo: meglio scartare la riga che inventare uno zero.
 */
export const parseTimecode = (value: string): number | null => {
  const clean = value.trim().replace(",", ".");
  const match = clean.match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)$/);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (minutes > 59 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
};

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

/** Secondi → `00:01:02,500` (SRT) oppure `00:01:02.500` (VTT). */
export const formatTimecode = (seconds: number, separator: "," | "." = ","): string => {
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const rest = safe % 60;
  const whole = Math.floor(rest);
  const millis = Math.round((rest - whole) * 1000);
  // arrotondando i millisecondi si può arrivare a 1000: si riporta al secondo
  const carry = millis === 1000;
  return `${pad(hours)}:${pad(minutes)}:${pad(whole + (carry ? 1 : 0))}${separator}${pad(
    carry ? 0 : millis,
    3,
  )}`;
};

// ── Lettura ──────────────────────────────────────────────────────────────────

let counter = 0;
const nextId = () => `cue${++counter}`;

const TIME_LINE = /^\s*(\S+)\s*-->\s*(\S+)/;

/**
 * Legge SRT o WebVTT — la forma è quasi la stessa e distinguerle a forza
 * significherebbe rifiutare file validi solo perché manca un'intestazione.
 * Le righe che non si capiscono vengono saltate, non fanno fallire tutto:
 * un file quasi buono deve restare utile.
 */
export const parseSubtitles = (source: string): SubtitleCue[] => {
  const cues: SubtitleCue[] = [];
  const lines = source.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(TIME_LINE);
    if (!match) continue;
    const start = parseTimecode(match[1]);
    const end = parseTimecode(match[2]);
    if (start === null || end === null) continue;
    const text: string[] = [];
    let j = i + 1;
    while (j < lines.length && lines[j].trim() !== "" && !TIME_LINE.test(lines[j])) {
      text.push(lines[j]);
      j++;
    }
    // se la riga successiva è già un altro tempo, il testo appartiene a quello
    i = j - 1;
    const body = stripTags(text.join("\n")).trim();
    if (!body) continue;
    cues.push({ id: nextId(), start, end, text: body });
  }
  return cues;
};

/** Via i tag di stile (`<i>`, `{\an8}`): il testo resta, la formattazione no. */
const stripTags = (text: string) =>
  text.replace(/<[^>]*>/g, "").replace(/\{[^}]*\}/g, "");

// ── Scrittura ────────────────────────────────────────────────────────────────

export const toSrt = (cues: SubtitleCue[]): string =>
  normalizeCues(cues)
    .map(
      (cue, index) =>
        `${index + 1}\n${formatTimecode(cue.start, ",")} --> ${formatTimecode(cue.end, ",")}\n${cue.text}\n`,
    )
    .join("\n");

export const toVtt = (cues: SubtitleCue[]): string =>
  `WEBVTT\n\n${normalizeCues(cues)
    .map(
      (cue) =>
        `${formatTimecode(cue.start, ".")} --> ${formatTimecode(cue.end, ".")}\n${cue.text}\n`,
    )
    .join("\n")}`;

// ── Ordine e sovrapposizioni ─────────────────────────────────────────────────

/**
 * Ordina, scarta i tempi impossibili e toglie le sovrapposizioni accorciando
 * il sottotitolo precedente. Due sottotitoli insieme sullo schermo si coprono
 * a vicenda: meglio togliere un decimo di secondo al primo.
 */
export const normalizeCues = (cues: SubtitleCue[]): SubtitleCue[] => {
  const sorted = cues
    .map((cue) => ({
      ...cue,
      start: Math.max(0, cue.start),
      end: Math.max(0, cue.end),
      text: cue.text.trim(),
    }))
    .filter((cue) => cue.text.length > 0 && cue.end > cue.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) {
      sorted[i - 1] = { ...sorted[i - 1], end: sorted[i].start };
    }
  }
  return sorted.filter((cue) => cue.end - cue.start >= 0.05);
};

/** Il sottotitolo visibile a un dato istante (l'ultimo che ha già iniziato). */
export const cueAt = (cues: SubtitleCue[], time: number): SubtitleCue | null =>
  normalizeCues(cues).find((cue) => time >= cue.start && time < cue.end) ?? null;

// ── Controlli di leggibilità ─────────────────────────────────────────────────

export interface CueWarning {
  id: string;
  kind: "short" | "fast" | "lines" | "outside";
  message: string;
}

/**
 * Non blocca nulla: segnala. Chi scrive i sottotitoli decide, ma deve sapere
 * che a 30 caratteri al secondo nessuno riesce a leggere.
 */
export const checkCues = (
  cues: SubtitleCue[],
  totalDuration?: number,
): CueWarning[] => {
  const warnings: CueWarning[] = [];
  for (const cue of normalizeCues(cues)) {
    const duration = cue.end - cue.start;
    if (duration < MIN_CUE_DURATION) {
      warnings.push({
        id: cue.id,
        kind: "short",
        message: `Dura ${duration.toFixed(1)}s: sotto ${MIN_CUE_DURATION}s non si fa in tempo a leggere.`,
      });
    }
    const cps = cue.text.replace(/\s+/g, " ").length / Math.max(duration, 0.01);
    if (cps > MAX_CHARS_PER_SECOND) {
      warnings.push({
        id: cue.id,
        kind: "fast",
        message: `${Math.round(cps)} caratteri al secondo: accorcia il testo o allunga il tempo.`,
      });
    }
    if (cue.text.split("\n").length > MAX_CUE_LINES) {
      warnings.push({
        id: cue.id,
        kind: "lines",
        message: `Più di ${MAX_CUE_LINES} righe: coprirebbe l'immagine.`,
      });
    }
    if (typeof totalDuration === "number" && cue.start >= totalDuration) {
      warnings.push({
        id: cue.id,
        kind: "outside",
        message: "Inizia dopo la fine del video: non comparirà mai.",
      });
    }
  }
  return warnings;
};

// ── Aiuto alla scrittura ─────────────────────────────────────────────────────

/**
 * Divide un testo lungo in sottotitoli distribuiti su un intervallo, dando a
 * ciascuno un tempo proporzionale alla sua lunghezza.
 *
 * Non è trascrizione automatica (quella richiede un modello): è il caso vero
 * di chi ha già il copione e vuole solo distribuirlo senza scrivere 40 tempi
 * a mano. I tempi restano modificabili uno per uno.
 */
export const distributeText = ({
  text,
  start,
  end,
  maxChars = 84,
}: {
  text: string;
  start: number;
  end: number;
  maxChars?: number;
}): SubtitleCue[] => {
  const span = end - start;
  if (span <= 0) return [];
  const chunks = splitIntoChunks(text, maxChars);
  const totalChars = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (!totalChars) return [];
  let cursor = start;
  return chunks.map((chunk) => {
    const share = (chunk.length / totalChars) * span;
    const cue: SubtitleCue = {
      id: nextId(),
      start: cursor,
      end: Math.min(end, cursor + share),
      text: chunk,
    };
    cursor = cue.end;
    return cue;
  });
};

/** Spezza per frasi, e le frasi troppo lunghe per parole. */
const splitIntoChunks = (text: string, maxChars: number): string[] => {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean);
  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxChars) {
      chunks.push(sentence);
      continue;
    }
    let current = "";
    for (const word of sentence.split(" ")) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > maxChars && current) {
        chunks.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
};

/** Manda a capo su due righe equilibrate: è così che si leggono i sottotitoli. */
export const wrapCueText = (text: string, maxLineChars = 42): string => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLineChars) return clean;
  const words = clean.split(" ");
  let best = clean;
  let bestDelta = Infinity;
  for (let i = 1; i < words.length; i++) {
    const first = words.slice(0, i).join(" ");
    const second = words.slice(i).join(" ");
    const delta = Math.abs(first.length - second.length);
    if (Math.max(first.length, second.length) <= maxLineChars && delta < bestDelta) {
      best = `${first}\n${second}`;
      bestDelta = delta;
    }
  }
  return best;
};
