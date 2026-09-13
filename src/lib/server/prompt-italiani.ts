// ─────────────────────────────────────────────────────────────────────────────
// LA PREPARAZIONE DEI PROMPT ITALIANI (voce 107, 16/8).
//
// ── IL PROBLEMA ──
// Il testo italiano arriva a FLUX così com'è, con la sola coda inglese dello
// stile: il modello capisce l'inglese visivo molto meglio dell'italiano, e chi
// scrive nella nostra lingua riceve immagini peggiori senza sapere perché.
//
// ── LE QUATTRO REGOLE DELLA VOCE ──
// 1. **L'originale si conserva**: non si tocca, non si riscrive, non si
//    rifiuta. Viaggia accanto alla preparazione, sempre.
// 2. **Inglese visivo conciso**: una traduzione da immagine, non da dizionario
//    — soggetto, scena, luce, senza cortesie né commenti.
// 3. **Nomi, numeri, colori e negazioni non cambiano**: sono le cose che il
//    modello deve rispettare alla lettera. I numeri si VERIFICANO (vedi
//    sotto); il resto lo chiede l'istruzione e lo può controllare l'utente,
//    perché la preparazione si MOSTRA prima di spenderci una generazione.
// 4. **Se il passaggio linguistico non risponde, si usa l'originale**: nessuna
//    attesa infinita, nessun errore in faccia all'utente. Un ripiego che
//    restituisce esattamente ciò che l'utente ha scritto non può peggiorare
//    la situazione di partenza.
//
// ── I NUMERI SI VERIFICANO, NON SI FIDANO ──
// La regola 3 è l'unica che si può controllare da soli, e si controlla: se
// nell'originale c'è «3 gatti rossi», nella preparazione i gatti devono
// restare 3. Il controllo è volutamente stupido — le cifre dell'uno devono
// esserci tutte nell'altra — perché un controllo furbo che a volte dice sì
// è un controllo che mente il giorno sbagliato.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

import { openrouterChat } from "@/lib/server/openrouter";

export interface PromptPreparato {
  /** Il testo dell'utente, esattamente come l'ha scritto. */
  readonly originale: string;
  /** La versione inglese visiva, oppure l'originale nel ripiego. */
  readonly preparato: string;
  /** `true` quando il passaggio linguistico non ha risposto. */
  readonly usatoOriginale: boolean;
}

const SISTEMA = [
  "You translate Italian image prompts into concise visual English for a text-to-image model.",
  "Keep every proper name, number, color and negation EXACTLY as in the original.",
  "Do not add or remove subjects, objects or details.",
  "No politeness, no explanations, no quotes: output only the translation.",
].join(" ");

const LIMITE_PAROLE_PREPARATO = 120;

/** Le cifre di un testo, ordinate: «3 gatti per 2 persone» → ["2","3"]. */
export const cifreDelTesto = (testo: string): string[] =>
  (testo.match(/\d+(?:[.,]\d+)?/g) ?? []).sort();

/**
 * La regola dei numeri: ogni cifra dell'originale deve esserci anche nella
 * preparazione. Confronto su stringhe normalizzate (virgola o punto dei
 * decimali) perché il modello può scrivere «3.5» per «3,5».
 */
export const numeriRispettati = (originale: string, preparato: string): boolean => {
  const cerca = cifreDelTesto(originale).map((n) => n.replace(",", "."));
  const dentro = new Set(cifreDelTesto(preparato).map((n) => n.replace(",", ".")));
  return cerca.every((n) => dentro.has(n));
};

/**
 * Ripulisce la risposta del modello: niente virgolette che il modello si
 * aggiunge da solo, niente righe multiple, niente prefissi da chat. Se dopo
 * la pulizia non resta niente di sensato, la risposta non vale.
 */
