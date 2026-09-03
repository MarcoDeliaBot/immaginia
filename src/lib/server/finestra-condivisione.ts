// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELLA CONDIVISIONE MODIFICABILE, LATO SERVER (voce 248, 3/9).
//
// La regola sta in `features/collaborazione/finestra.ts`, pura e provata. Qui
// c'e' solo cio' che non si puo' provare senza database: leggere `app_setting`
// e scrivere quando qualcuno gira l'interruttore dal pannello.
//
// ── ⚠️ SI LEGGE A OGNI CHIAMATA, E VA BENE COSI' ──
// Una lettura su una tabella di poche righe, davanti alla creazione di un link
// che apre il lavoro di un cliente a uno sconosciuto. Una cache vorrebbe dire
// che l'interruttore, spento perche' qualcosa non va, impiega minuti a fare
// effetto — e i link gia' creati restano comunque: qui si decide se ne NASCE
// un altro.
// ─────────────────────────────────────────────────────────────────────────────
import {
  CHIAVE_CONDIVISIONE_MODIFICABILE,
  VALORE_ACCESA,
  condivisioneModificabileAccesa,
} from "@/features/collaborazione/finestra";
import { readSettings, writeSettings, type SettingsRead } from "@/lib/server/app-settings";

type Lettore = (chiavi: string[]) => Promise<SettingsRead>;

/**
 * La condivisione modificabile e' accesa adesso?
 *
 * ⚠️ Se **niente** si puo' leggere — tabella assente, database irraggiungibile,
 * eccezione — la risposta e' «spenta». E' il verso opposto a `statoAiOra`, ed
 * e' voluto: qui una lettura fallita non deve aprire una funzione che nessuno
 * ha mai acceso (il perche' sta in `finestra.ts`).
 */
export const condivisioneModificabileOra = async (leggi: Lettore = readSettings): Promise<boolean> => {
  try {
    const config = await leggi([CHIAVE_CONDIVISIONE_MODIFICABILE]);
    if (config.stato !== "ok") return false;
    return condivisioneModificabileAccesa(config.values[CHIAVE_CONDIVISIONE_MODIFICABILE]);
  } catch {
    return false;
  }
};

/** Legge la configurazione cosi' com'e', per il pannello. */
export const configurazioneCondivisione = async (
  leggi: Lettore = readSettings,
): Promise<{ accesa: boolean; leggibile: boolean; dettaglio?: string }> => {
  const config = await leggi([CHIAVE_CONDIVISIONE_MODIFICABILE]);
  return {
    accesa: config.stato === "ok" && condivisioneModificabileAccesa(config.values[CHIAVE_CONDIVISIONE_MODIFICABILE]),
    // «Non c'e' configurazione» e «non ho potuto leggere» sono due cose diverse
    // (lezione del pannello SMTP, 26/7): il pannello deve poter distinguere.
    leggibile: config.stato === "ok",
    ...(config.dettaglio ? { dettaglio: config.dettaglio } : {}),
  };
};

/** Gira l'interruttore. Torna `false` se la tabella non c'e'. Chi chiama RILEGGE. */
export const scriviCondivisioneModificabile = async (
  accesa: boolean,
  chi: string | null,
): Promise<boolean> => writeSettings({ [CHIAVE_CONDIVISIONE_MODIFICABILE]: accesa ? VALORE_ACCESA : "0" }, chi);
