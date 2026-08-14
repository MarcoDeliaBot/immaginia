// ─────────────────────────────────────────────────────────────────────────────
// IL VERDETTO SU DISCO — scritto per intero, e poi RILETTO DA LÌ.
//
// ⚠️ I DUE DIFETTI CHE QUESTO FILE CHIUDE, IN ORDINE DI GRAVITÀ.
//
// 1. **Il file canonico era un pezzo di carta.** La corsa scriveva
//    `verdetto.json` subito, cioè vuoto: le celle umane a quel punto non
//    esistono. Poi una persona compilava `verdetto.csv`, e il confronto
//    ricostruiva tutto **in memoria**. Sul disco restava un file che il
//    documento chiamava «forma canonica» e che conteneva 120 celle vuote.
//
// 2. **E anche dopo averlo scritto, nessuno lo leggeva.** La prima correzione
//    lo scriveva e poi restituiva **l'oggetto che aveva in mano**: se la
//    scrittura fosse fallita a metà, o se qualcuno avesse toccato il file, il
//    confronto non se ne sarebbe accorto — stava confrontando la memoria. Un
//    file che nessuno rilegge non è una forma canonica: è un effetto collaterale.
//
// Adesso il giro è chiuso: si valida il CSV, si scrive **atomicamente**, e poi
// si **rilegge il file** e lo si valida di nuovo — chiavi, ordine, e
// corrispondenza con il CSV. Quello che torna a chi confronta è il contenuto
// del disco, non quello della memoria. Se i due divergono, ci si ferma.
//
// ⚠️ La scrittura atomica non è pignoleria: `writeFileSync` diretto lascia, se
// il processo muore a metà, un JSON troncato che il prossimo lettore
// prenderebbe per buono — lo stesso difetto in versione peggiore, perché
// sembrerebbe aggiornato.
// ─────────────────────────────────────────────────────────────────────────────

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { improntaAssi, type AssiCorsa } from "@/lib/banco-render-3d";
import {
  celleAttese,
  celleVuote,
  chiaveCella,
  esitoDaManifesto,
  leggiVerdetto,
  verdettoCanonico,
  type CellaVerdetto,
  type RigaCorsa,
  type VerdettoCanonico,
} from "@/lib/banco-render-3d-esito";

/** I tre file di una corsa. Un posto solo dove sono scritti i nomi. */
export const percorsiCorsa = (cartella: string) => ({
  manifesto: join(cartella, "manifesto.json"),
  csv: join(cartella, "verdetto.csv"),
  json: join(cartella, "verdetto.json"),
});

/**
 * Scrittura atomica: si scrive accanto, poi si sposta.
 *
 * `rename` dentro la stessa cartella è l'unica operazione che il sistema
 * garantisce indivisibile: o c'è il file vecchio, o c'è quello nuovo, mai un
 * file a metà. Il temporaneo si toglie se lo spostamento non riesce, altrimenti
 * resterebbe lì a confondere chi guarda la cartella.
 */
export const scriviAtomico = (percorso: string, testo: string): void => {
  const temporaneo = `${percorso}.parziale`;
  try {
    writeFileSync(temporaneo, testo);
    renameSync(temporaneo, percorso);
  } catch (errore) {
    if (existsSync(temporaneo)) {
      try {
        unlinkSync(temporaneo);
      } catch {
        /* se non si riesce a togliere il temporaneo, l'errore vero è l'altro */
      }
    }
    throw errore;
  }
};

/** Quello che serve dal manifesto: si legge, non si indovina. */
interface ManifestoLetto {
  readonly versioneBanco: string;
  readonly improntaAssi: string;
  readonly assi: AssiCorsa;
  readonly completa: boolean;
  readonly baseline: boolean;
  readonly secco?: boolean;
  readonly righe: readonly RigaCorsa[];
}

export interface EsitoConsolidamento {
  readonly ok: boolean;
  readonly errori: readonly string[];
  /** Il verdetto **riletto dal disco**, oppure `null`. Mai quello in memoria. */
  readonly verdetto: VerdettoCanonico | null;
  readonly aggiornato: boolean;
}

const senzaManifesto = (errore: string): EsitoConsolidamento => ({
  ok: false,
  errori: [errore],
  verdetto: null,
  aggiornato: false,
});

const leggiManifesto = (
  cartella: string,
): { manifesto: ManifestoLetto | null; errori: string[] } => {
  const percorsi = percorsiCorsa(cartella);
  if (!existsSync(percorsi.manifesto)) return { manifesto: null, errori: [`manca ${percorsi.manifesto}`] };
  let manifesto: ManifestoLetto;
  try {
    manifesto = JSON.parse(readFileSync(percorsi.manifesto, "utf8")) as ManifestoLetto;
  } catch (errore) {
    return { manifesto: null, errori: [`il manifesto non si legge: ${(errore as Error).message}`] };
  }
  if (!manifesto.assi) {
    return {
      manifesto: null,
      errori: ["il manifesto non porta gli assi: corsa di una versione vecchia dello strumento"],
    };
  }
  return { manifesto, errori: [] };
};

