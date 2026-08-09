// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE MUSICALE: QUALE, CON CHE LICENZA, E QUANTO COSTA (voce 65 / L10)
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// Il piano Ultra vende «**30 canzoni con voce al mese, più 10 di bonus**» dal
// giorno in cui il listino è nato, e il motore **non era nemmeno scelto**.
// Stavamo vendendo una cosa che non esiste — che è il difetto peggiore fra
// quelli che questo progetto si è dato da correggere.
//
// Il 31/7 Marco aveva già consegnato la classifica delle repository, con le
// licenze verificate. Quel lavoro era andato perso: non compariva né in
// ROADMAP.md né in CONTINUA.md né nel codice, e la voce era rimasta ferma
// aspettando lui per una cosa che aveva già fatto. Riparte da lì.
//
// ── LA SCELTA, E I NUMERI SU CUI SI REGGE ──
// **ACE-Step**, primo della sua classifica, verificato alla fonte il 9/8:
//
//   · **Licenza**: codice MIT (`github.com/ace-step/ACE-Step-1.5`), pesi
//     **Apache-2.0** (`huggingface.co/ACE-Step/ACE-Step-v1-3.5B`, campo
//     `license: apache-2.0`). Tutte e due permissive, uso commerciale
//     consentito — che è la regola 7 di questo progetto, non una preferenza.
//   · **Costo misurato**: su Replicate (`lucataco/ace-step`) **≈ 0,021 $ a
//     canzone**, su hardware L40S, con una generazione tipica in ~22 secondi.
//   · **Quanto ci costa la promessa**: 40 canzoni (30 + 10) × 0,021 $ =
//     **0,84 $ al mese**, cioè circa 0,78 €. Su un Ultra da 14,99 € è il **5%**.
//     È il numero che rende la riga del listino sostenibile invece che un
//     azzardo — ed è il motivo per cui questa voce si poteva chiudere
//     costruendo, invece che cancellando la riga.
//
// ⚠️ **La riga alternativa era prevista, ed è scritta nella voce**: «un modello
// scelto, con licenza verificata e costo per canzone misurato — **o la riga
// sparisce dal listino**». Qui la scelta è la prima, e i tre numeri sopra sono
// esattamente ciò che la autorizza.
// ─────────────────────────────────────────────────────────────────────────────

import { QUOTE } from "@/features/prezzi/listino";
import type { Piano } from "@/features/prezzi/listino";

/** Il modello scelto, con tutto ciò che serve per difendere la scelta. */
export const MOTORE = {
  nome: "ACE-Step",
  /** Il modello su Replicate: `owner/nome`. */
  modello: "lucataco/ace-step",
  licenzaCodice: "MIT",
  licenzaPesi: "Apache-2.0",
  /** Costo per canzone in **centesimi di dollaro**, interi: mai in virgola. */
  costoCentesimiUsd: 2.1,
  /** Secondi tipici di una generazione, dalla scheda del fornitore. */
  secondiTipici: 22,
} as const;

/** La durata che offriamo, in secondi. Oltre non si va: costa e non serve. */
export const DURATA_MIN = 10;
export const DURATA_MAX = 120;
export const DURATA_PREDEFINITA = 30;

/**
 * Quante canzoni spettano a questo piano in un mese, **bonus compreso**.
 *
 * ⚠️ Il bonus non è «10 in più a tutti»: il listino dice «30 al mese, **più 10
 * di bonus se finisci le prime**». Le due frasi sembrano la stessa cosa e non
 * lo sono — la seconda è un traguardo, e chi non arriva a 30 non ne vede
 * nessuna. Tenerle distinte è ciò che permette all'interfaccia di dire «te ne
 * restano 4, e se le finisci ne arrivano altre 10» invece di un numero solo.
 */
export const canzoniDelPiano = (piano: Piano): { base: number; bonus: number } => ({
  base: QUOTE[piano].canzoniMese,
  bonus: QUOTE[piano].canzoniBonus,
});

export interface StatoCanzoni {
  /** Quante ne ha già fatte questo mese. */
  usate: number;
  /** Il totale a cui ha diritto adesso: base, più il bonus se l'ha sbloccato. */
  disponibili: number;
  restanti: number;
  /** Vero quando ha finito le prime e il bonus è entrato in gioco. */
  bonusSbloccato: boolean;
  /** Vero se la prossima richiesta va rifiutata. */
  esaurite: boolean;
  /** Vero se questo piano non ha la musica per niente. */
  fuoriPiano: boolean;
}

