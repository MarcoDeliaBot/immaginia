// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — VALIDAZIONE E CHECKSUM (2/8).
//
// ── PERCHÉ NON BASTA LASCIAR FARE A JsBarcode ──
// La libreria sa dire «non valido», e lo fa dentro una callback mentre disegna.
// Due cose non le sa fare, e sono quelle che servono a chi digita:
// · **completare** — chi incolla dodici cifre di un EAN-13 ha in mano un codice
//   giusto a cui manca la cifra di controllo. Rifiutarlo è tecnicamente corretto
//   e praticamente ostile: quella cifra si calcola, e calcolarla è il servizio;
// · **dire cosa manca** — «non valido» non aiuta nessuno. «Servono 13 cifre, ne
//   hai scritte 11» sì.
//
// Quindi la validazione sta qui, prima del disegno, ed è pura: si prova senza
// DOM, senza libreria e senza browser.
//
// ⚠️ Questo modulo NON tocca la geometria. Non c'è nessun punto in cui il
// valore normalizzato cambi la larghezza delle barre o gli spazi: normalizzare
// vuol dire completare la cifra di controllo o mettere in maiuscolo, non
// riscrivere il codice.
// ─────────────────────────────────────────────────────────────────────────────

import type { FormatoBarcode } from "./tipi";

export type MotivoNonValido =
  | "vuoto"
  | "solo-cifre"
  | "lunghezza"
  | "checksum"
  | "caratteri-non-ammessi"
  | "non-supportato";

export type EsitoValidazione =
  | {
      ok: true;
      /** Il valore da passare al generatore: può avere la cifra di controllo aggiunta. */
      normalizzato: string;
      /** `true` quando abbiamo completato noi il codice. Si dice a chi scrive. */
      completato: boolean;
    }
  | {
      ok: false;
      motivo: MotivoNonValido;
      /** Le lunghezze accettate, per scrivere un messaggio utile. */
      lunghezzeAmmesse?: number[];
      /** Quanto è lungo adesso: serve a dire «ne mancano due». */
      lunghezzaAttuale?: number;
    };

const soloCifre = (v: string) => /^\d+$/.test(v);

/**
 * La cifra di controllo dello schema «somma pesata 3-1» usato da EAN, UPC e
 * ITF-14. È lo stesso algoritmo per tutti e quattro: scriverlo quattro volte
 * sarebbe stato il modo più rapido per averne uno sbagliato.
 *
 * ⚠️ Il peso 3 parte dall'ULTIMA cifra e va all'indietro. Partendo dalla prima
 * si ottiene un algoritmo che sembra giusto e sbaglia su tutte le lunghezze
 * pari — un difetto che passa i test scritti su un solo formato.
 */
export const cifraDiControllo = (cifre: string): number => {
  let somma = 0;
  for (let i = 0; i < cifre.length; i += 1) {
    const cifra = Number(cifre[cifre.length - 1 - i]);
    somma += i % 2 === 0 ? cifra * 3 : cifra;
  }
  return (10 - (somma % 10)) % 10;
};

/** Il set di CODE 39, in un posto solo. */
const CODE39_AMMESSI = /^[0-9A-Z\-. $/+%]*$/;

/** Solo caratteri ASCII stampabili: dallo spazio (32) alla tilde (126). */
const stampabileAscii = (valore: string): boolean => {
  for (const carattere of valore) {
    const codice = carattere.codePointAt(0) ?? 0;
    if (codice < 32 || codice > 126) return false;
  }
  return true;
};

interface RegolaNumerica {
  /** Lunghezza del codice SENZA cifra di controllo. */
  senzaControllo: number;
  /** Lunghezza del codice completo. */
  completa: number;
}

const REGOLE: Partial<Record<FormatoBarcode, RegolaNumerica>> = {
  EAN13: { senzaControllo: 12, completa: 13 },
  EAN8: { senzaControllo: 7, completa: 8 },
  UPC: { senzaControllo: 11, completa: 12 },
  ITF14: { senzaControllo: 13, completa: 14 },
};

/**
 * Valida e normalizza un valore per il formato scelto.
 *
 * Restituisce il MOTIVO, non un booleano: il pannello scrive un messaggio
 * diverso per «servono solo cifre» e per «la cifra di controllo non torna», e
 * sono due errori che si correggono in modi diversi.
 */
export const validaValore = (
  grezzo: string,
  formato: FormatoBarcode,
): EsitoValidazione => {
  const valore = grezzo.trim();
  if (!valore) return { ok: false, motivo: "vuoto" };

  const regola = REGOLE[formato];
  if (regola) {
    if (!soloCifre(valore)) return { ok: false, motivo: "solo-cifre" };
    if (valore.length === regola.senzaControllo) {
      // Completiamo noi: chi ha in mano dodici cifre di un EAN-13 ha un codice
      // giusto a cui manca il controllo, non un errore.
      return {
        ok: true,
        normalizzato: valore + String(cifraDiControllo(valore)),
        completato: true,
      };
    }
    if (valore.length === regola.completa) {
      const corpo = valore.slice(0, -1);
      const attesa = cifraDiControllo(corpo);
      if (Number(valore[valore.length - 1]) !== attesa) {
        return { ok: false, motivo: "checksum" };
      }
      return { ok: true, normalizzato: valore, completato: false };
    }
    return {
      ok: false,
      motivo: "lunghezza",
      lunghezzeAmmesse: [regola.senzaControllo, regola.completa],
      lunghezzaAttuale: valore.length,
    };
  }

  if (formato === "CODE39") {
    // ⚠️ SI ALZA IL MAIUSCOLO, e non è una comodità: CODE 39 non ha le
    // minuscole nel proprio alfabeto. Chi scrive «immaginia» non sta chiedendo
    // un codice diverso — sta scrivendo come si scrive.
    const alto = valore.toUpperCase();
    if (!CODE39_AMMESSI.test(alto)) {
      return { ok: false, motivo: "caratteri-non-ammessi" };
    }
    return { ok: true, normalizzato: alto, completato: alto !== valore };
  }

  if (formato === "CODE128") {
    // CODE 128 accetta l'ASCII stampabile. Fuori di lì la libreria produrrebbe
    // un codice che non rappresenta ciò che è stato scritto.
    //
    // ⚠️ Si contano i codici dei caratteri invece di usare un'espressione
    // regolare con `\x20-\x7E`: quella forma fa scattare `no-control-regex`, e
    // per farla passare servirebbe una disabilitazione — cioè una riga di
    // debito per una cosa che si scrive meglio senza.
    if (!stampabileAscii(valore)) {
      return { ok: false, motivo: "caratteri-non-ammessi" };
    }
    return { ok: true, normalizzato: valore, completato: false };
  }

  return { ok: false, motivo: "non-supportato" };
};

/**
 * I formati su cui la modalità artistica è ammessa.
 *
 * ⚠️ SONO TUTTI, e vale la pena scrivere perché. La modalità artistica non
 * tocca la codifica: prende il barcode già generato e accorcia la parte alta
 * delle barre. Non c'è nessun formato per cui questo cambi il contenuto — la
 * differenza è semmai QUANTO margine di lettura resta, ed è ciò che governa la
 * zona protetta, non un elenco di esclusioni.
 *
 * Restano però due formati su cui l'avviso è più forte, perché la loro
 * struttura di controllo vive nelle barre lunghe ai bordi e al centro.
 */
export const FORMATI_CON_GUARDIE: FormatoBarcode[] = ["EAN13", "EAN8", "UPC"];

export const vuoleAvvisoGuardie = (formato: FormatoBarcode): boolean =>
  FORMATI_CON_GUARDIE.includes(formato);
