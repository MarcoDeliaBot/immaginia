// -----------------------------------------------------------------------------
// CARICARE UN'IMMAGINE, COMPRESSA (31/7).
//
// Un punto solo per tutti i posti che caricano: editor, importa, avatar. Tre
// copie della stessa logica sarebbero tre copie di cui una prima o poi si
// dimentica la compressione -- ed e' esattamente quella che paga il conto.
//
// -- LA PREFERENZA STA NEL BROWSER --
// Chi ha il Pro puo' spegnere la compressione, e la scelta vive in
// `localStorage`: non e' un dato che ha senso sul server, e' una preferenza di
// chi sta lavorando adesso su questa macchina. Si legge in un effetto e mai
// durante il disegno -- il difetto #418, pagato tre volte.
//
// -- LA PORTA E' UNA SOLA ANCHE PER IL VIDEO (voce 159, 17/8) --
// Il video della tela passa dalla stessa `/api/upload` e dalla stessa
// traduzione degli esiti: la mappa del 507 l'ha scritta il 10/8 per la foto,
// e rifarla in una copia separata sarebbe una copia che invecchia da sola.
// -----------------------------------------------------------------------------
import { comprimiImmagine } from "./comprimi";
import { pesoLeggibile, risparmio } from "./quota";
import { sogliaVideoMb } from "@/lib/upload-limits";
import { urlCaricamento } from "@/features/collaborazione/contesto-ospite";

export const CHIAVE_COMPRESSIONE = "immaginia.comprimi";

/** `true` se la compressione e' accesa. Accesa e' il valore predefinito. */
export const compressioneAccesa = (): boolean => {
  try {
    return localStorage.getItem(CHIAVE_COMPRESSIONE) !== "0";
  } catch {
    return true;
  }
};

export interface EsitoCaricamento {
  url: string | null;
  /** Cosa dire a chi ha caricato: `null` se non c'e' niente da dire. */
  nota: string | null;
  errore: string | null;
}

/**
 * Spedisce un file all'unica porta dell'upload e traduce la risposta in un
 * esito leggibile: 507 con causa e numeri veri, errore grezzo, rete caduta.
 */
const spedisciFile = async (
  file: File,
): Promise<{ url: string | null; errore: string | null }> => {
  const corpo = new FormData();
  corpo.append("file", file);
  try {
    const risposta = await fetch(urlCaricamento(), { method: "POST", body: corpo });
    const dati = await risposta.json().catch(() => null);
    if (risposta.status === 507) {
      // ── ⚠️ LA FRASE SEGUE LA CAUSA, E I NUMERI SONO VERI (10/8) ───────────
      // Prima ce n'era una sola — «Spazio esaurito: usi X su Y» — e i due
      // numeri non arrivavano nella risposta: usciva **«usi 1 kB su 1 kB»**,
      // perche' il formattatore arrotonda lo zero per eccesso. E la stessa
      // frase compariva per quattro cause diverse, di cui tre non sono
      // «hai finito il tuo spazio»: il freno di manutenzione, il bacino
      // gratuito pieno, e le troppe scritture al minuto. Dire «cancella
      // qualcosa» a chi non ha niente da cancellare e' peggio che tacere.
      const usato = typeof dati?.usato === "number" ? dati.usato : null;
      const totale = typeof dati?.totale === "number" ? dati.totale : null;
      const conNumeri =
        usato !== null && totale !== null && totale > 0
          ? ` Usi ${pesoLeggibile(usato)} su ${pesoLeggibile(totale)}.`
          : "";
      const perCausa: Record<string, string> = {
        utente: `Hai finito lo spazio del tuo piano.${conNumeri}`,
        globale:
          "Lo spazio condiviso del piano gratuito e' pieno in questo momento. " +
          "Con un abbonamento lo spazio e' tuo e non dipende dagli altri.",
        bloccato: "I caricamenti sono sospesi per manutenzione: riprova piu' tardi.",
        classA: "Troppi caricamenti in questo momento: riprova fra qualche minuto.",
      };
      return {
        url: null,
        errore:
          perCausa[String(dati?.motivo ?? "")] ??
          (typeof dati?.messaggio === "string" && dati.messaggio
            ? dati.messaggio
            : "Non riesco a salvare il file in questo momento."),
      };
    }
    if (!risposta.ok || !dati?.url) {
      return { url: null, errore: dati?.error ?? "ko" };
    }
    return { url: dati.url, errore: null };
  } catch {
    return { url: null, errore: "ko" };
  }
};

/**
 * Comprime e carica. Torna sempre un esito leggibile, mai un'eccezione.
 */