/**
 * Lo stato delle canzoni, per il blocco **e** per quello che si scrive a schermo.
 *
 * Una funzione sola per le due cose, per la stessa ragione della quota AI: se
 * il blocco e il conto mostrato divergessero, il caso in cui succede è quello
 * che fa pensare a qualcuno di essersi visto togliere qualcosa.
 */
export const statoCanzoni = (usate: number, piano: Piano): StatoCanzoni => {
  const { base, bonus } = canzoniDelPiano(piano);
  const fatte = Number.isFinite(usate) ? Math.max(0, Math.floor(usate)) : 0;
  if (base <= 0) {
    return {
      usate: fatte,
      disponibili: 0,
      restanti: 0,
      bonusSbloccato: false,
      esaurite: true,
      fuoriPiano: true,
    };
  }
  const bonusSbloccato = fatte >= base;
  const disponibili = base + (bonusSbloccato ? bonus : 0);
  return {
    usate: fatte,
    disponibili,
    restanti: Math.max(0, disponibili - fatte),
    bonusSbloccato,
    esaurite: fatte >= disponibili,
    fuoriPiano: false,
  };
};

/**
 * Ripulisce quello che una persona ha scritto.
 *
 * ⚠️ La descrizione va al fornitore **e ci costa due centesimi a tentativo**:
 * una stringa vuota o di due caratteri produce rumore pagato. Il minimo non è
 * prudenza, è che sotto quella soglia il risultato non è una canzone.
 */
export const DESCRIZIONE_MIN = 3;
export const DESCRIZIONE_MAX = 600;

export const descrizioneValida = (grezza: unknown): string | null => {
  if (typeof grezza !== "string") return null;
  const pulita = grezza.trim().replace(/\s+/g, " ");
  if (pulita.length < DESCRIZIONE_MIN || pulita.length > DESCRIZIONE_MAX) return null;
  return pulita;
};

/** Riporta una durata dentro i limiti, senza rifiutare: si accorcia e basta. */
export const durataValida = (grezza: unknown): number => {
  const n = typeof grezza === "number" ? grezza : Number(grezza);
  if (!Number.isFinite(n)) return DURATA_PREDEFINITA;
  return Math.min(DURATA_MAX, Math.max(DURATA_MIN, Math.round(n)));
};

/**
 * Da `data:audio/…;base64,…` ai byte, **senza passare dalla rete**.
 *
 * ⚠️ LA PRIMA STESURA FACEVA `fetch(dataUrl)`, ED È FALLITA IN BROWSER (9/8).
 * La CSP del sito non elenca `data:` fra le origini a cui ci si può
 * connettere, quindi il browser rifiuta: «Fetch API cannot load
 * data:audio/mpeg…». Non era un difetto della prova — sarebbe successo
 * identico a una persona vera, e l'unica traccia sarebbe stata un «Failed to
 * fetch» che non spiega niente.
 *
 * Decodificare è anche la cosa giusta a prescindere: i byte sono già lì, e
 * chiederli alla rete era un giro inutile.
 *
 * Torna `null` invece di sollevare: una stringa storta non deve rompere la
 * pagina che ha appena ricevuto una canzone.
 */
export const byteDaDataUrl = (
  dataUrl: unknown,
): { byte: Uint8Array; tipo: string } | null => {
  if (typeof dataUrl !== "string") return null;
  const m = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!m) return null;
  const tipo = m[1] || "audio/mpeg";
  try {
    if (!m[2]) {
      // Non base64: è testo percent-encoded. Raro per l'audio, ma gratis.
      const testo = decodeURIComponent(m[3]);
      const byte = new Uint8Array(testo.length);
      for (let i = 0; i < testo.length; i++) byte[i] = testo.charCodeAt(i) & 0xff;
      return byte.length ? { byte, tipo } : null;
    }
    const grezzo = atob(m[3]);
    const byte = new Uint8Array(grezzo.length);
    for (let i = 0; i < grezzo.length; i++) byte[i] = grezzo.charCodeAt(i);
    return byte.length ? { byte, tipo } : null;
  } catch {
    return null;
  }
};

/** Il nome del file, ricavato da quello che la persona ha scritto. */
export const nomeCanzone = (descrizione: string): string => {
  const pulito = descrizione
    .slice(0, 24)
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
  return `${pulito || "canzone"}.mp3`;
};
