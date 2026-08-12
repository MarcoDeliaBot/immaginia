// ─────────────────────────────────────────────────────────────────────────────
// LA CONSEGNA DI UN'IMMAGINE GENERATA — misurata, non creduta.
//
// Le misure che escono di qui sono quelle lette sul **file ricevuto**, mai
// quelle del preset richiesto: sono loro a finire nella risposta, nel database e
// nella pagina del progetto. Finché il fornitore rispetta la richiesta le due
// cose coincidono; quando non lo fa, credergli significa consegnare
// un'immagine che qualcun altro, più a valle, stira o ritaglia in silenzio.
//
// Misurare, conservare e contare entrano come **parametri**: è ciò che rende
// questa decisione verificabile senza sessione, token del fornitore e rete.
//
// Tre esiti e non due: «non l'ho potuta misurare» e «l'ha mandata sbagliata»
// sono due messaggi diversi per chi legge e due azioni diverse per chi riprova.
//
// ⚠️ SI CONTA SEMPRE, ANCHE QUANDO SI RIFIUTA. L'unità venduta è «operazioni
// AI» (pagina dei prezzi, scheda in `/account`) e il tetto per piano è derivato
// dal costo che sosteniamo noi: quando il fornitore ha prodotto un'immagine il
// costo c'è già stato, e non contarla aprirebbe un buco — chiedere una
// proporzione che il fornitore non rispetta costerebbe a noi e niente a chi la
// chiede. La regola di `consumo-ai.ts` («si conta dopo che l'operazione è
// riuscita») riguarda il tentativo **senza risultato**, che qui non arriva.
// ─────────────────────────────────────────────────────────────────────────────

import {
  confrontaProporzioni,
  rapportoArrotondato,
  spiegaProporzioneNonMisurabile,
  spiegaProporzioneSbagliata,
  type Misura,
} from "@/lib/proporzioni-immagine";

/** Le misure chieste al fornitore, con l'etichetta che la persona ha visto. */
export interface ProporzioneChiesta extends Misura {
  readonly label: string;
}

export interface RichiestaConsegna {
  readonly dati: Buffer;
  readonly contentType: string;
  readonly prompt: string;
  readonly chiesta: ProporzioneChiesta;
}

/**
 * Le tre cose che toccano il mondo, iniettate.
 *
 * `conserva` torna l'indirizzo con cui rileggere l'immagine, oppure `null` —
 * che non è un errore: vuol dire «questa persona non ha il Pro». Se invece
 * **solleva**, l'eccezione esce da qui e la richiesta fallisce: la politica
 * «una generazione riuscita non fallisce per colpa del salvataggio» vive
 * nell'implementazione (`lib/server/immagini-generate.ts`), non in questa
 * funzione, che non la indovina.
 */
export interface DipendenzeConsegna {
  readonly misura: (dati: Buffer) => Promise<Misura | null>;
  readonly conserva: (
    dati: Buffer,
    contentType: string,
    prompt: string,
    misura: Misura,
  ) => Promise<string | null>;
  readonly conta: () => Promise<void>;
}

export type EsitoConsegna =
  | {
      readonly stato: "consegnata";
      readonly codice: 200;
      readonly corpo: {
        data: string;
        width: number;
        height: number;
        rapporto: number;
        tenuta?: string;
      };
    }
  | {
      readonly stato: "non-misurabile" | "proporzione-sbagliata";
      readonly codice: 422;
      readonly corpo: {
        data: "";
        error: string;
        messaggio: string;
        width?: number;
        height?: number;
        rapporto?: number;
        chieste?: { width: number; height: number };
      };
    };

export const consegnaImmagine = async (
  { dati, contentType, prompt, chiesta }: RichiestaConsegna,
  { misura, conserva, conta }: DipendenzeConsegna,
): Promise<EsitoConsegna> => {
  // ⚠️ PRIMA DI OGNI USCITA. Essere qui vuol dire che il fornitore ha prodotto
  // un'immagine, e da quel momento il costo è nostro: il conteggio non dipende
  // da come andrà il controllo. In fondo alla funzione sarebbe saltabile da
  // ogni `return` aggiunto in futuro.
  await conta();

  const vera = await misura(dati);
  if (!vera) {
    return {
      stato: "non-misurabile",
      codice: 422,
      corpo: {
        data: "",
        error: "non-misurabile",
        messaggio: spiegaProporzioneNonMisurabile(chiesta),
      },
    };
  }

  const esito = confrontaProporzioni(chiesta, vera);
  if (!esito.ok) {
    // Le misure vere escono anche nel rifiuto: chi legge i registri deve poter
    // vedere che cosa è arrivato senza rigenerare l'immagine per saperlo.
    return {
      stato: "proporzione-sbagliata",
      codice: 422,
      corpo: {
        data: "",
        error: "proporzione-sbagliata",
        messaggio: spiegaProporzioneSbagliata(chiesta, vera),
        width: vera.width,
        height: vera.height,
        rapporto: rapportoArrotondato(vera),
        chieste: { width: chiesta.width, height: chiesta.height },
      },
    };
  }

  // ⚠️ `vera` e non `chiesta`: nel database finiscono le misure del file, così
  // l'elenco delle immagini conservate le riporta vere anche domani, quando il
  // preset non c'è più.
  const tenuta = await conserva(dati, contentType, prompt, vera);
  return {
    stato: "consegnata",
    codice: 200,
    corpo: {
      data: `data:${contentType};base64,${dati.toString("base64")}`,
      width: vera.width,
      height: vera.height,
      rapporto: rapportoArrotondato(vera),
      ...(tenuta ? { tenuta } : {}),
    },
  };
};
