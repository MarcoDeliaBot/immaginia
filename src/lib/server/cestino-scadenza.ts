// ─────────────────────────────────────────────────────────────────────────────
// LA CONDIZIONE DI SCADENZA, IN UN POSTO SOLO (voce 79, 7/8)
//
// ── PERCHE' ESISTE QUESTO FILE DI DODICI RIGHE ──
// La usano in due: l'ANTEPRIMA che conta e la CANCELLAZIONE che distrugge. Se
// fossero due copie, prima o poi direbbero cose diverse — e il giorno in cui
// succede l'anteprima direbbe «non sparirebbe niente» mentre la cancellazione
// porta via qualcosa. Una prova a vuoto che non descrive il vero e' peggio di
// non averla, perche' la si guarda e ci si fida.
//
// ⚠️ E deve restare d'accordo con `scadenzaCestino()` di `lib/cestino.ts`, che
// e' la stessa regola in TypeScript e alimenta il conto alla rovescia sulla
// scheda. Tre posti, una regola: se divergono, una persona legge «ti restano
// 12 giorni» mentre il server cancella stanotte.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { AVVISO_CESTINO_DAL, GIORNI_CESTINO } from "@/lib/cestino";

/**
 * L'istante in cui un progetto nel cestino diventa cancellabile.
 *
 * `GREATEST(deletedAt, avviso) + 60 giorni`: il conto parte dal PIU' TARDI fra
 * quando l'hai buttato e quando l'avviso e' andato online. Senza il `GREATEST`,
 * il giorno dell'accensione sparirebbe di colpo tutto cio' che sta in cestino
 * da oltre due mesi — la punizione piu' dura proprio per chi ha buttato le
 * cose prima che la regola esistesse.
 */
export const scadenzaSql = sql`(GREATEST("deletedAt", ${AVVISO_CESTINO_DAL.toISOString()}::timestamp) + ${sql.raw(
  `INTERVAL '${GIORNI_CESTINO} days'`,
)})`;

/**
 * Quanto puo' restare «presa» una distruzione prima che un'altra corsa possa
 * riprenderla. ⚠️ Vale solo per chi DISTRUGGE: il ripristino resta chiuso per
 * sempre una volta che la presa e' stata scritta, perche' se i file sono gia'
 * spariti ridare indietro il progetto vuoto e' una bugia peggiore.
 */
export const MINUTI_PRESA_SCADUTA = 15;

/**
 * Una presa che si puo' (ri)prendere: mai presa, oppure presa da troppo tempo
 * — cioe' la corsa che l'aveva presa e' morta senza finire.
 */
export const presaLiberaSql = sql`(
  "in_distruzione_dal" IS NULL
  OR "in_distruzione_dal" < now() - ${sql.raw(`INTERVAL '${MINUTI_PRESA_SCADUTA} minutes'`)}
)`;

/**
 * Gli id dei progetti che si possono cancellare adesso.
 *
 * ⚠️ Esclude quelli che un'altra corsa sta gia' distruggendo: sceglierli
 * porterebbe due corse a togliere gli stessi file e a scalare due volte gli
 * stessi byte.
 */
export const progettiScadutiSql = sql`
  SELECT "id" FROM "project"
  WHERE "deletedAt" IS NOT NULL AND ${scadenzaSql} <= now()
    AND ${presaLiberaSql}
`;
