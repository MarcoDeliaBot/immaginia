/**
 * VOCE 158 — convertire un video in audio, per davvero.
 *
 * Fino al 17/8 il comando «Estrai audio» faceva `-acodec copy`: cambiava il
 * contenitore, non convertiva. Da mp4/mov/m4v usciva un .m4a con dentro
 * l'AAC di partenza, da tutto il resto un .ogg; niente MP3, niente WAV.
 * Qui sta la parte pura — i comandi, le estensioni, i mime e il riconoscitore
 * dei byte prodotti — così si può provare senza eseguire ffmpeg.wasm
 * (lo stesso limite dichiarato dalla voce 6: nessuna prova automatica lo
 * esegue davvero).
 */

export type FormatoAudio = "mp3" | "wav";

/** I comandi ffmpeg che RICODIFICANO: `-vn` toglie il video, `-c:a` cambia
 * davvero il codec. MP3 via libmp3lame a 192 kbps; WAV senza compressioni. */
export const comandiConversioneAudio = (
  formato: FormatoAudio,
  ingresso: string,
  uscita: string,
): string[] =>
  formato === "mp3"
    ? [
        "-i", ingresso,
        "-vn",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        "-ar", "44100",
        uscita,
      ]
    : [
        "-i", ingresso,
        "-vn",
        "-c:a", "pcm_s16le",
        "-ar", "44100",
        uscita,
      ];

export const estensioneAudio = (formato: FormatoAudio): string =>
  formato === "mp3" ? "mp3" : "wav";

export const mimeAudio = (formato: FormatoAudio): string =>
  formato === "mp3" ? "audio/mpeg" : "audio/wav";

export const nomeUscitaAudio = (formato: FormatoAudio): string =>
  `audio.${estensioneAudio(formato)}`;

/**
 * Dice che file è DAI BYTE, non dall'estensione: è il controllo che la voce
 * chiede («legge i byte del file prodotto e ne verifica il formato»).
 *  · WAV: «RIFF» in testa + «WAVE» a byte 8-11;
 *  · MP3: «ID3» in testa, oppure il sync di un frame MPEG (0xFF, poi tre bit
 *    alti) come nei file che iniziano direttamente con l'audio.
 */
export const riconosceFormatoAudio = (
  byte: Uint8Array | ArrayBuffer,
): "wav" | "mp3" | null => {
  const b = byte instanceof Uint8Array ? byte : new Uint8Array(byte);
  const ascii = (i: number) => String.fromCharCode(b[i] ?? 0);
  if (b.length >= 12) {
    const riff = ascii(0) + ascii(1) + ascii(2) + ascii(3);
    const wave = ascii(8) + ascii(9) + ascii(10) + ascii(11);
    if (riff === "RIFF" && wave === "WAVE") return "wav";
  }
  if (b.length >= 3) {
    if (ascii(0) + ascii(1) + ascii(2) === "ID3") return "mp3";
  }
  if (b.length >= 2 && b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) return "mp3";
  return null;
};

/** Un file convertito per davvero non è mai vuoto e i suoi byte dichiarano
 * il formato chiesto: questa è la promessa che la pagina può verificare. */
export const conversioneRiuscita = (
  formato: FormatoAudio,
  byte: Uint8Array | ArrayBuffer,
): boolean =>
  byte.byteLength > 44 && riconosceFormatoAudio(byte) === formato;
