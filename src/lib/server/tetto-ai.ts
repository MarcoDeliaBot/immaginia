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
  COSTI_STIMATI_EURO,
  decidiTetto,
  type EsitoTetto,
  type MotoreAi,
} from "@/features/ai/tetto";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { consumoDelMese, segnaConsumo } from "@/lib/server/consumo-ai";
import { leggiLimiti } from "@/lib/server/limiti-piani";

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
  /** LETTERA 422 — il budget di prodotto del mese, in euro (dal documento
   * dei limiti che l'Admin cambia senza deploy). Assente = il predefinito. */
  budgetDi?: () => Promise<number>;
  /** LETTERA 422 — il costo stimato di TUTTO il prodotto nel mese corrente,
   * in euro (la query §1 della misura 411, dietro la memoria breve). */
  costoProdottoDi?: () => Promise<number>;
  /** Il clock della memoria breve: le prove non dormono. */
  ora?: () => number;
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

// ── LA MEMORIA BREVE DEL BUDGET (lettera 422, misura 411 §3) ──
// Il totale euro del prodotto si chiede al database al più una volta al
// minuto (lazy: solo quando qualcuno entra nello stato del tetto); fra una
// scansione e l'altra si usa il valore in memoria, budget dell'Admin
// compreso — che arriva così «alla scansione dopo», senza deploy. Il rischio
// dichiarato: fra due letture la valvola può sforare di 60 secondi di
// traffico per istanza — accettabile perché la valvola NON ferma mai i
// paganti.
interface MemoriaProdotto {
  euro: number;
  budget: number;
  scade: number;
}
let memoriaProdotto: MemoriaProdotto | null = null;

const TTL_MEMORIA_PRODOTTO = 60_000;

/** Dimentica la memoria breve: lo usano le prove (e un domani un pannello). */
export const dimenticaMemoriaProdotto = (): void => {
  memoriaProdotto = null;
};

const statoBudgetProdotto = async (
  deps: Pick<DipendenzeTetto, "budgetDi" | "costoProdottoDi" | "ora">,
): Promise<MemoriaProdotto> => {
  const ora = deps.ora ?? Date.now;
  if (memoriaProdotto && ora() < memoriaProdotto.scade) return memoriaProdotto;
  const leggiEuro = deps.costoProdottoDi ?? costoProdottoDelMeseReale;
  const leggiBudget =
    deps.budgetDi ?? (() => leggiLimiti().then((l) => l.budgetMensileEuro));
  // Il conto illeggibile non chiude la valvola (euro 0) e il budget illeggibile
  // non inventa cifre (il predefinito): le regole di casa, entrambe.
  const [euro, budget] = await Promise.all([
    leggiEuro().catch(() => 0),
    leggiBudget().catch(() => 100),
  ]);
  memoriaProdotto = { euro, budget, scade: ora() + TTL_MEMORIA_PRODOTTO };
  return memoriaProdotto;
};

/** Il costo stimato di TUTTO il prodotto nel mese corrente (misura 411 §1). */
const costoProdottoDelMeseReale = async (): Promise<number> => {
  const { db } = await import("@/db/drizzle");
  const { sql } = await import("drizzle-orm");
  const pesi = Object.entries(COSTI_STIMATI_EURO)
    .map(([operazione, euro]) => `('${operazione}', ${euro})`)
    .join(", ");
  const r = await db.execute(sql`
    SELECT COALESCE(SUM(c."n" * p.euro), 0)::numeric(10,4) AS "euro_prodotto"
    FROM "consumo_ai" c
    JOIN (VALUES ${sql.raw(pesi)}) AS p(operazione, euro)
      ON p.operazione = c."operazione"
    WHERE c."mese" = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM')
  `);
  return Number((r as { rows?: Array<Record<string, unknown>> }).rows?.[0]?.euro_prodotto ?? 0);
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
  let decisione = decidiTetto(usate, tetto);
  // ── LA VALVOLA DI PRODOTTO (lettera 422, decisione di Marco del 18/9) ──
  // A budget mensile raggiunto, i NON paganti (piano gratis) prendono il
  // ripiego sul motore gratuito — lo stesso motivo «tetto-di-uso» che esiste
  // già, nessun errore nuovo. I PAGANTI (pro/ultra) proseguono SEMPRE col
  // premium: il prodotto non si spegne mai, nessun 429 di prodotto, nessun
  // 503. Il tetto personale resta la legge di ciascuno: se lui blocca prima,
  // la valvola non aggiunge né toglie nulla.
  if (decisione === "premium" && piano === "gratis") {
    try {
      const { euro, budget } = await statoBudgetProdotto(deps);
      if (euro >= budget) decisione = "gratuito";
    } catch {
      /* il conto illeggibile non chiude la valvola: passa, come casa vuole */
    }
  }
  return { piano, usate, tetto, decisione };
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
    costoStimatoEuro: COSTI_STIMATI_EURO[operazione],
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