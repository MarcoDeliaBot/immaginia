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
  consegnaImmagine,
  type DipendenzeConsegna,
  type EsitoConsegna,
  type ProporzioneChiesta,
} from "@/lib/server/consegna-immagine";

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
}

export type EsitoFonte =
  | { readonly stato: "ottenuta"; readonly da: "principale" | "ripiego" } & ImmagineGrezza
  | { readonly stato: "nessuna-immagine"; readonly errore: string };

/**
 * Fase 1: i byte. **L'unico posto in cui il ripiego può partire.**
 *
 * Se anche il ripiego non ce la fa si riporta l'errore del **principale**: è
 * quello che dice perché siamo finiti sulla strada secondaria.
 */
export const ottieniImmagine = async ({
  principale,
  ripiego,
}: FontiImmagine): Promise<EsitoFonte> => {
  try {
    const immagine = await principale();
    return { stato: "ottenuta", da: "principale", ...immagine };
  } catch (errore) {
    try {
      const alternativa = await ripiego();
      if (alternativa) return { stato: "ottenuta", da: "ripiego", ...alternativa };
    } catch {
      /* si riporta l'errore originale qui sotto */
    }
    return {
      stato: "nessuna-immagine",
      errore: errore instanceof Error ? errore.message.slice(0, 200) : "unknown",
    };
  }
};

export type EsitoGenerazione =
  | EsitoConsegna
  | {
      readonly stato: "nessuna-immagine";
      readonly codice: 200;
      readonly corpo: { data: ""; error: string };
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
    return { stato: "nessuna-immagine", codice: 200, corpo: { data: "", error: fonte.errore } };
  }
  return consegnaImmagine(
    {
      dati: fonte.dati,
      contentType: fonte.type,
      prompt: richiesta.prompt,
      chiesta: richiesta.chiesta,
      chiaveConservazione: richiesta.chiaveConservazione,
    },
    dipendenze,
  );
};
