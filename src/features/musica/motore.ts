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
//
// ── E POI LA STESSA COSA, GRATIS (9/8, misurato) ──
// Marco: «*io non devo spendere un centesimo di più*». Lo stesso modello gira
// sullo **Space ufficiale di ACE-Step** su Hugging Face, che espone un'API
// Gradio pubblica — la stessa forma che questo progetto già usa per le immagini
// (`generaConSpace` in `src/lib/server/flux-space.ts`). Provato davvero il 9/8,
// **senza nessuna chiave**: una canzone di 20 secondi in **8,8 secondi** totali,
// **783 KB** di MP3 vero (intestazione `ID3`), e lo Space stesso ha dichiarato
// **5,75 secondi di GPU** (0,26 preparazione + 4,46 diffusione + 1,04 audio).
//
// Quindi il fornitore a pagamento **non è più la strada principale: è il
// ripiego**, e per giunta un ripiego che resta spento finché qualcuno non lo
// accende a mano (vedi `ordineFornitori`). Non è prudenza: è che «gratis primo»
// scritto nell'ordine dei tentativi è l'unico modo di far rispettare quella
// frase dal codice invece che dalle intenzioni.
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
export const statoCanzoni = (
  usate: number,
  piano: Piano,
  /** 133 t2: i limiti EFFETTIVI del pannello, se chi chiama li ha già risolti. */
  limiti?: { base: number; bonus: number },
): StatoCanzoni => {
  const { base, bonus } = limiti ?? canzoniDelPiano(piano);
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

// ─────────────────────────────────────────────────────────────────────────────
// LA STRADA GRATUITA — lo Space ufficiale di ACE-Step (9/8)
// ─────────────────────────────────────────────────────────────────────────────

/** Lo Space ufficiale del modello. Stesso modello, stessa licenza, zero costo. */
export const SPAZIO_GRATUITO = "https://ace-step-ace-step.hf.space";

/**
 * I ventidue argomenti di `/__call__`, **in ordine**.
 *
 * ⚠️ QUESTA È UNA LISTA POSIZIONALE, ED È IL PUNTO PIÙ FRAGILE DELL'INTERA
 * VOCE. Gradio non guarda i nomi: guarda le posizioni. Infilare un valore in
 * più al posto sbagliato non produce un errore — produce una canzone che dura
 * dieci secondi invece di sessanta, o che ignora la descrizione. È esattamente
 * la famiglia di difetto che passa `tsc`, passa la revisione, e si scopre da un
 * cliente. Per questo i valori stanno qui, con l'indice scritto accanto, e una
 * prova unitaria li inchioda uno per uno.
 *
 * I ventidue nomi e i loro valori predefiniti sono stati letti il 9/8 da
 * `GET /gradio_api/info` dello Space, non dedotti.
 */
export const corpoSpazio = (
  descrizione: string,
  secondi: number,
): { data: unknown[] } => ({
  data: [
    secondi, //  0 audio_duration
    descrizione, //  1 prompt — i «tag»: strumenti, genere, ritmo
    "[inst]", //  2 lyrics — strumentale: le parole non le vendiamo
    60, //  3 infer_step — il valore dello Space stesso
    15, //  4 guidance_scale
    "euler", //  5 scheduler_type
    "apg", //  6 cfg_type
    10, //  7 omega_scale
    null, //  8 manual_seeds — a caso: due richieste uguali non danno la stessa canzone
    0.5, //  9 guidance_interval
    0, // 10 guidance_interval_decay
    3, // 11 min_guidance_scale
    true, // 12 use_erg_tag
    false, // 13 use_erg_lyric
    true, // 14 use_erg_diffusion
    null, // 15 oss_steps
    0, // 16 guidance_scale_text
    0, // 17 guidance_scale_lyric
    false, // 18 audio2audio_enable
    0.5, // 19 ref_audio_strength
    null, // 20 ref_audio_input
    "none", // 21 lora_name_or_path
  ],
});

/**
 * L'URL del file dentro la risposta a eventi dello Space.
 *
 * Gradio non risponde con un JSON: risponde con un flusso di righe `event:` e
 * `data:`, e quella buona è **l'ultima**. Le righe prima sono l'avanzamento in
 * coda, e leggerne una a caso significa leggere «sto ancora lavorando» come se
 * fosse un risultato.
 *
 * Torna `null` invece di sollevare: un fornitore che risponde storto deve
 * produrre un ripiego, non una rotta caduta.
 */
export const urlDaSse = (testo: unknown, base = SPAZIO_GRATUITO): string | null => {
  if (typeof testo !== "string") return null;
  const righe = testo
    .split("\n")
    .filter((r) => r.startsWith("data:"))
    .map((r) => r.slice(5).trim());
  for (let i = righe.length - 1; i >= 0; i--) {
    try {
      const p: unknown = JSON.parse(righe[i]);
      const file = Array.isArray(p) ? (p[0] as { url?: unknown; path?: unknown }) : null;
      if (!file) continue;
      if (typeof file.url === "string" && file.url) return file.url;
      // Gli Space più vecchi danno solo il percorso interno: si ricompone.
      if (typeof file.path === "string" && file.path) {
        return `${base}/gradio_api/file=${file.path}`;
      }
    } catch {
      /* riga di avanzamento, non JSON: si continua a ritroso */
    }
  }
  return null;
};

/**
 * ⚠️ «FINITA LA CAPACITÀ» NON È «NON HA FUNZIONATO» (9/8, sera — misurato).
 *
 * La GPU gratuita di Hugging Face ha una quota, e **si esaurisce in fretta**:
 * il 9/8 è bastata mezza giornata di prove — cinque canzoni, circa 35 secondi
 * di GPU — per finirla. Da lì in poi lo Space accetta la richiesta (HTTP 200,
 * con tanto di identificativo dell'evento) e poi il flusso risponde
 * **`event: error` con `data: null`**, senza una parola che spieghi.
 *
 * ⚠️ **Confermato con un controllo su un secondo Space**: nello stesso momento
 * anche `black-forest-labs-flux-1-schnell` — quello che il progetto usa per le
 * immagini — rispondeva identico. Due Space diversi che cadono insieme non
 * sono due guasti: sono una quota. Senza quel controllo avrei accusato il
 * modello.
 *
 * Perché la distinzione conta: «non ha funzionato, riprova» manda una persona
 * a ripremere contro un muro, e a scrivere all'assistenza quando il muro non
 * si sposta. «Riprende domani» è la stessa notizia detta in modo che si possa
 * usare — ed è anche la ragione per cui un `HF_TOKEN` non è un vezzo: sposta
 * la quota dall'indirizzo di rete, condiviso con chiunque, all'account.
 */
export const flussoSenzaCapacita = (testo: unknown): boolean =>
  typeof testo === "string" && /^event:\s*error\s*$/m.test(testo);

/**
 * ⚠️ UN TOKEN RIFIUTATO NON DEVE VALERE MENO DI NESSUN TOKEN (9/8, sera).
 *
 * Il 9/8 Marco ha configurato `HF_TOKEN` su Vercel — cosa giusta, perché lega
 * la quota di GPU all'account invece che all'indirizzo di rete. Ma la prima
 * stesura di questa strada mandava il token e, se lo Space lo avesse
 * **rifiutato**, rispondeva «errore» — mentre la stessa chiamata **senza**
 * token sarebbe riuscita, come misurato quel giorno.
 *
 * Cioè: aggiungere una credenziale poteva **rompere** una cosa che funzionava.
 * E il guasto si sarebbe visto solo quando un cliente Ultra preme il pulsante,
 * perché è l'unico posto da cui si passa. La chiave sbagliata, il permesso
 * sbagliato, un token scaduto fra sei mesi: tre modi diversi di arrivarci.
 *
 * Quindi su 401 e 403 **si riprova in anonimo**. Vale solo se un token c'era —
 * altrimenti sarebbe la stessa chiamata due volte, cioè tempo regalato dentro
 * una rotta che ha 60 secondi in tutto.
 */
export const vaRiprovatoSenzaToken = (stato: number, avevaToken: boolean): boolean =>
  avevaToken && (stato === 401 || stato === 403);

/** Chi prova a fare la canzone, e in che ordine. */
export type Fornitore = "gratuito" | "replicate";

/**
 * ⚠️ **IL GRATUITO È SEMPRE PRIMO, E IL PAGAMENTO NON SI ACCENDE DA SÉ.**
 *
 * Marco, il 9/8: «*io non devo spendere un centesimo di più*». Una regola così
 * non si rispetta con l'attenzione, si rispetta con l'ordine dei tentativi —
 * e con un interruttore che deve essere acceso **a mano**.
 *
 * Il punto sottile è il secondo: avere `REPLICATE_API_TOKEN` fra le variabili
 * **non basta** ad autorizzare la spesa. Se bastasse, il giorno in cui quella
 * chiave viene messa per un'altra funzione (la rimozione dello sfondo la usa
 * già) una giornata storta dello Space gratuito comincerebbe a produrre
 * fatture senza che nessuno l'abbia deciso. Serve `MUSICA_PAGA` scritta
 * apposta: è la differenza fra «può spendere» e «qualcuno ha deciso che spenda».
 *
 * È la stessa forma di `ASSISTENTE_RIPIEGO_GRATUITO`, con i versi scambiati:
 * là si accende a mano il ripiego gratuito, qui si accende a mano quello a
 * pagamento. In tutti e due i casi ciò che costa non parte di nascosto.
 */
export const ordineFornitori = (env: {
  REPLICATE_API_TOKEN?: string;
  MUSICA_PAGA?: string;
}): Fornitore[] => {
  const paga = ["1", "true", "si", "sì", "yes"].includes(
    String(env.MUSICA_PAGA ?? "").trim().toLowerCase(),
  );
  return paga && env.REPLICATE_API_TOKEN ? ["gratuito", "replicate"] : ["gratuito"];
};

/** Il nome del file, ricavato da quello che la persona ha scritto. */
export const nomeCanzone = (descrizione: string): string => {
  const pulito = descrizione
    .slice(0, 24)
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
  return `${pulito || "canzone"}.mp3`;
};