/**
 * Le incoerenze **dentro** un manifesto, prima ancora di guardare i verdetti.
 *
 * ⚠️ Due domande, e nessuna delle due si fida di quello che il file dichiara:
 *   · l'impronta scritta corrisponde agli assi che il file si porta dietro?
 *   · completezza e baseline **ricalcolate dalle righe** coincidono con quelle
 *     dichiarate? Un manifesto con `completa: true` scritto a mano su una corsa
 *     bucata è esattamente il modo in cui una corsa storta diventerebbe una
 *     baseline.
 */
export const incoerenzeManifesto = (manifesto: ManifestoLetto): string[] => {
  const errori: string[] = [];
  const ricalcolata = improntaAssi(manifesto.assi);
  if (ricalcolata !== manifesto.improntaAssi) {
    errori.push(
      `l'impronta scritta nel manifesto non corrisponde ai suoi assi (${manifesto.improntaAssi.slice(0, 12)}… contro ${ricalcolata.slice(0, 12)}…)`,
    );
  }
  const ricalcolato = esitoDaManifesto({
    righe: manifesto.righe ?? [],
    assi: manifesto.assi,
    secco: manifesto.secco,
  });
  if (ricalcolato.completa !== manifesto.completa) {
    errori.push(
      `il manifesto dichiara completa=${manifesto.completa}, ma le sue righe dicono ${ricalcolato.completa}`,
    );
  }
  if (ricalcolato.baseline !== manifesto.baseline) {
    errori.push(
      `il manifesto dichiara baseline=${manifesto.baseline}, ma le sue righe dicono ${ricalcolato.baseline}`,
    );
  }
  return errori;
};

/**
 * Il verdetto canonico **letto dal disco** e verificato contro il CSV.
 *
 * È il consumatore vero: chi confronta passa di qui, non dall'oggetto che
 * qualcun altro aveva in mano. Se il JSON manca, è troncato, ha altre chiavi o
 * dice qualcosa di diverso dal CSV, torna `null` con il motivo — e nessuno
 * confronta niente.
 */
export const leggiVerdettoCanonico = (
  cartella: string,
): { verdetto: VerdettoCanonico | null; errori: readonly string[] } => {
  const percorsi = percorsiCorsa(cartella);
  const { manifesto, errori: erroriManifesto } = leggiManifesto(cartella);
  if (!manifesto) return { verdetto: null, errori: erroriManifesto };
  if (!existsSync(percorsi.json)) return { verdetto: null, errori: [`manca ${percorsi.json}`] };
  if (!existsSync(percorsi.csv)) return { verdetto: null, errori: [`manca ${percorsi.csv}`] };

  let letto: VerdettoCanonico;
  try {
    letto = JSON.parse(readFileSync(percorsi.json, "utf8")) as VerdettoCanonico;
  } catch (errore) {
    return { verdetto: null, errori: [`verdetto.json non si legge: ${(errore as Error).message}`] };
  }

  const errori: string[] = [];
  if (letto.improntaAssi !== manifesto.improntaAssi) {
    errori.push("verdetto.json porta un'impronta degli assi diversa da quella del manifesto");
  }
  if (letto.versioneBanco !== manifesto.versioneBanco) {
    errori.push("verdetto.json porta una versione del banco diversa da quella del manifesto");
  }
  // ⚠️ Anche il campo in cima: `completa` dentro il verdetto deve dire quello
  // che dice il manifesto. Un JSON che si dichiara completo su una corsa che non
  // lo è sarebbe valido, diverso, e falso — e il confronto lo prenderebbe per
  // buono senza aprire nient'altro.
  if (letto.completa !== manifesto.completa) {
    errori.push(
      `verdetto.json dichiara completa=${letto.completa}, il manifesto dice ${manifesto.completa}`,
    );
  }
  if (!Array.isArray(letto.celle)) {
    return { verdetto: null, errori: [...errori, "verdetto.json non contiene un elenco di celle"] };
  }

  // ⚠️ Il confronto con il CSV è quello che rende il giro chiuso: il file su
  // disco deve dire **esattamente** quello che dice il foglio compilato. Se
  // qualcuno tocca l'uno o l'altro, qui si vede.
  const attese = celleAttese(manifesto.assi);
  const dalCsv = leggiVerdetto(readFileSync(percorsi.csv, "utf8"), attese);
  errori.push(...dalCsv.errori);
  if (!dalCsv.errori.length) {
    const atteso = verdettoCanonico(
      {
        versioneBanco: manifesto.versioneBanco,
        improntaAssi: manifesto.improntaAssi,
        completa: manifesto.completa,
      },
      dalCsv.celle,
    );
    if (letto.celle.length !== atteso.celle.length) {
      errori.push(`verdetto.json ha ${letto.celle.length} celle invece di ${atteso.celle.length}`);
    } else {
      for (let i = 0; i < atteso.celle.length; i += 1) {
        const a = atteso.celle[i];
        const b = letto.celle[i] as CellaVerdetto | undefined;
        // ⚠️ Si confronta la cella INTERA, non solo chiave e verdetto: anche il
        // giudice e la nota. Il giudice dice chi ha risposto — scambiarlo
        // trasformerebbe una misura della macchina in un giudizio umano — e la
        // nota è dove la macchina scrive che cosa ha misurato. Una divergenza
        // valida ma diversa resta una divergenza.
        const differenza = !b
          ? "cella assente"
          : chiaveCella(a) !== chiaveCella(b)
            ? `chiave ${chiaveCella(b)}`
            : a.verdetto !== b.verdetto
              ? `verdetto ${b.verdetto} invece di ${a.verdetto}`
              : a.giudice !== b.giudice
                ? `giudice ${b.giudice} invece di ${a.giudice}`
                : a.note !== b.note
                  ? `nota «${b.note}» invece di «${a.note}»`
                  : null;
        if (differenza) {
          errori.push(`verdetto.json non corrisponde al CSV alla cella ${chiaveCella(a)}: ${differenza}`);
          break;
        }
      }
    }
    const vuote = celleVuote(letto.celle);
    if (vuote.length) {
      errori.push(`verdetto.json ha ${vuote.length} celle vuote (la prima: ${chiaveCella(vuote[0])})`);
    }
  }

  return errori.length ? { verdetto: null, errori } : { verdetto: letto, errori: [] };
};

