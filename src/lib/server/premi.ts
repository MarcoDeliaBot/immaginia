// ─────────────────────────────────────────────────────────────────────────────
// I PREMI, LATO DATABASE (v31, 30/7).
//
// Come le bacheche: SQL grezzo, tabelle fuori dallo schema drizzle, e ogni
// funzione col suo `catch` che torna un valore vuoto. Finche' la migrazione
// non e' passata, la pagina dei premi mostra zero — non una schermata rotta.
//
// ── IL TOTALE SI RICALCOLA, NON SI ACCUMULA ──
// Nessuna colonna «mesi guadagnati» da incrementare. I mesi si contano dalle
// righe a ogni lettura: un contatore che si incrementa e' un contatore che
// prima o poi diverge, e quando diverge non c'e' modo di sapere di quanto.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { codiceDaByte, normalizzaCodice } from "@/features/premi/premi";
import { eTipoEvento, vaScritto, type TipoEvento } from "@/features/premi/registro";

const nuovoId = () => crypto.randomUUID();

/** L'invito di una persona: ce n'è al massimo uno (`userId` è unico). */
const usoDi = async (userId: string): Promise<string | null> => {
  const r = await db.execute(sql`
    SELECT "id" FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
  `);
  const id = rowsOf(r)[0]?.id;
  return id ? String(id) : null;
};

/** L'ultimo fatto scritto su un invito, o `null` se non ce n'è nessuno. */
const ultimoFatto = async (usoId: string): Promise<TipoEvento | null> => {
  const r = await db.execute(sql`
    SELECT "tipo" FROM "premio_evento"
    WHERE "usoId" = ${usoId} ORDER BY "seq" DESC LIMIT 1
  `);
  const t = rowsOf(r)[0]?.tipo;
  return eTipoEvento(t) ? t : null;
};

/**
 * Scrive un fatto in coda al registro, se vale la pena (blocco L6, 8/8).
 *
 * ⚠️ **Non aggiorna e non cancella mai niente**: è l'intera ragione per cui
 * questa tabella esiste. Se un fatto non cambia lo stato — un `pagato`
 * riconsegnato da Stripe, che succede — non si scrive e non si sbaglia: la
 * decisione sta in `vaScritto`, che è pura e ha le sue unitarie.
 */
const scriviFatto = async (usoId: string, tipo: TipoEvento): Promise<void> => {
  const precedente = await ultimoFatto(usoId);
  if (!vaScritto(precedente, tipo)) return;
  await db.execute(sql`
    INSERT INTO "premio_evento" ("usoId", "tipo") VALUES (${usoId}, ${tipo})
  `);
};

/** Il codice di una persona. Se non ce l'ha, si crea qui. */
export const codicePersonale = async (userId: string): Promise<string | null> => {
  try {
    const gia = await db.execute(sql`
      SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
    `);
    const trovato = rowsOf(gia)[0]?.codice;
    if (trovato) return String(trovato);

    // Qualche tentativo: il codice e' corto, e due persone possono pescarne
    // uno uguale. `ON CONFLICT DO NOTHING` fa fallire in silenzio, quindi si
    // rilegge per sapere com'e' andata davvero.
    for (let i = 0; i < 5; i++) {
      const codice = codiceDaByte(crypto.getRandomValues(new Uint8Array(8)));
      await db.execute(sql`
        INSERT INTO "premio_codice" ("userId", "codice") VALUES (${userId}, ${codice})
        ON CONFLICT DO NOTHING
      `);
      const r = await db.execute(sql`
        SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
      `);
      const c = rowsOf(r)[0]?.codice;
      if (c) return String(c);
    }
    return null;
  } catch {
    return null;
  }
};

/** Di chi e' questo codice? `null` se non esiste. */
export const proprietarioDiCodice = async (codice: unknown): Promise<string | null> => {
  const c = normalizzaCodice(codice);
  if (!c) return null;
  try {
    const r = await db.execute(sql`
      SELECT "userId" FROM "premio_codice" WHERE "codice" = ${c} LIMIT 1
    `);
    const u = rowsOf(r)[0]?.userId;
    return u ? String(u) : null;
  } catch {
    return null;
  }
};

/**
 * Quanti inviti di questo codice hanno **pagato adesso**.
 *
 * ⚠️ IL RIPIEGO SULLA VECCHIA COLONNA E' UNA RAMPA, NON UNA SECONDA VERITA'.
 * Fra il momento in cui questo codice va online e quello in cui Marco preme
 * «Esegui la migrazione» la tabella `premio_evento` **non esiste**, e in quella
 * finestra la query alza. Rispondere zero vorrebbe dire azzerare i mesi
 * maturati di tutti — cioè togliere a delle persone un premio che hanno.
 * Quindi in quel caso, e solo in quel caso, si legge la colonna di prima.
 * Quando la migrazione e' passata, il registro contiene gia' la stessa storia
 * (la v43 la ricopia) e questo ramo non si percorre mai piu'.
 */
