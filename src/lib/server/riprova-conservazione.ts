// ─────────────────────────────────────────────────────────────────────────────
// RIPETERE **SOLO** IL SALVATAGGIO (voce 131, 13/8).
//
// ── CHE COS'È QUESTA FUNZIONE, DETTO IN UNA RIGA ──
// La seconda metà di `consegnaImmagine` senza la prima: si conserva un'immagine
// che è **già stata generata, già misurata, già consegnata e già contata**.
//
// ── ⚠️ LE DUE COSE CHE QUI NON POSSONO SUCCEDERE, PER COSTRUZIONE ──
// Non «non succedono perché ho fatto attenzione»: **non hanno un modo di
// succedere**, ed è il punto di tutto il disegno.
//
//   1. **Nessuna seconda generazione.** Questa funzione non riceve nessuna
//      fonte: non ha il fornitore, non ha il ripiego, non ha il testo del
//      modello. I byte le arrivano già fatti. Non c'è nessuna riga da cui possa
//      partire una chiamata a un servizio che costa.
//   2. **Nessun secondo addebito.** `DipendenzeRiprova` non ha `conta`, e non è
//      una dimenticanza: `consegnaImmagine` ce l'ha perché lì il fornitore ha
//      appena lavorato e il costo è già nostro. Qui non ha lavorato nessuno —
//      l'operazione è la stessa di prima, e contarla una seconda volta
//      significherebbe far pagare due volte una persona a cui era andato storto
//      qualcosa di NOSTRO. Togliere il parametro è il modo di renderlo
//      impossibile invece di raccomandarlo in un commento.
//
// ── PERCHÉ SI RIMISURA, VISTO CHE È LA STESSA IMMAGINE ──
// Perché i byte tornano **dal browser**, e ciò che torna da fuori non è una
// fonte: sono le misure vere del file che finiscono nella riga del database e
// che domani l'elenco ripete. Fidarsi di due numeri dichiarati nel corpo della
// richiesta vorrebbe dire lasciare che l'elenco racconti misure che nessuno ha
// letto — esattamente il difetto che la voce 106 ha tolto dall'altra metà.
//
// ── E L'IDEMPOTENZA STA NELLA CHIAVE **E NEL TIPO** ──
// Qui c'era scritto che stava nella chiave, e basta. Era falso, ed è costato
// esattamente la cosa che questa voce doveva impedire: dalla chiave discende il
// nome dell'oggetto su R2, ma l'**estensione** la decide il `contentType` — che
// nella riprova arriva dall'intestazione del data URL rimandato dal browser.
// Bastava un'etichetta diversa perché la stessa immagine, sulla stessa chiave,
// finisse su un SECONDO oggetto, con una seconda prenotazione di byte e una
// seconda riga — `ON CONFLICT` non scatta mai su due chiavi diverse.
// Perciò il tipo si rilegge sui **byte** (`tipoImmagineReale`), che sono gli
// stessi del primo tentativo. Questa funzione non inventa né la chiave né il
// tipo: li ricava tutti e due da qualcosa che non cambia fra un tentativo e
// l'altro.
// ─────────────────────────────────────────────────────────────────────────────

import {
  tipoImmagineReale,
  type EsitoConservazione,
} from "@/lib/conservazione-generata";
import type { Misura } from "@/lib/proporzioni-immagine";

export interface RichiestaRiprova {
  readonly dati: Buffer;
  readonly contentType: string;
  readonly prompt: string;
  /** La stessa chiave di idempotenza del primo tentativo, già validata. */
  readonly chiave: string;
}

/**
 * Le due cose che toccano il mondo. **Due, e non tre**: vedi il punto 2 in
 * cima — qui non si conta niente.
 */
export interface DipendenzeRiprova {
  readonly misura: (dati: Buffer) => Promise<Misura | null>;
  readonly conserva: (richiesta: {
    readonly dati: Buffer;
    readonly contentType: string;
    readonly prompt: string;
    readonly misura: Misura;
    readonly chiave: string;
  }) => Promise<EsitoConservazione>;
}

export type EsitoRiprova =
  | {
      readonly stato: "conservata";
      readonly codice: 200;
      readonly corpo: { ok: true; tenuta: string };
    }
  | {
      readonly stato: "non-misurabile";
      readonly codice: 422;
      readonly corpo: { ok: false; error: "non-misurabile" };
    }
  | {
      readonly stato: "non-prevista";
      readonly codice: 200;
      readonly corpo: { ok: false; error: "non-prevista" };
    }
  | {
      readonly stato: "fallita";
      readonly codice: 503;
      readonly corpo: { ok: false; error: "conservazione-fallita"; motivo: string };
    };

export const riprovaConservazione = async (
  { dati, contentType, prompt, chiave }: RichiestaRiprova,
  { misura, conserva }: DipendenzeRiprova,
): Promise<EsitoRiprova> => {
  const vera = await misura(dati);
  if (!vera) {
    // Non è l'immagine che abbiamo consegnato noi, o non è un'immagine: non si
    // conserva qualcosa che non si è potuto leggere.
    return { stato: "non-misurabile", codice: 422, corpo: { ok: false, error: "non-misurabile" } };
  }

  // ⚠️ Il tipo si rilegge sui byte e non si prende dall'intestazione del data
  // URL: quella arriva da fuori, e da lei dipende il nome del file. Vedi in cima.
  const esito = await conserva({
    dati,
    contentType: tipoImmagineReale(dati, contentType),
    prompt,
    misura: vera,
    chiave,
  });

  if (esito.stato === "conservata") {
    return { stato: "conservata", codice: 200, corpo: { ok: true, tenuta: esito.indirizzo } };
  }
  if (esito.stato === "fallita") {
    // ⚠️ 503 e non 200: «non ce l'ho fatta» deve vedersi anche nei registri,
    // non solo dentro un campo del corpo. È la stessa scelta della rotta che
    // cancella un'immagine quando lo spazio non conferma.
    return {
      stato: "fallita",
      codice: 503,
      corpo: { ok: false, error: "conservazione-fallita", motivo: esito.motivo },
    };
  }
  // ⚠️ «Non prevista» e «non autorizzata» arrivano qui insieme, e non è una
  // svista: nella riprova la sessione c'è già stata verificata dalla rotta,
  // quindi l'unico modo di finire su `non-autorizzata` è un piano che nel
  // frattempo non conserva più. Per chi guarda è la stessa frase — «questo
  // piano non tiene le immagini» — e non è un errore: 200, nessun allarme,
  // nessuna riprova offerta di nuovo.
  return { stato: "non-prevista", codice: 200, corpo: { ok: false, error: "non-prevista" } };
};
