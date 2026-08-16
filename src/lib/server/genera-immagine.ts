// ─────────────────────────────────────────────────────────────────────────────
// OTTENERE L'IMMAGINE, POI CONSEGNARLA — E MAI IL CONTRARIO.
//
// Il ripiego su Space è una **seconda generazione vera**, cioè un secondo costo.
// Quindi vale un invariante: **una volta ottenuti i byte, nessun errore può far
// partire un altro giro**. Non un errore di misura, non uno di conteggio, non
// uno di conservazione, non una serializzazione fallita.
//
// Qui è vero per costruzione, non per disciplina, e sono due fasi:
//   1. `ottieniImmagine` — l'unico posto in cui il ripiego può partire, e parte
//      solo dal `catch` del fornitore principale, cioè solo quando quello non
//      ha prodotto byte;
//   2. `consegnaImmagine` — chiamata **dopo** che la fase 1 è tornata, fuori da
//      qualunque `try`. Se solleva, la rotta risponde 500 (o 503 se è il
//      database, che `app.onError` classifica): nessuna seconda generazione.
//
// Le dipendenze entrano come parametri: `tests/genera-immagine.test.ts` conta
// le chiamate al ripiego mentre fa sollevare conteggio e conservazione, e
// pretende zero.
// ─────────────────────────────────────────────────────────────────────────────

import {
  classificaFallimento,
  ripiegoConsentito,
  type MotivoFallimento,
} from "@/lib/server/fallimento-fornitore";
import {
  consegnaImmagine,
  type DipendenzeConsegna,
  type EsitoConsegna,
  type ProporzioneChiesta,
} from "@/lib/server/consegna-immagine";
import type { Misura } from "@/lib/proporzioni-immagine";

/** I byte di un'immagine e il suo tipo, come arrivano da una delle due strade. */
export interface ImmagineGrezza {
  readonly dati: Buffer;
  readonly type: string;
}

/**
 * Le due strade per ottenere un'immagine.
 *
 * `ripiego` torna `null` quando non ce l'ha fatta: non è un errore da
 * propagare, è «non ho niente da darti», e chi chiama deve poter riportare
 * l'errore originale del fornitore principale invece del secondo.
 */
export interface FontiImmagine {
  readonly principale: () => Promise<ImmagineGrezza>;
  readonly ripiego: () => Promise<ImmagineGrezza | null>;
  /**
   * Chiesto **dopo** un fallimento del principale: quel fallimento lascia
   * aperta la possibilità che il fornitore abbia accettato il lavoro?
   *
   * ⚠️ È obbligatorio, e non ha un valore predefinito, apposta: chi costruisce
   * le due fonti deve DICHIARARE come lo sa. Un predefinito qui vorrebbe dire
   * che il caso costoso si può dimenticare, ed è esattamente com'era prima.
   */
  readonly motivoDelFallimento: () => MotivoFallimento;
}

export type EsitoFonte =
  | { readonly stato: "ottenuta"; readonly da: "principale" | "ripiego" } & ImmagineGrezza
  | {
      readonly stato: "nessuna-immagine";
      readonly errore: string;
      /** Perché non c'è immagine: decide se il ripiego era lecito, e va nei registri. */
      readonly motivo: MotivoFallimento;
    };

/**
 * Fase 1: i byte. **L'unico posto in cui il ripiego può partire.**
 *
 * Se anche il ripiego non ce la fa si riporta l'errore del **principale**: è
 * quello che dice perché siamo finiti sulla strada secondaria.
 */