export const caricaImmagine = async (
  file: File,
  pro: boolean,
): Promise<EsitoCaricamento> => {
  const esito = await comprimiImmagine(file, {
    pro,
    compressioneAttiva: compressioneAccesa(),
  });
  const spedito = await spedisciFile(esito.file);
  if (!spedito.url) return { url: null, nota: null, errore: spedito.errore };
  const meno = risparmio(esito.prima, esito.file.size);
  return {
    url: spedito.url,
    // Si dice solo quando e' servito a qualcosa: un avviso a ogni
    // caricamento diventa rumore, e il rumore si smette di leggere.
    nota: esito.compressa && meno >= 20 ? `Immagine alleggerita del ${meno}%` : null,
    errore: null,
  };
};

// ── RIDURRE IL VIDEO PRIMA CHE ATTRAVERSI LA RETE (18/8, richiesta di Marco)
// ─────────────────────────────────────────────────────────────────────────────
// La foto lo fa gia' dal 31/7 («una da 12 MB diventa ~800 kB, e il file grande
// non attraversa mai la rete»): il video merita lo stesso rispetto, perche' un
// filmato di telefono normale parte da 100-300 MB e il tetto e' 64. Si
// ricomprime nel browser con lo STESSO motore che l'app gia' porta per
// l'export (ffmpeg.wasm, self-hosted in public/ffmpeg): scala fino a 1280 di
// larghezza, x264 veloce, audio leggero. Se anche ridotto sfora, l'errore
// resta quello onesto coi numeri veri — non si spedisce un file che il server
// rifiuterebbe comunque.
/** I parametri della ricompressione, puri e provabili senza il wasm. */
export const argomentiRiduzione = (ingresso: string): string[] => [
  "-i",
  ingresso,
  // min(1280, iw): i filmati piccoli non vengono ingranditi; la virgola
  // dentro min() va protetta perche' separa gli argomenti del filtro.
  "-vf",
  "scale=min(1280\\,iw):-2",
  "-c:v",
  "libx264",
  "-preset",
  "ultrafast",
  "-crf",
  "28",
  "-c:a",
  "aac",
  "-b:a",
  "96k",
  "-movflags",
  "+faststart",
  "out.mp4",
];

const riduciVideo = async (
  file: File,
  avanzamento?: (frazione: number) => void,
): Promise<File | null> => {
  try {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ff = new FFmpeg();
    if (avanzamento) {
      ff.on("progress", ({ progress }: { progress: number }) => {
        avanzamento(Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0)));
      });
    }
    await ff.load({
      classWorkerURL: `${window.location.origin}/ffmpeg/worker.js`,
      coreURL: `${window.location.origin}/ffmpeg/ffmpeg-core.js`,
      wasmURL: `${window.location.origin}/ffmpeg/ffmpeg-core.wasm`,
    });
    const { fetchFile } = await import("@ffmpeg/util");
    const estensione = file.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "mp4";
    await ff.writeFile(`in.${estensione}`, await fetchFile(file));
    await ff.exec(argomentiRiduzione(`in.${estensione}`));
    const dati = await ff.readFile("out.mp4");
    if (!(dati instanceof Uint8Array) || dati.length === 0) return null;
    return new File([dati], file.name.replace(/\.[a-z0-9]+$/i, "") + "-ridotto.mp4", {
      type: "video/mp4",
    });
  } catch (errore) {
    // Il motore che non parte non deve diventare un file perso: si torna
    // null e chi chiama dice la verita' col messaggio del limite.
    console.error("riduzione video", errore);
    return null;
  }
};

/**
 * Il video pronto da spedire: piccolo resta com'e', grande viene ridotto.
 * L'esito dice anche SE e' stato ridotto, per poterlo dire a chi caricava.
 */
export const preparaVideo = async (
  file: File,
  avanzamento?: (frazione: number) => void,
): Promise<
  | { file: File; ridotto: boolean }
  | { errore: "troppo-grande"; mb: number; max: number }
> => {
  const soglia = sogliaVideoMb() * 1024 * 1024;
  if (file.size <= soglia) return { file, ridotto: false };
  const ridotto = await riduciVideo(file, avanzamento);
  if (ridotto && ridotto.size <= soglia) return { file: ridotto, ridotto: true };
  return {
    errore: "troppo-grande",
    mb: Math.round(file.size / 1024 / 1024),
    max: sogliaVideoMb(),
  };
};

// ── IL VIDEO DELLA TELA (voce 159, 17/8) ─────────────────────────────────────
// Stessa porta dell'immagine, senza compressione: nel browser non si trans-
// codifica niente (costerebbe piu' del caricamento stesso), il tetto lo
// decide la rotta per tipo, e la nota resta `null` perche' un filmato non si
// alleggerisce — sarebbe un'altra cosa, non quella caricata.
export const caricaVideo = async (file: File): Promise<EsitoCaricamento> => {
  const spedito = await spedisciFile(file);
  return { url: spedito.url, nota: null, errore: spedito.errore };
};
