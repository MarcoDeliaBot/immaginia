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
    const risposta = await fetch("/api/upload", { method: "POST", body: corpo });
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

// ── IL VIDEO DELLA TELA (voce 159, 17/8) ─────────────────────────────────────
// Stessa porta dell'immagine, senza compressione: nel browser non si trans-
// codifica niente (costerebbe piu' del caricamento stesso), il tetto lo
// decide la rotta per tipo, e la nota resta `null` perche' un filmato non si
// alleggerisce — sarebbe un'altra cosa, non quella caricata.
export const caricaVideo = async (file: File): Promise<EsitoCaricamento> => {
  const spedito = await spedisciFile(file);
  return { url: spedito.url, nota: null, errore: spedito.errore };
};