export const ottieniImmagine = async ({
  principale,
  ripiego,
  motivoDelFallimento,
}: FontiImmagine): Promise<EsitoFonte> => {
  try {
    const immagine = await principale();
    return { stato: "ottenuta", da: "principale", ...immagine };
  } catch (errore) {
    const descrizione =
      errore instanceof Error ? errore.message.slice(0, 200) : "unknown";

    // ⚠️ QUI STA L'INVARIANTE CHE COSTA SOLDI, e adesso è STRUTTURALE.
    // Il ripiego non è più «tutto ciò che sta in un `catch`»: è un ramo dietro
    // una domanda esplicita. Un fallimento dopo che il fornitore ha accettato
    // il lavoro non autorizza una seconda generazione — la prima può esistere
    // e può essere già stata pagata.
    //
    // Se la domanda stessa solleva si sta dalla parte del non spendere: un
    // osservatore rotto non deve poter aprire una spesa.
    let motivo: MotivoFallimento;
    try {
      motivo = motivoDelFallimento();
    } catch {
      motivo = "esito-ambiguo";
    }

    if (!ripiegoConsentito(motivo)) {
      return { stato: "nessuna-immagine", errore: descrizione, motivo };
    }

    try {
      const alternativa = await ripiego();
      if (alternativa) return { stato: "ottenuta", da: "ripiego", ...alternativa };
    } catch {
      /* si riporta l'errore originale qui sotto */
    }
    return { stato: "nessuna-immagine", errore: descrizione, motivo };
  }
};

/** Riesportato perché chi costruisce le fonti classifica, e sta già importando qui. */
export { classificaFallimento };
export type { MotivoFallimento };

export type EsitoGenerazione =
  // ⚠️ `da` esce di qui perché il registro deve poter dire CHI ha risposto: le
  // due strade sono due fornitori diversi, con due contratti diversi, e una
  // misura senza il nome di chi l'ha prodotta non si rilegge fra un mese.
  | (EsitoConsegna & { readonly da: "principale" | "ripiego" })
  | {
      readonly stato: "nessuna-immagine";
      readonly codice: 200;
      readonly corpo: { data: ""; error: string };
      readonly motivo: MotivoFallimento;
    };

/**
 * Le misure lette sul file, per QUALUNQUE esito che ne abbia.
 *
 * ⚠️ Esiste perché la rotta le pescava da un elenco di stati scritto a mano, e
 * quando è nato `taglia-sbagliata` nessuno l'ha aggiunto: un rifiuto che porta
 * misure verissime finiva nel registro come «non-misurabile» (rilettura CodeX
 * del 14/8). L'elenco positivo va aggiornato a ogni stato nuovo, e non lo si fa.
 *
 * Qui si nominano invece i due stati che misure non ne hanno **mai**. È la
 * stessa informazione girata dalla parte che non si dimentica: uno stato nuovo
 * che porta misure viene registrato da solo.
 */
export const misureDelloEsito = (esito: EsitoGenerazione): Misura | null => {
  if (esito.stato === "nessuna-immagine" || esito.stato === "non-misurabile") {
    return null;
  }
  const { width, height } = esito.corpo;
  return typeof width === "number" && typeof height === "number"
    ? { width, height }
    : null;
};

/**
 * Le due fasi, in quest'ordine e senza niente intorno.
 *
 * ⚠️ La fase 2 sta **fuori** da ogni `try`: è ciò che rende vero l'invariante
 * scritto in cima. Il ripiego vive dentro `ottieniImmagine`, e quando la fase 2
 * comincia quella funzione ha già finito.
 *
 * «Nessuna immagine» resta 200 con `error`, che è come la rotta ha sempre
 * risposto e come il browser la legge.
 */
export const generaEConsegna = async (
  fonti: FontiImmagine,
  richiesta: {
    readonly prompt: string;
    readonly chiesta: ProporzioneChiesta;
    /**
     * La chiave con cui conservare l'immagine, e con cui **ripetere solo la
     * conservazione** se non riesce (voce 131). Arriva da fuori perché deve
     * esistere prima del tentativo: una chiave decisa dentro chi conserva
     * sarebbe diversa a ogni giro, e la riprova produrrebbe un secondo file.
     */
    readonly chiaveConservazione: string;
  },
  dipendenze: DipendenzeConsegna,
): Promise<EsitoGenerazione> => {
  const fonte = await ottieniImmagine(fonti);
  if (fonte.stato === "nessuna-immagine") {
    return {
      stato: "nessuna-immagine",
      codice: 200,
      corpo: { data: "", error: fonte.errore },
      motivo: fonte.motivo,
    };
  }
  const consegna = await consegnaImmagine(
    {
      dati: fonte.dati,
      contentType: fonte.type,
      prompt: richiesta.prompt,
      chiesta: richiesta.chiesta,
      chiaveConservazione: richiesta.chiaveConservazione,
    },
    dipendenze,
  );
  return { ...consegna, da: fonte.da };
};
