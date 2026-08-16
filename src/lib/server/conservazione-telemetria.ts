// ─────────────────────────────────────────────────────────────────────────────
// QUANDO UN'IMMAGINE GENERATA NON SI RIESCE A CONSERVARE, QUALCUNO LO SA
// (voce 131, 13/8).
//
// ── PERCHÉ ESISTE ──
// Un guasto che vede solo la persona a cui è capitato è un guasto che non
// esiste: lei chiude la pagina, noi non sappiamo niente, e la promessa «le
// ritrovi qui anche domani» continua a essere scritta sulla pagina dei prezzi.
// Questo modulo scrive il fatto dove l'Admin lo trova, accanto ai consumi
// dell'AI — cioè accanto alla domanda che uno si fa quando lo legge: «quanto
// spesso succede, e a chi?».
//
// ── ⚠️ CHE COSA **NON** SI REGISTRA, E NON PER PIGRIZIA ──
// Non il testo con cui l'immagine è stata chiesta, non i byte, non la chiave
// dell'oggetto. Il prompt di una persona è roba sua: la conservazione ne tiene
// già una copia troncata **per lei** (`immagine_generata.prompt`, che lei
// rilegge nella sua pagina), e allargare quella conservazione a un registro che
// legge l'amministratore sarebbe tenere di più di quanto la voce autorizza —
// la voce dice, testualmente, di «non allargare la conservazione del prompt
// oltre quello che già si tiene».
//
// Resta l'identificativo della persona, che sta nella **colonna** di ogni
// evento di prodotto e non è un dato in più aggiunto da qui: senza, la domanda
// «è una persona sola o sono tutti?» non ha risposta, ed è la prima che si fa
// chi guarda. E resta il **motivo**, che è una categoria di sette parole, non un
// messaggio.
//
// ── LA TELEMETRIA NON PUÒ ROMPERE NIENTE ──
// `recordProductEvent` inghiotte già i propri errori. Qui si aggiunge la stessa
// regola un piano più su: chi chiama non aspetta nemmeno l'esito quando non gli
// serve. Una consegna riuscita non può fallire perché non siamo riusciti a
// prendere nota di un guasto.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import {
  EVENTO_CONSERVAZIONE_FALLITA,
  EVENTO_CONSERVAZIONE_RECUPERATA,
  type MotivoConservazione,
} from "@/lib/conservazione-generata";
import { recordProductEvent } from "@/lib/server/product-events";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";

/** Al primo colpo o dopo che qualcuno ha premuto «Riprova»: sono due storie diverse. */
export type Tentativo = "primo" | "riprova";

/**
 * Chi scrive l'evento. In produzione è `recordProductEvent`; entra come
 * parametro **perché «non si registra il prompt» è una promessa che va
 * provata**, e provarla vuol dire guardare che cosa esce di qui — cosa che
 * senza questo parametro richiederebbe un database.
 */
export type Registratore = typeof recordProductEvent;

export const registraConservazioneFallita = async (
  dati: {
    userId: string | null;
    motivo: MotivoConservazione;
    tentativo: Tentativo;
  },
  registra: Registratore = recordProductEvent,
): Promise<void> => {
  await registra({
    name: EVENTO_CONSERVAZIONE_FALLITA,
    userId: dati.userId,
    sessionId: "server",
    // ⚠️ Due sole proprietà, e sono tutte e due categorie chiuse. Vedi in cima.
    // Niente prompt, niente chiave dell'oggetto, niente byte.
    properties: { motivo: dati.motivo, tentativo: dati.tentativo },
  });
};

/**
 * La riprova ha rimesso a posto le cose.
 *
 * ⚠️ Si registra anche il **lieto fine**, e non è decorazione: senza, il
 * pannello direbbe «dieci conservazioni fallite» dove magari nove sono state
 * recuperate in venti secondi. Un numero che conta solo i guasti fa sembrare
 * rotto un meccanismo che sta funzionando come previsto.
 */
export const registraConservazioneRecuperata = async (
  userId: string | null,
  registra: Registratore = recordProductEvent,
): Promise<void> => {
  await registra({
    name: EVENTO_CONSERVAZIONE_RECUPERATA,
    userId,
    sessionId: "server",
  });
};

