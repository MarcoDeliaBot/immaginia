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
  conservazionePubblica,
  tipoImmagineReale,
  type ConservazionePubblica,
  type EsitoConservazione,
} from "@/lib/conservazione-generata";
import {
  confrontaMisure,
  rapportoArrotondato,
  spiegaProporzioneNonMisurabile,
  spiegaProporzioneSbagliata,
  spiegaTagliaSbagliata,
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
  /**
   * La chiave con cui **questa** immagine si conserva, decisa prima di provarci
   * (voce 131).
   *
   * ⚠️ Nasce qui e non dentro chi conserva, perché deve valere anche per la
   * riprova: è lei che rende il secondo tentativo la ripetizione del primo
   * invece di una scrittura nuova. Da lei discende il nome dell'oggetto su R2,
   * quindi riprovare due volte non produce due file, non prenota due volte i
   * byte e non aggiunge una seconda riga.
   */
  readonly chiaveConservazione: string;
}

/**
 * Le tre cose che toccano il mondo, iniettate.
 *
 * `conserva` torna un **esito**, non un indirizzo (voce 131): «non l'ho
 * conservata» aveva tre significati diversi — piano che non la prevede, nessuna
 * sessione, guasto vero — e uno solo dei tre merita un avviso e una riprova.
 * Chi legge non poteva distinguerli, quindi la pagina taceva anche quando
 * avrebbe dovuto parlare.
 *
 * ⚠️ Se `conserva` **solleva**, l'eccezione esce da qui e la richiesta
 * fallisce: la politica «una generazione riuscita non fallisce per colpa del
 * salvataggio» vive nell'implementazione (`lib/server/immagini-generate.ts`),
 * non in questa funzione, che non la indovina.
 */
export interface DipendenzeConsegna {
  readonly misura: (dati: Buffer) => Promise<Misura | null>;
  readonly conserva: (richiesta: {
    readonly dati: Buffer;
    readonly contentType: string;
    readonly prompt: string;
    readonly misura: Misura;
    readonly chiave: string;
  }) => Promise<EsitoConservazione>;
  readonly conta: () => Promise<void>;
  /**
   * Firma la RICEVUTA con cui ripetere solo il salvataggio (15/8).
   *
   * ⚠️ Torna `null` quando non si puo' firmare — tipicamente perche' manca
   * `AUTH_SECRET`. In quel caso l'immagine esce lo stesso e si dice che non e'
   * stata messa via, ma non si offre nessuna riprova: una riprova che il
   * server non saprebbe verificare sarebbe una porta aperta, non un servizio.
   *
   * ⚠️ E' obbligatoria nel tipo, non facoltativa con un valore predefinito: un
   * predefinito vorrebbe dire che dimenticarla spegne la riprova in silenzio,
   * e nessuna prova se ne accorgerebbe.
   */
  readonly firmaRicevuta: (info: {
    readonly dati: Buffer;
    readonly contentType: string;
    readonly prompt: string;
    readonly misura: Misura;
    readonly chiave: string;
  }) => string | null;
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
        /**
         * C'è **solo quando c'è qualcosa da dire**: il piano non la prevede,
         * non c'era nessuna sessione, oppure il salvataggio non è riuscito.
         * Quando è andato tutto bene manca, e l'indirizzo sta in `tenuta`.
         */
        conservazione?: ConservazionePubblica;
      };
    }
  | {
      readonly stato: "non-misurabile" | "proporzione-sbagliata" | "taglia-sbagliata";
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
  { dati, contentType, prompt, chiesta, chiaveConservazione }: RichiestaConsegna,
  { misura, conserva, conta, firmaRicevuta }: DipendenzeConsegna,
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

  // ⚠️ I PIXEL CHIESTI, NON SOLO LA FORMA. Il perché — e i due casi che una
  // tolleranza sul rapporto non può prendere nemmeno in linea di principio —
  // sta in `lib/proporzioni-immagine.ts`, sopra `confrontaMisure`.
  const esito = confrontaMisure(chiesta, vera);
  if (esito.stato !== "esatta") {
    // Le misure vere escono anche nel rifiuto: chi legge i registri deve poter
    // vedere che cosa è arrivato senza rigenerare l'immagine per saperlo.
    //
    // I due rifiuti portano due parole in codice diverse perché sono due guasti
    // diversi: «forma» vuol dire che la richiesta è stata ignorata, «taglia»
    // che è stata capita e non rispettata.
    const forma = esito.stato === "forma-diversa";
    return {
      stato: forma ? "proporzione-sbagliata" : "taglia-sbagliata",
      codice: 422,
      corpo: {
        data: "",
        error: forma ? "proporzione-sbagliata" : "taglia-sbagliata",
        messaggio: forma
          ? spiegaProporzioneSbagliata(chiesta, vera)
          : spiegaTagliaSbagliata(chiesta, vera),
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
  // ⚠️ IL TIPO CON CUI SI CONSERVA SI LEGGE SUI BYTE (voce 131, 15/8).
  // Dall'estensione dipende il nome dell'oggetto su R2, e finché quel nome
  // dipendeva dal tipo DICHIARATO la riprova poteva scrivere un SECONDO file:
  // bastava che il data URL tornasse dal browser con un'etichetta diversa da
  // quella con cui il fornitore l'aveva mandata. I byte, invece, sono gli
  // stessi al primo tentativo e alla riprova.
  const tipoVero = tipoImmagineReale(dati, contentType);
  const tenuta = await conserva({
    dati,
    contentType: tipoVero,
    prompt,
    misura: vera,
    chiave: chiaveConservazione,
  });
  // ⚠️ L'IMMAGINE ESCE COMUNQUE, E QUESTA È LA RIGA CHE LO GARANTISCE (voce 131).
  // Il corpo si costruisce dopo aver saputo com'è andata la conservazione, ma
  // **non dipende** da com'è andata: `data`, `width`, `height` e `rapporto` sono
  // gli stessi in tutti e quattro gli esiti. Una generazione riuscita non si
  // ritira perché il salvataggio non è riuscito — chi ha appena generato riceve
  // il suo file, e semmai gli si dice anche che non è stato messo via.
  // ⚠️ SI FIRMA SOLO QUANDO SI RIPROVA, e non e' un'ottimizzazione: una
  // ricevuta emessa per una conservazione RIUSCITA sarebbe un permesso di
  // scrittura regalato a chi non ne ha bisogno, valido quindici minuti.
  const ricevuta =
    tenuta.stato === "fallita"
      ? firmaRicevuta({ dati, contentType: tipoVero, prompt, misura: vera, chiave: chiaveConservazione })
      : null;
  const conservazione = conservazionePubblica(tenuta, ricevuta);
  return {
    stato: "consegnata",
    codice: 200,
    corpo: {
      // ⚠️ E il tipo VERO anche qui: è QUESTO data URL che il browser rimanda
      // indietro quando preme «Riprova», quindi deve dichiarare gli stessi
      // byte che abbiamo scritto — o la riprova ripartirebbe da un'etichetta
      // diversa e tornerebbe a produrre un secondo oggetto.
      data: `data:${tipoVero};base64,${dati.toString("base64")}`,
      width: vera.width,
      height: vera.height,
      rapporto: rapportoArrotondato(vera),
      ...(tenuta.stato === "conservata" ? { tenuta: tenuta.indirizzo } : {}),
      ...(conservazione ? { conservazione } : {}),
    },
  };
};
