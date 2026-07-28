// ─────────────────────────────────────────────────────────────────────────────
// RIPARARE I LINK DELLE IMMAGINI GIÀ SPOSTATE (28/7).
//
// ── COSA È ANDATO STORTO ──
// La bonifica ha caricato le immagini su R2 — riuscendo — e nel progetto ha
// scritto l'indirizzo costruito da `publicUrl()`. Ma `STORAGE_PUBLIC_URL` non
// era impostata, e quella funzione ripiegava sull'**endpoint API**
// (`…r2.cloudflarestorage.com/<bucket>/…`), che a una richiesta non firmata
// risponde 401. Il file è sano nel bucket; è il progetto che punta alla porta
// di servizio invece che a quella d'ingresso.
//
// Impostare la variabile non ripara i progetti già scritti: i loro link
// puntano ancora lì. Serve sostituire il prefisso, ed è quello che fa questo
// modulo.
//
// ── SI PARTE SEMPRE A VUOTO ──
// Come la bonifica: `scrivi: false` conta e non tocca niente. Riscrivere il
// JSON dei progetti di qualcuno si guarda prima di farlo — e oggi abbiamo
// visto cosa succede quando una riscrittura parte senza che nessuno l'abbia
// chiesta.
//
// ── COSA NON PUÒ FARE ──
// Le immagini il cui `src` è già stato **azzerato** da un salvataggio non si
// recuperano da qui: nel progetto non è rimasto niente da riscrivere. Quelle
// si riprendono dal pannello «Immagini di un progetto» e si rimettono a mano.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface RewriteReport {
  /** Progetti che contengono ancora l'indirizzo sbagliato. */
  trovati: number;
  /** Progetti riscritti davvero (0 nella prova a vuoto). */
  riscritti: number;
  /** Quanti link in tutto sono stati corretti. */
  link: number;
  /** Da → a, per far vedere su cosa si sta lavorando. */
  da: string;
  a: string;
}

/**
 * Sostituisce ogni occorrenza del prefisso vecchio con quello nuovo.
 *
 * Lavora sul TESTO del documento e non sull'albero: gli indirizzi compaiono
 * anche dentro le pagine annidate, che sono JSON dentro JSON con i caratteri
 * protetti — aprirle una per una servirebbe solo a sbagliare di più.
 * Sostituire una stringa esatta è indifferente all'annidamento.
 */
export const riscriviJson = (
  json: string,
  da: string,
  a: string,
): { json: string; sostituiti: number } => {
  if (!json || !da || !a || da === a) return { json, sostituiti: 0 };
  let sostituiti = 0;
  let indice = json.indexOf(da);
  while (indice >= 0) {
    sostituiti += 1;
    indice = json.indexOf(da, indice + da.length);
  }
  return sostituiti
    ? { json: json.split(da).join(a), sostituiti }
    : { json, sostituiti: 0 };
};

/** Via la barra finale: `base/` e `base` devono comportarsi uguale. */
export const senzaBarra = (valore: string): string => valore.replace(/\/+$/, "");

/**
 * Ripara i progetti che puntano all'endpoint API invece che all'indirizzo
 * pubblico. Torna sempre un rapporto; non lancia.
 */
export const riparaIndirizzi = async (
  endpoint: string,
  bucket: string,
  pubblico: string,
  scrivi: boolean,
  limite = 500,
): Promise<RewriteReport> => {
  const da = `${senzaBarra(endpoint)}/${bucket}/`;
  const a = `${senzaBarra(pubblico)}/`;
  const report: RewriteReport = { trovati: 0, riscritti: 0, link: 0, da, a };
  if (!endpoint || !bucket || !pubblico || da === a) return report;

  try {
    // Solo i progetti che contengono davvero quell'indirizzo, e solo due
    // colonne: leggere tutti i disegni per cercarne alcuni sarebbe il modo di
    // rifare il danno di egress del 26/7.
    const righe = rowsOf(
      await db.execute(sql`
        SELECT "id", "json" FROM "project"
        WHERE "json" LIKE ${"%" + da + "%"}
        LIMIT ${limite}
      `),
    ) as { id?: string; json?: string }[];

    for (const riga of righe) {
      const id = String(riga.id ?? "");
      const json = typeof riga.json === "string" ? riga.json : "";
      if (!id || !json) continue;
      const esito = riscriviJson(json, da, a);
      if (!esito.sostituiti) continue;
      report.trovati += 1;
      report.link += esito.sostituiti;
      if (scrivi) {
        // `updatedAt` NON si tocca: è una riparazione tecnica, non una
        // modifica dell'utente. Alzarlo farebbe risalire in cima alla
        // Dashboard progetti che nessuno ha aperto.
        await db.execute(
          sql`update project set json = ${esito.json} where id = ${id}`,
        );
        report.riscritti += 1;
      }
    }
  } catch {
    // Database irraggiungibile: si torna un rapporto a zero invece di far
    // esplodere una pagina di amministrazione.
  }
  return report;
};
