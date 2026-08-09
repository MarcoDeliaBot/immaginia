// ─────────────────────────────────────────────────────────────────────────────
// GENERARE UNA CANZONE (voce 65 / blocco L10, 9/8) — la parte che tocca il mondo.
//
// La scelta del modello, le licenze, il costo e la regola del bonus stanno in
// `features/musica/motore.ts`, pure e provate. Qui c'è solo ciò che non si può
// provare senza rete e senza database: contare e chiamare.
//
// ── ⚠️ IL CONTATORE È QUELLO DELL'AI, CON UN TIPO SUO ──
// Le canzoni **non** consumano la quota `aiMese`: hanno la loro
// (`canzoniMese`), perché il listino le vende separate. Ma il posto dove si
// contano è la stessa tabella `consumo_ai`, con `operazione: "musica"`.
// Una tabella in più avrebbe voluto dire una migrazione in più — e con tre
// sessioni sullo stesso repo le migrazioni si scontrano sul numero, cosa già
// successa oggi fra la v44 e la v45. Il tipo nella chiave primaria era già lì
// apposta: «da dove viene la spesa» resta una domanda con una risposta.
//
// ── E SE LA CHIAVE DEL FORNITORE NON C'È ──
// Non si finge e non si esplode: si risponde **«non configurato»**, che è una
// cosa diversa da «non ha funzionato». È la stessa forma già usata da
// `remove-bg` e dal paywall a piani spenti — un vicolo cieco che dice di
// esserlo, invece di un errore rosso che manda a riprovare.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { meseDi } from "@/features/ai/quota";
import { MOTORE, durataValida } from "@/features/musica/motore";
import { rowsOf } from "@/lib/server/sql-rows";

/** Il tipo con cui le canzoni compaiono nel contatore dei consumi. */
export const OPERAZIONE_MUSICA = "musica";

/** Quante canzoni ha già fatto questa persona nel mese corrente. */
export const canzoniDelMese = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("n"), 0)::int AS "tot"
      FROM "consumo_ai"
      WHERE "userId" = ${userId} AND "mese" = ${meseDi(adesso)}
        AND "operazione" = ${OPERAZIONE_MUSICA}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Segna una canzone consumata.
 *
 * ⚠️ **Dopo** che è riuscita, mai prima: far pagare una canzone per una cosa
 * non ricevuta è il difetto peggiore che questa voce possa produrre — e qui
 * pesa più che altrove, perché di canzoni ne ha trenta al mese, non
 * quattrocento.
 */
export const segnaCanzone = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "consumo_ai" ("userId", "mese", "operazione", "n")
      VALUES (${userId}, ${meseDi(adesso)}, ${OPERAZIONE_MUSICA}, 1)
      ON CONFLICT ("userId", "mese", "operazione")
      DO UPDATE SET "n" = "consumo_ai"."n" + 1, "aggiornatoIl" = now()
    `);
  } catch {
    /* contare non deve poter rompere una canzone riuscita */
  }
};

export type EsitoCanzone =
  | { stato: "ok"; dataUrl: string; secondi: number }
  | { stato: "non-configurato" }
  | { stato: "errore"; motivo: string };

/**
 * Chiama il modello e torna la canzone come `data:` URL.
 *
 * ⚠️ **Non solleva mai.** Chi chiama ha già speso il controllo dei permessi e
 * della quota: qualunque cosa vada storta qui deve tornare come esito, non
 * come eccezione che porta giù la rotta.
 */
export const generaCanzone = async (
  descrizione: string,
  durata: unknown,
): Promise<EsitoCanzone> => {
  const secondi = durataValida(durata);
  if (!process.env.REPLICATE_API_TOKEN) return { stato: "non-configurato" };
  try {
    const { replicate } = await import("@/lib/replicate");
    const uscita: unknown = await replicate.run(MOTORE.modello as `${string}/${string}`, {
      input: {
        tags: descrizione,
        lyrics: "[inst]",
        duration: secondi,
      },
    });
    // Il fornitore torna un URL, oppure un oggetto con `url()`, oppure una
    // lista: si accettano tutte e tre le forme invece di pretenderne una,
    // perché cambiano con la versione del modello e non con noi.
    const url = estraiUrl(uscita);
    if (!url) return { stato: "errore", motivo: "risposta-senza-audio" };
    const risposta = await fetch(url);
    if (!risposta.ok) return { stato: "errore", motivo: `scarico-${risposta.status}` };
    const buf = Buffer.from(await risposta.arrayBuffer());
    const tipo = risposta.headers.get("content-type") || "audio/mpeg";
    return {
      stato: "ok",
      dataUrl: `data:${tipo};base64,${buf.toString("base64")}`,
      secondi,
    };
  } catch (e) {
    return { stato: "errore", motivo: String(e).slice(0, 120) };
  }
};

/** Le tre forme in cui un fornitore può consegnare un file. */
export const estraiUrl = (uscita: unknown): string | null => {
  if (typeof uscita === "string") return uscita || null;
  if (Array.isArray(uscita)) {
    for (const x of uscita) {
      const u = estraiUrl(x);
      if (u) return u;
    }
    return null;
  }
  if (uscita && typeof uscita === "object") {
    const o = uscita as { url?: unknown; audio?: unknown; output?: unknown };
    if (typeof o.url === "function") {
      try {
        return String((o.url as () => unknown)());
      } catch {
        return null;
      }
    }
    if (typeof o.url === "string") return o.url || null;
    return estraiUrl(o.audio ?? o.output ?? null);
  }
  return null;
};
