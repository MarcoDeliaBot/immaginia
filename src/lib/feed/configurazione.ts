// ────────────────────────────────────────────────────────────────────────────────
// LE QUATTRO LEVE DEL FEED, LETTE DALL'AMBIENTE.
//
// Interruttore, versione servita, percentuale ed epoca. ⚠️ **Oggi vivono nelle
// variabili d'ambiente e basta**: non c'e' nessuna riga di database, nessuna
// rotta di amministrazione e nessun registro di chi ha cambiato cosa. Quelli
// sono una tranche successiva, e finche' non esistono questo file non deve
// far credere il contrario.
//
// Il valore di partenza e' SPENTO: senza `FEED_ACCESO=true` nessuno riceve il
// feed nuovo e la galleria e' quella di prima. E' cio' che permette a questa
// voce di atterrare senza che nessuno se ne accorga.
// ────────────────────────────────────────────────────────────────────────────────

import {
  REGOLE_FEED,
  VERSIONE_FEED_PREDEFINITA,
  eRegolaStorica,
} from "@/lib/feed/regole-feed";

export interface ConfigurazioneFeed {
  /** L'interruttore generale. Spento = nessuno vede v3, qualunque sia il rollout. */
  acceso: boolean;
  /** La versione servita a chi entra nel rollout. */
  versione: string;
  /** Percentuale di visitatori che riceve `versione`. 0..100. */
  rollout: number;
  /**
   * Si alza a mano quando si torna indietro. Ogni cursore emesso con un'epoca
   * diversa viene rifiutato: e' cio' che rende il rollback immediato per tutti
   * invece che «da qui in avanti, per chi ricomincia».
   */
  epoca: number;
}

export const CONFIGURAZIONE_INIZIALE: ConfigurazioneFeed = Object.freeze({
  acceso: false,
  versione: VERSIONE_FEED_PREDEFINITA,
  rollout: 0,
  epoca: 1,
});

const intero = (valore: unknown, predefinito: number): number => {
  const n = Number(valore);
  return Number.isFinite(n) ? Math.trunc(n) : predefinito;
};

/**
 * Ripulisce una configurazione che arriva da fuori (database o ambiente).
 * Non si fida di niente: un rollout a 500 diventa 100, una versione ignota
 * torna alla predefinita. Una configurazione rotta non deve poter servire un
 * feed rotto — al massimo serve quello di prima.
 */
export const normalizzaConfigurazione = (
  grezza: Partial<Record<keyof ConfigurazioneFeed, unknown>> | null | undefined,
): ConfigurazioneFeed => {
  const versioneChiesta = String(grezza?.versione ?? "").trim();
  const versione =
    REGOLE_FEED[versioneChiesta] || eRegolaStorica(versioneChiesta)
      ? versioneChiesta
      : VERSIONE_FEED_PREDEFINITA;
  return {
    acceso: grezza?.acceso === true || grezza?.acceso === "true",
    versione,
    rollout: Math.max(0, Math.min(100, intero(grezza?.rollout, 0))),
    epoca: Math.max(1, intero(grezza?.epoca, 1)),
  };
};

/** Le quattro leve, lette dall'ambiente. E' l'unica sorgente che esiste oggi. */
export const configurazioneDaAmbiente = (
  ambiente: Record<string, string | undefined> = process.env,
): ConfigurazioneFeed =>
  normalizzaConfigurazione({
    acceso: ambiente.FEED_ACCESO,
    versione: ambiente.FEED_VERSIONE,
    rollout: ambiente.FEED_ROLLOUT,
    epoca: ambiente.FEED_EPOCA,
  });

export interface EsitoAssegnazione {
  /** `true` se questo visitatore deve ricevere il feed nuovo. */
  nuovo: boolean;
  /** La versione da servire: quella nuova, oppure `null` per «la via storica». */
  versione: string | null;
  /** Perche', in una parola, per il pannello e la telemetria. */
  motivo: "spento" | "fuori-rollout" | "versione-storica" | "attivo";
}

/**
 * Chi riceve cosa. `impronta` e' un numero stabile per visitatore, calcolato
 * altrove: qui non entra nessuna identita' in chiaro.
 *
 * L'ordine dei controlli conta: `acceso` viene prima del rollout, cosi'
 * l'interruttore di emergenza vince sempre e non c'e' bisogno di azzerare
 * anche la percentuale per fermare tutto.
 */
export const assegnaVersione = (
  configurazione: ConfigurazioneFeed,
  impronta: number,
): EsitoAssegnazione => {
  if (!configurazione.acceso) {
    return { nuovo: false, versione: null, motivo: "spento" };
  }
  if (eRegolaStorica(configurazione.versione)) {
    // Rollback selettivo: si e' scelta una versione storica per nome. Non si
    // riaccende la lotteria a tre bracci — si serve QUELLA, e basta.
    return {
      nuovo: false,
      versione: configurazione.versione,
      motivo: "versione-storica",
    };
  }
  if (configurazione.rollout <= 0) {
    return { nuovo: false, versione: null, motivo: "fuori-rollout" };
  }
  const dentro = impronta % 100 < configurazione.rollout;
  return dentro
    ? { nuovo: true, versione: configurazione.versione, motivo: "attivo" }
    : { nuovo: false, versione: null, motivo: "fuori-rollout" };
};