export const ripulisciRisposta = (grezzo: string | null): string | null => {
  if (!grezzo) return null;
  // Le virgolette non servono mai in un prompt visivo, e il modello le usa
  // a modo suo: apre e non chiude, chiude in mezzo a una virgola. Si tolgono
  // tutte — un nome fra virgolette resta lo stesso nome.
  let testo = grezzo.replace(/["“”«»「」『』]/g, "");
  testo = testo.split("\n").map((riga) => riga.trim()).filter(Boolean).join(" ").trim();
  if (!testo) return null;
  testo = testo.replace(/^[.,;:\s]+/, "").replace(/[.,;:\s]+$/, "");
  const parole = testo.split(/\s+/);
  if (parole.length === 0 || parole.length > LIMITE_PAROLE_PREPARATO) return null;
  if (/^(translation|traduzione|english|italian)\s*:/i.test(testo)) return null;
  return testo;
};

/**
 * Prepara un prompt italiano. Il `chiama` è iniettabile per le prove: nella
 * vita chiama OpenRouter; nei test chiama ciò che il test decide, incluso
 * niente — che è il caso del ripiego.
 */
export const preparaPrompt = async (
  originale: string,
  chiama: (prompt: string, sistema: string) => Promise<string | null> = openrouterChat,
): Promise<PromptPreparato> => {
  const base = originale.trim();
  if (!base) return { originale, preparato: originale, usatoOriginale: true };

  const risposta = ripulisciRisposta(await chiama(base, SISTEMA));
  if (!risposta) {
    return { originale, preparato: base, usatoOriginale: true };
  }
  if (!numeriRispettati(base, risposta)) {
    // Il modello ha cambiato un numero: non si riprova, si rinuncia. Una
    // seconda risposta dello stesso modello che ha già sbagliato un numero
    // non è una seconda opinione, è lo stesso parere.
    return { originale, preparato: base, usatoOriginale: true };
  }
  return { originale: base, preparato: risposta, usatoOriginale: false };
};

/**
 * Un prompt «sembra italiano» per decidere se proporre l'anteprima senza
 * sprecare chiamate su testo già inglese. Falso positivo accettabile (si
 * prepara un testo inglese: passa quasi invariato); falso negativo anche
 * (l'utente vede comunque il pulsante, questo è solo il default).
 */
export const sembraItaliano = (testo: string): boolean => {
  const parole = testo.toLowerCase().match(/[a-zàèéìòù']+/g) ?? [];
  if (parole.length === 0) return false;
  const comuni = [
    "il","lo","la","i","gli","le","un","uno","una","di","del","della","dei","delle",
    "con","su","per","tra","fra","che","non","sono","è","e","o","in","al","alla",
    "davanti","dietro","sopra","sotto","luce","rosso","rossa","blu","verde","giallo",
    "gatto","gatta","cane","città","paesaggio","tramonto","alba","notte","giorno",
  ];
  const italiani = parole.filter((p) => comuni.includes(p)).length;
  return italiani >= 1 || /[àèéìòù]/.test(testo);
};

// ─────────────────────────────────────────────────────────────────────────────
// IL CANVAS AI GENERATIVO (voce 153→148, lettera 387 — piano §3.2 e §3.4).
//
// Il prompt di sistema e lo schema della risposta stanno QUI con gli altri
// prompt italiani: un solo posto in cui si dice ai modelli come parlare.
// Lo schema è STRICT per disegno: QUALSIASI difetto (campo in più, tipo
// fuori elenco, testo troppo lungo, tredicesimo oggetto) non si ripara —
// la risposta intera si scarta e la rotta consegna la proposta locale
// deterministica: o il JSON è conforme, o si scarta tutto.
// ─────────────────────────────────────────────────────────────────────────────

/** Il formato del foglio che il modello riceve nel prompt utente. */
export const PROMPT_SISTEMA_CANVAS =
  "Sei un assistente di layout per un editor grafico. Ricevi il formato del " +
  "foglio e la descrizione di ciò che l'utente vuole. Rispondi SOLO con un " +
  "JSON valido, nessun testo fuori dal JSON, conforme a: " +
  '{"oggetti":[{"tipo":"titolo"|"sottotitolo"|"corpo"|"forma"|"immagine",' +
  '"testo":string,"x":number,"y":number,"larghezza":number,"altezza":number}]}. ' +
  "Regole: massimo 12 oggetti; il titolo in alto, grande; i testi brevi e " +
  "veri (mai Lorem); tutto dentro i bordi; usa solo i tipi ammessi.";

/** Temperatura 0,4: serve varietà tra le proposte (le bozze ripetibili dell'assistenza stanno a 0,2, non qui). */
export const TEMPERATURA_CANVAS = 0.4;
/** Piano §3.4: la proposta composta sta in ~1k token di uscita. */
export const TOKEN_MASSIMI_CANVAS = 1500;

/** Un oggetto come lo disegna il modello: senza id (lo assegna la rotta), coordinate positive. */
export const oggettoCanvasSchema = z
  .object({
    tipo: z.enum(["titolo", "sottotitolo", "corpo", "forma", "immagine"]),
    testo: z.string().max(200).optional(),
    x: z.number().min(0),
    y: z.number().min(0),
    larghezza: z.number().positive(),
    altezza: z.number().positive(),
  })
  .strict();

/**
 * La risposta del modello, STRICT: un oggetto in più, un campo di troppo, un
 * tipo inventato — la parse fallisce e la rotta va al fallback deterministico.
 */
export const rispostaCanvasSchema = z
  .object({
    oggetti: z.array(oggettoCanvasSchema).min(1).max(12),
  })
  .strict();

export type RispostaCanvas = z.infer<typeof rispostaCanvasSchema>;

/**
 * Il primo blocco JSON della risposta: i modelli parlano prima del JSON
 * («Certo! Ecco la proposta:») e la parse grezza non basta. Si prende dalla
 * prima graffa aperta all'ultima chiusa: se dentro c'è altro testo, lo
 * schema strict lo respinge comunque.
 */
export const estraiPrimoJson = (grezzo: string): unknown => {
  const inizio = grezzo.indexOf("{");
  const fine = grezzo.lastIndexOf("}");
  if (inizio === -1 || fine <= inizio) throw new Error("nessun JSON nella risposta");
  return JSON.parse(grezzo.slice(inizio, fine + 1));
};
