import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ID_PROGETTO_DEMO } from "@/lib/demo";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// LE VETRINE PUBBLICHE NON MOSTRANO IL PROGETTO DEMO (voce 105)
//
// ── PERCHÉ SERVE, VISTO CHE LA DEMO NON PUBBLICA ──
// Perché `public_design` è una copia **autonoma**: una riga con
// `projectId = 'demo'` non può più nascere — la rotta di pubblicazione la
// rifiuta — ma può **esistere già**, scritta prima della voce 105, da una
// migrazione, o a mano per provare qualcosa. E quella riga non sta ferma: la
// servono la galleria, la classifica, il feed di chi segui, il profilo
// pubblico, le raccolte e l'immagine di anteprima per i social.
//
// Chiudere `GET /design/:id` e `POST /use/:id` toglieva la porta principale e
// lasciava aperte le sei finestre da cui quel titolo e quella copertina si
// vedono lo stesso.
//
// ── ⚠️ UN PREDICATO SOLO, E RIUSATO ──
// La tentazione era filtrare in JavaScript dopo la lettura, o cercare la
// stringa nel risultato. Sarebbe stato sbagliato due volte: le liste sono
// paginate — scartare una riga dopo il `LIMIT` restituisce una pagina più
// corta senza dirlo — e un filtro di testo non distingue un id da un titolo.
// Qui è una condizione SQL, applicata dove le righe si scelgono.
//
// Chi aggiunge una vetrina nuova deve aggiungerlo: il gate statico in
// `tests/demo-vetrine-pubbliche.test.ts` elenca i punti e diventa rosso se una
// `FROM "public_design"` compare senza.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * La condizione da mettere in `WHERE`/`AND`: esclude le righe della demo.
 *
 * @param alias l'alias della tabella nella query (`pd`), oppure niente se la
 *   query legge `public_design` senza alias.
 */
export const nienteDemo = (alias?: "pd") =>
  alias
    ? sql`${sql.raw(`"${alias}"`)}."projectId" <> ${ID_PROGETTO_DEMO}`
    : sql`"projectId" <> ${ID_PROGETTO_DEMO}`;

/**
 * La stessa esclusione, come SORGENTE.
 *
 * ⚠️ Serve dove la query monta già un `WHERE` costruito altrove (la galleria
 * lo compone a pezzi, e può essere vuoto): infilarci dentro una condizione
 * vorrebbe dire sapere se scrivere `WHERE` o `AND`, cioè indovinare. Qui la
 * tabella arriva già senza le righe della demo, e il resto della query non
 * cambia di una virgola.
 */
export const PUBLIC_DESIGN_SENZA_DEMO = sql`(SELECT * FROM "public_design" WHERE ${nienteDemo()})`;

// ─────────────────────────────────────────────────────────────────────────────
// I RIFERIMENTI OPACHI: UN id DI SNAPSHOT, UN id DI COMMENTO
//
// ── ⚠️ PERCHÉ NON BASTA IL PREDICATO ──
// Il predicato qui sopra serve alle LISTE: si aggiunge a una query che sta già
// leggendo `public_design`. Ma mezza dozzina di rotte non leggono quella
// tabella affatto — commentano, segnalano, cancellano, mettono in raccolta —
// e maneggiano un id che non dice a quale progetto appartiene. Lì serve una
// domanda, non una condizione.
//
// ⚠️ E la risposta va usata per RIFIUTARE, non per «saltare un passaggio».
// `publicDesignOwner` che torna `null` è la stessa cosa che dice «questo
// design non esiste»: chi lo chiama deve rispondere 404, non tirare dritto.
// ─────────────────────────────────────────────────────────────────────────────

/** true se questo snapshot pubblico è legato al progetto demo. */
export const designPubblicoEDemo = async (designId: string): Promise<boolean> => {
  try {
    const r: any = await db.execute(sql`
      SELECT 1 FROM "public_design"
      WHERE "id" = ${designId} AND "projectId" = ${ID_PROGETTO_DEMO} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    // ⚠️ In dubbio si dice DI SÌ: se il database non risponde, la scelta
    // prudente è rifiutare l'azione, non lasciarla passare.
    return true;
  }
};

/** true se questo commento sta su uno snapshot legato al progetto demo. */
export const commentoSuDesignDemo = async (commentId: string): Promise<boolean> => {
  try {
    const r: any = await db.execute(sql`
      SELECT 1 FROM "design_comment" c
      JOIN "public_design" pd ON pd."id" = c."designId"
      WHERE c."id" = ${commentId} AND pd."projectId" = ${ID_PROGETTO_DEMO} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return true;
  }
};
