// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DEL TETTO DI USO EQUO, LATO SERVER (voce 93).
//
// Un tetto che vive solo nel browser non è un tetto: la decisione la prende
// qui, davanti al fornitore, e il fornitore lo chiama solo se qui è passato.
// La regola pura sta in `features/ai/tetto.ts`; qui c'è ciò che non si può
// provare senza il resto del sistema: leggere piano, tetto e consumo.
//
// ── L'INTERFACCIA CHE IL FORNITORE VERO DOVRÀ AVERE ──
// Chi chiama `eseguiConTetto` porta DUE motori come funzioni: `premium`
// (quello a pagamento, che Marco accenderà col proprio account) e `gratuito`
// (quello che oggi serve il prodotto). Nessun nome di fornitore sta qui:
// cambiare fornitore è cambiare la funzione che si passa — la regola del
// documento dei costi, «uno strato agnostico e il #1 del mese si aggancia con
// una riga».
//
// ── DOVE STANO I NUMERI ──
// Il tetto NON è scritto qui: è `aiMese` del piano, letto da `limiti-piani`
// (voce 133) — la configurazione che l'Admin cambia dal pannello senza un
// rilascio. Il consumo sta in `consumo_ai` (voce 88): persistente, per
// utente, per mese UTC, per operazione.
// ─────────────────────────────────────────────────────────────────────────────
import type { OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import {
  CREDITI_PER_OPERAZIONE,
  decidiTetto,
  type EsitoTetto,
  type MotoreAi,
} from "@/features/ai/tetto";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { consumoDelMese, segnaConsumo } from "@/lib/server/consumo-ai";

/**
 * Le dipendenze del cancello, iniettate. Le REALI leggono il database; le
 * prove passano delle finte e così il fornitore è finto anche lui, e il
 * contratto si prova senza account veri (divieto dell'incarico: nessuna
 * credenziale reale entra in questo lavoro).
 */
export interface DipendenzeTetto {
  pianoDi: (userId: string) => Promise<Piano>;
  /** VOCE 161 (lettera 218): il tetto è di UNA PERSONA — base #133 più le
   * righe del registro quota_persona (regali del superuser, freno). */
  tettoDi: (piano: Piano, userId: string) => Promise<number>;
  usateDi: (userId: string) => Promise<number>;
  segna: (userId: string, operazione: OperazioneAi) => Promise<void>;
}

const reali: DipendenzeTetto = {
  pianoDi: (userId) => pianoPerLeQuote(userId),
  tettoDi: async (piano, userId) => {
    const { tettoAiDi } = await import("@/lib/server/quota-persona");
    return tettoAiDi(userId, piano);
  },
  usateDi: (userId) => consumoDelMese(userId),
  segna: (userId, operazione) => segnaConsumo(userId, operazione),
};

/**
 * Lo stato del tetto per una persona: piano, quante operazioni care ha fatte
 * questo mese, quanto le spetta, e la decisione che ne segue.
 */
export const statoTetto = async (
  userId: string,
  deps: DipendenzeTetto = reali,
): Promise<{
  piano: Piano;
  usate: number;
  tetto: number;
  decisione: MotoreAi;
}> => {
  const piano = await deps.pianoDi(userId);
  const [tetto, usate] = await Promise.all([deps.tettoDi(piano, userId), deps.usateDi(userId)]);
  return { piano, usate, tetto, decisione: decidiTetto(usate, tetto) };
};

/**
 * Esegue un'operazione AI dietro il tetto.
 *
 * ── Sotto il tetto → `premium`, e si conta DOPO il successo (la regola di
 * `segnaOperazione`: nessuno paga una quota per una cosa che non ha ricevuto).
 *
 * ── Al tetto → `premium` NON viene mai chiamata, si passa al motore
 * gratuito, e la risposta dice perché: `ripiego: true, motivo: "tetto-di-uso"`.
 * Il gratuito NON consuma quota: costa zero e contarlo ruberebbe margine alla
 * persona senza darle niente in cambio.
 *
 * ── Se il conto non si può leggere → si va sul premium lo stesso. È il verso
 * già scelto due volte in casa (quota e interruttore): bloccare una funzione
 * perché NON SIAMO RIUSCITI A CONTARE farebbe pagare all'utente un problema
 * nostro. Il freno di emergenza sulla spesa TOTALE è l'interruttore globale
 * (`interruttore-ai`), che sta a monte di qui.
 *
 * ── Se `premium` fallisce → l'errore sale. Nessun tentativo silenzioso col
 * gratuito: sarebbe una seconda generazione, un secondo costo, e chi ha
 * scritto la porta unica della consegna ha già misurato cosa costa «provare
 * l'altra strada sperando che vada meglio».
 */
export const eseguiConTetto = async <T>({
  userId,
  operazione,
  premium,
  gratuito,
  deps = reali,
}: {
  userId: string;
  operazione: OperazioneAi;
  premium: () => Promise<T>;
  gratuito: () => Promise<T>;
  deps?: DipendenzeTetto;
}): Promise<EsitoTetto<T>> => {
  let decisione: MotoreAi;
  try {
    decisione = (await statoTetto(userId, deps)).decisione;
  } catch {
    decisione = "premium"; // fail-open, con il freno globale a monte — vedi sopra
  }
  if (decisione === "gratuito") {
    const dato = await gratuito();
    return { dato, motore: "gratuito", ripiego: true, motivo: "tetto-di-uso" };
  }
  const dato = await premium();
  await deps.segna(userId, operazione);
  return {
    dato,
    motore: "premium",
    ripiego: false,
    // Lettera 421: il peso della risposta premium è in CREDITI (1 credito =
    // 0,015 €), non più in euro stimati.
    crediti: CREDITI_PER_OPERAZIONE[operazione],
  };
};

/** LA DECISIONE DI RIFIUTO quando il tetto globale è raggiunto — mancava:
 * eseguiConTetto torna un EsitoTetto e non sa di HTTP, e la forma della
 * risposta la scrive chi la manda (quotaEsaurita-forte, vedi le rotte).
 * Torna i numeri del tetto se la chiamata va rifiutata, null se si passa.
 * Il verso in caso di errore di lettura è quello scritto qui sopra
 * (fail-open: se il conto non si legge, non si blocca nessuno) e NON cambia. */
export const tettoGlobaleRaggiunto = async (
  userId: string,
  deps: DipendenzeTetto = reali,
): Promise<{ usate: number; tetto: number; piano: Piano } | null> => {
  try {
    const esito = await statoTetto(userId, deps);
    return esito.decisione === "gratuito"
      ? { usate: esito.usate, tetto: esito.tetto, piano: esito.piano }
      : null;
  } catch {
    return null;
  }
};