const contaPaganti = async (codice: string): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM (
        SELECT DISTINCT ON (e."usoId") e."tipo"
        FROM "premio_evento" e
        JOIN "premio_uso" u ON u."id" = e."usoId"
        WHERE u."codice" = ${codice}
        ORDER BY e."usoId", e."seq" DESC
      ) AS ultimo
      WHERE ultimo."tipo" = 'pagato'
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  } catch {
    const r = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "premio_uso"
      WHERE "codice" = ${codice} AND "pagato"
    `);
    return Number(rowsOf(r)[0]?.n ?? 0);
  }
};

export interface StatoPremi {
  codice: string | null;
  invitati: number;
  invitatiPaganti: number;
  segnalazioniAccettate: number;
  haUsatoUnCodice: boolean;
}

export const statoPremi = async (userId: string): Promise<StatoPremi> => {
  const vuoto: StatoPremi = {
    codice: null,
    invitati: 0,
    invitatiPaganti: 0,
    segnalazioniAccettate: 0,
    haUsatoUnCodice: false,
  };
  try {
    const codice = await codicePersonale(userId);
    if (!codice) return vuoto;
    const usi = await db.execute(sql`
      SELECT COUNT(*)::int AS "tot" FROM "premio_uso" WHERE "codice" = ${codice}
    `);
    const riga = rowsOf(usi)[0];
    // ── QUANTI HANNO PAGATO: LO DICE IL REGISTRO (blocco L6, 8/8) ───────────
    // `DISTINCT ON` prende **l'ultimo fatto di ogni invito**, e l'ordine è per
    // sequenza — non per data. Due fatti nello stesso millisecondo sono
    // possibili (il webhook di Stripe consegna in parallelo) e ordinandoli per
    // data uscirebbero a caso: lo stesso invito conterebbe come pagante un
    // giorno sì e uno no. La stessa regola, in una funzione pura che si può
    // provare, sta in `features/premi/registro.ts`.
    const paganti = await contaPaganti(codice);
    let accettate = 0;
    try {
      const f = await db.execute(sql`
        SELECT COUNT(*)::int AS "tot" FROM "feedback"
        WHERE "userId" = ${userId} AND "accettato"
      `);
      accettate = Number(rowsOf(f)[0]?.tot ?? 0);
    } catch {}
    const mio = await db.execute(sql`
      SELECT 1 FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
    `);
    return {
      codice,
      invitati: Number(riga?.tot ?? 0),
      invitatiPaganti: paganti,
      segnalazioniAccettate: accettate,
      haUsatoUnCodice: rowsOf(mio).length > 0,
    };
  } catch {
    return vuoto;
  }
};

/** Registra l'uso di un codice. `false` se qualcosa non torna. */
export const registraUso = async (codice: string, userId: string): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "premio_uso" ("id", "codice", "userId")
      VALUES (${nuovoId()}, ${normalizzaCodice(codice)}, ${userId})
      ON CONFLICT DO NOTHING
    `);
    // ⚠️ L'id si RILEGGE, non si riusa quello appena generato: con
    // `ON CONFLICT DO NOTHING` la riga può essere quella di prima, e scrivere
    // il fatto su un id mai inserito lo lascerebbe orfano — un evento che non
    // appartiene a nessun invito, cioè un premio che non si vedrà mai.
    try {
      const usoId = await usoDi(userId);
      if (usoId) await scriviFatto(usoId, "usato");
    } catch {
      // Il registro non c'è ancora (v43 non eseguita): l'invito è comunque
      // registrato, ed è quello che conta per non perdere il passaparola.
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Segna che chi ha usato un codice ha PAGATO.
 *
 * La chiama il webhook di Stripe al primo pagamento riuscito: e' il momento in
 * cui il premio matura davvero, e l'unico che non si puo' simulare creando
 * account.
 *
 * ⚠️ Dall'8/8 (blocco L6) **scrive un fatto in coda** invece di riscrivere una
 * colonna. Il perché sta in `features/premi/registro.ts`: un pagamento si può
 * rimborsare, e con un booleano l'unico modo di toglierlo è cancellare la
 * traccia che c'era stato.
 */
export const segnaPagato = async (userId: string): Promise<void> => {
  try {
    const usoId = await usoDi(userId);
    if (usoId) await scriviFatto(usoId, "pagato");
  } catch {}
};

/**
 * Toglie il premio quando il pagamento **torna indietro** — rimborso o
 * contestazione della carta.
 *
 * ⚠️ Questa è la metà che con una colonna booleana non si poteva scrivere. Non
 * cancella il `pagato`: gli mette accanto un `annullato`, quindi resta scritto
 * che quel mese era stato riconosciuto e **quando** è stato tolto. Se un domani
 * qualcuno contesta il proprio conteggio, c'è qualcosa da leggere invece che un
 * numero da difendere.
 */
export const annullaPremio = async (userId: string): Promise<void> => {
  try {
    const usoId = await usoDi(userId);
    if (usoId) await scriviFatto(usoId, "annullato");
  } catch {}
};