/**
 * Legge il CSV, valida, scrive il JSON canonico — e **poi lo rilegge**.
 *
 * ⚠️ Non scrive niente se il manifesto è incoerente, se il CSV non è valido o
 * se resta anche una sola cella vuota — **compresa quella della macchina**: una
 * cella di misura vuota vuol dire che quell'immagine non è stata misurata, cioè
 * che la corsa ha un buco. In tutti quei casi il JSON vecchio resta dov'è,
 * vecchio e riconoscibile, invece di essere sostituito da uno nuovo e falso.
 */
export const consolidaVerdetto = (cartella: string): EsitoConsolidamento => {
  const percorsi = percorsiCorsa(cartella);
  const { manifesto, errori: erroriManifesto } = leggiManifesto(cartella);
  if (!manifesto) return senzaManifesto(erroriManifesto[0]);
  if (!existsSync(percorsi.csv)) return senzaManifesto(`manca ${percorsi.csv}`);

  const errori: string[] = [...incoerenzeManifesto(manifesto)];

  const attese = celleAttese(manifesto.assi);
  const lettura = leggiVerdetto(readFileSync(percorsi.csv, "utf8"), attese);
  errori.push(...lettura.errori);

  const vuote = celleVuote(lettura.celle);
  if (vuote.length) {
    errori.push(
      `${vuote.length} celle non compilate su ${attese.length} (la prima: ${chiaveCella(vuote[0])})`,
    );
  }

  if (errori.length) return { ok: false, errori, verdetto: null, aggiornato: false };

  const testo = `${JSON.stringify(
    verdettoCanonico(
      {
        versioneBanco: manifesto.versioneBanco,
        improntaAssi: manifesto.improntaAssi,
        completa: manifesto.completa,
      },
      lettura.celle,
    ),
    null,
    2,
  )}\n`;
  const prima = existsSync(percorsi.json) ? readFileSync(percorsi.json, "utf8") : null;
  scriviAtomico(percorsi.json, testo);

  // ⚠️ E adesso si rilegge dal disco. Quello che torna a chi confronta è il
  // contenuto del file, non l'oggetto che abbiamo appena costruito: se la
  // scrittura non fosse arrivata dove doveva, o se il file dicesse altro, il
  // giro si ferma qui invece di confrontare la memoria.
  const riletto = leggiVerdettoCanonico(cartella);
  if (!riletto.verdetto) {
    return {
      ok: false,
      errori: [
        "il verdetto è stato scritto ma la rilettura dal disco non lo conferma",
        ...riletto.errori,
      ],
      verdetto: null,
      aggiornato: prima !== testo,
    };
  }

  return { ok: true, errori: [], verdetto: riletto.verdetto, aggiornato: prima !== testo };
};