export interface ConservazioniDelMese {
  /**
   * ⚠️ SI DISTINGUE «ZERO» DA «NON LO SO», e non è pignoleria.
   *
   * Se il registro non si riesce a leggere — tabella non ancora migrata,
   * database muto — i numeri qui sotto valgono zero. Un pannello che scrivesse
   * «nessun salvataggio fallito» in quel momento starebbe dando una buona
   * notizia che non ha nessun modo di sapere, ed è la stessa famiglia di difetti
   * del `delete()` che «riesce» senza cancellare niente: «non ho guardato» e
   * «va tutto bene» non possono avere la stessa faccia.
   */
  leggibile: boolean;
  /** Quante non sono riuscite, in tutto, questo mese. */
  fallite: number;
  /** Da dove vengono: la domanda subito dopo «quante». */
  perMotivo: { motivo: string; totale: number }[];
  /** Quante sono state rimesse a posto da una riprova. */
  recuperate: number;
  /** Quante persone diverse ne hanno vista almeno una. «È una sola?». */
  persone: number;
}

const NON_LETTO: ConservazioniDelMese = {
  leggibile: false,
  fallite: 0,
  perMotivo: [],
  recuperate: 0,
  persone: 0,
};

/**
 * I numeri per il pannello. Una query sola, sull'indice che c'è già
 * (`product_event_name_time_idx` su nome e istante).
 *
 * ⚠️ Se non si riesce a leggere si torna zero e **non si solleva**: questo
 * riquadro sta dentro la console Admin, e un pannello che alza durante il
 * disegno porta giù l'albero di React — cioè fa sparire tutta la pagina per un
 * numero in fondo. È la lezione già scritta in `admin-ai-panel.tsx`.
 */
export const conservazioniDelMese = async (
  // ⚠️ Iniettabile per le prove: «persone» e un DISTINCT GLOBALE, e provarlo
  // senza database vuol dire poter simulare le righe che la query restituisce.
  leggiRighe: () => Promise<SqlRow[]> = async () =>
    rowsOf(
      await db.execute(sql`
        WITH "eventi" AS (
          SELECT
            "name",
            "userId",
            CASE
              WHEN "name" = ${EVENTO_CONSERVAZIONE_FALLITA}
              THEN COALESCE(("properties"::jsonb)->>'motivo', 'imprevisto')
              ELSE ''
            END AS "motivo"
          FROM "product_event"
          WHERE "name" IN (${EVENTO_CONSERVAZIONE_FALLITA}, ${EVENTO_CONSERVAZIONE_RECUPERATA})
            AND "occurredAt" >= date_trunc('month', now())
        )
        SELECT
          "name",
          "motivo",
          COUNT(*)::int AS "totale",
          COUNT(DISTINCT "userId")::int AS "persone",
          (
            SELECT COUNT(DISTINCT "userId")::int
            FROM "eventi"
            WHERE "name" = ${EVENTO_CONSERVAZIONE_FALLITA}
          ) AS "persone_globali"
        FROM "eventi"
        GROUP BY 1, 2
      `),
    ),
): Promise<ConservazioniDelMese> => {
  try {
    const righe = await leggiRighe();

    const esito: ConservazioniDelMese = {
      leggibile: true,
      fallite: 0,
      perMotivo: [],
      recuperate: 0,
      persone: 0,
    };
    for (const r of righe) {
      const totale = Number(r.totale ?? 0);
      if (String(r.name) === EVENTO_CONSERVAZIONE_RECUPERATA) {
        esito.recuperate += totale;
        continue;
      }
      esito.fallite += totale;
      esito.perMotivo.push({ motivo: String(r.motivo || "imprevisto"), totale });
    }
    // ⚠️ IL TOTALE «PERSONE» E' IL DISTINCT GLOBALE DI userId SUI FALLIMENTI DEL
    // MESE, non la somma dei distinti PER-MOTIVO. La stessa persona con due
    // motivi diversi conta UNA volta: la UI scrive «su X persone» come numero
    // esatto, e sommare i distinti per motivo lo gonfiava. Ogni riga porta lo
    // stesso `persone_globali`; senza righe e zero.
    esito.persone = Number(righe[0]?.persone_globali ?? 0);
    esito.perMotivo.sort((a, b) => b.totale - a.totale);
    return esito;
  } catch {
    // Tabella non ancora migrata o database muto: si dice che non si e letto,
    // non si dice zero. E non si solleva in faccia a chi voleva solo guardare
    // i consumi.
    return NON_LETTO;
  }
};
