// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELL'AI, LATO SERVER (blocco L9, 9/8).
//
// La regola sta in `features/ai/interruttore.ts`, pura e provata. Qui c'è solo
// ciò che non si può provare senza database: leggere la configurazione e il
// consumo, e scrivere quando qualcuno gira l'interruttore.
//
// ── ⚠️ SI LEGGE A OGNI CHIAMATA, E VA BENE COSÌ ──
// Sono due letture su una tabella di poche righe più una somma su un indice, e
// stanno davanti a un'operazione che dura secondi e costa soldi veri. Metterci
// una cache vorrebbe dire che l'interruttore, girato alle tre di notte perché
// qualcosa sta bruciando denaro, **impiega dei minuti a fare effetto** — cioè
// esattamente nel momento in cui deve essere immediato.
// ─────────────────────────────────────────────────────────────────────────────
import {
  CHIAVE_AI_SPENTA,
  CHIAVE_AI_TETTO,
  statoAi,
  type StatoAi,
} from "@/features/ai/interruttore";
import { consumoGlobaleDelMese } from "@/lib/server/consumo-ai";
import { capacitaAiImpegnata } from "@/features/storage/capacita";
import { abbonatiAttivi } from "@/lib/server/abbonati-attivi";
import { readSettings, writeSettings } from "@/lib/server/app-settings";

/**
 * L'AI è accesa adesso?
 *
 * ⚠️ Se **niente** si può leggere — tabella assente, database irraggiungibile —
 * la risposta è «accesa». Spegnere il prodotto a tutti perché non siamo
 * riusciti a leggere una configurazione sarebbe far pagare agli utenti un
 * problema nostro: è lo stesso verso già scelto per la quota per piano, e il
 * verso opposto a quello del pagamento.
 */
export const statoAiOra = async (): Promise<StatoAi> => {
  try {
    const [config, consumoGlobale, attivi] = await Promise.all([
      readSettings([CHIAVE_AI_SPENTA, CHIAVE_AI_TETTO]),
      consumoGlobaleDelMese(),
      // ⚠️ Le operazioni gia' vendute si CONTANO dagli abbonamenti attivi, non
      // si accumulano: rinnovi, cambi di piano, disdette e rimborsi muovono la
      // capacita' da soli, e nessuno conta due volte la stessa persona. Se il
      // conto fallisce torna zero abbonati, cioe' la sola base gratuita — il
      // verso prudente sulla spesa.
      abbonatiAttivi(),
    ]);
    return statoAi({
      spenta: config.values[CHIAVE_AI_SPENTA],
      tetto: config.values[CHIAVE_AI_TETTO],
      consumoGlobale,
      vendute: capacitaAiImpegnata(attivi),
    });
  } catch {
    return { acceso: true };
  }
};

/** Legge la configurazione così com'è, per il pannello. */
export const configurazioneAi = async (): Promise<{
  spenta: boolean;
  tetto: string;
  leggibile: boolean;
}> => {
  const config = await readSettings([CHIAVE_AI_SPENTA, CHIAVE_AI_TETTO]);
  return {
    spenta: (config.values[CHIAVE_AI_SPENTA] ?? "").trim() === "1",
    tetto: config.values[CHIAVE_AI_TETTO] ?? "",
    // ⚠️ «Non c'è configurazione» e «non ho potuto leggere» sono due cose
    // diverse, ed è una lezione già pagata il 26/7 col pannello SMTP: un errore
    // travestito da risposta valida faceva dire «salvato» e un istante dopo
    // «niente configurato». Il pannello deve poter distinguere.
    leggibile: config.stato === "ok",
  };
};

/** Scrive l'interruttore e il tetto. Torna `false` se la tabella non c'è. */
export const scriviConfigurazioneAi = async (
  valori: { spenta?: boolean; tetto?: string },
  chi: string | null,
): Promise<boolean> => {
  const da: Record<string, string> = {};
  if (valori.spenta !== undefined) da[CHIAVE_AI_SPENTA] = valori.spenta ? "1" : "0";
  if (valori.tetto !== undefined) da[CHIAVE_AI_TETTO] = valori.tetto.trim();
  if (!Object.keys(da).length) return true;
  return writeSettings(da, chi);
};
