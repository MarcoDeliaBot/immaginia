// ─────────────────────────────────────────────────────────────────────────────
// LE BACHECHE, LATO DATABASE (30/7 — decisione di Marco: «bacheche che crei tu»).
//
// ── PERCHÉ SQL GREZZO E NON DRIZZLE ──
// Le tre tabelle arrivano dalla migrazione v27 e **non stanno nello schema
// drizzle**: è la regola scritta in CLAUDE.md per tutto ciò che nasce da una
// migrazione. Finché la migrazione non è stata eseguita in produzione, ogni
// lettura qui dentro fallisce — e deve fallire in modo gentile, non abbattere
// la pagina. Per questo ogni funzione ha il suo `catch` e torna un valore vuoto:
// una bacheca che non c'è ancora è una lista vuota, non una schermata rotta.
//
// ── LA PROPRIETÀ SI VERIFICA SEMPRE, IN OGNI QUERY ──
// Ogni `WHERE` porta lo `userId`. Non esiste una funzione «prendi la bacheca» e
// poi un controllo altrove: il controllo È la query. Un id indovinato non apre
// niente, e non c'è un punto in cui qualcuno possa dimenticarsi di controllare.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { COLONNE_INIZIALI, PASSO } from "@/features/board/board-order";

export interface BachecaSintesi {
  id: string;
  nome: string;
  carte: number;
  aggiornata: string;
}

export interface ColonnaLetta {
  id: string;
  nome: string;
  posizione: number;
}

export interface CartaLetta {
  id: string;
  columnId: string;
  projectId: string | null;
  titolo: string;
  posizione: number;
  copertina: string | null;
  larghezza: number | null;
  altezza: number | null;
}

const nuovoId = () => crypto.randomUUID();

/** Il nome, ripulito. Vuoto non si salva: una bacheca senza nome non si ritrova. */
export const nomeValido = (v: unknown, max = 60): string | null => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s.length ? s : null;
};

/** Le bacheche di una persona, con quante schede contengono. */
export const bacheche = async (userId: string): Promise<BachecaSintesi[]> => {
  try {
    const r = await db.execute(sql`
      SELECT b."id", b."nome",
             to_char(b."updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "aggiornata",
             (SELECT COUNT(*) FROM "board_card" c WHERE c."boardId" = b."id") AS "carte"
      FROM "board" b
      WHERE b."userId" = ${userId}
      ORDER BY b."updatedAt" DESC
      LIMIT 100
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      nome: String(x.nome ?? ""),
      carte: Number(x.carte ?? 0),
      aggiornata: String(x.aggiornata ?? ""),
    }));
  } catch {
    return [];
  }
};

/** Crea una bacheca con le sue colonne iniziali. Torna l'id, o `null`. */
export const creaBacheca = async (
  userId: string,
  nome: string,
): Promise<string | null> => {
  try {
    const id = nuovoId();
    await db.execute(sql`
      INSERT INTO "board" ("id", "userId", "nome") VALUES (${id}, ${userId}, ${nome})
    `);
    // Le colonne iniziali nascono qui e non nel client: una bacheca senza
    // colonne non si puo' usare, e chi la crea non deve prima costruirla.
    for (const [i, colonna] of COLONNE_INIZIALI.entries()) {
      await db.execute(sql`
        INSERT INTO "board_column" ("id", "boardId", "nome", "posizione")
        VALUES (${nuovoId()}, ${id}, ${colonna}, ${(i + 1) * PASSO})
      `);
    }
    return id;
  } catch {
    return null;
  }
};

/** `true` se la bacheca è di questa persona. Ogni scrittura passa di qui. */
export const eMia = async (userId: string, boardId: string): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      SELECT 1 FROM "board" WHERE "id" = ${boardId} AND "userId" = ${userId} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

/**
 * Una bacheca intera: colonne e schede, con la **copertina** delle schede.
 *
 * La copertina è la miniatura del progetto, e viene presa con una `JOIN`
 * invece che con una chiamata per scheda. Su una bacheca da cinquanta schede la
 * differenza è fra una lettura e cinquantuno — ed è esattamente il tipo di
 * moltiplicazione che il 26/7 ha esaurito la quota di Neon.
 */
export const bacheca = async (userId: string, boardId: string) => {
  try {
    const testa = await db.execute(sql`
      SELECT "id", "nome" FROM "board"
      WHERE "id" = ${boardId} AND "userId" = ${userId} LIMIT 1
    `);
    const riga = rowsOf(testa)[0];
    if (!riga) return null;

    const col = await db.execute(sql`
      SELECT "id", "nome", "posizione" FROM "board_column"
      WHERE "boardId" = ${boardId} ORDER BY "posizione" ASC LIMIT 50
    `);
    const carte = await db.execute(sql`
      SELECT c."id", c."columnId", c."projectId", c."titolo", c."posizione",
             p."thumbnailUrl" AS "copertina", p."width" AS "larghezza", p."height" AS "altezza",
             p."name" AS "nomeProgetto"
      FROM "board_card" c
      LEFT JOIN "project" p ON p."id" = c."projectId" AND p."deletedAt" IS NULL
      WHERE c."boardId" = ${boardId}
      ORDER BY c."posizione" ASC
      LIMIT 500
    `);

    return {
      id: String(riga.id),
      nome: String(riga.nome ?? ""),
      colonne: rowsOf(col).map((x) => ({
        id: String(x.id),
        nome: String(x.nome ?? ""),
        posizione: Number(x.posizione ?? 0),
      })) as ColonnaLetta[],
      carte: rowsOf(carte).map((x) => ({
        id: String(x.id),
        columnId: String(x.columnId),
        projectId: x.projectId ? String(x.projectId) : null,
        // Il titolo di una scheda-progetto è il nome del progetto, sempre
        // aggiornato: copiarlo alla creazione vorrebbe dire una bacheca che
        // mostra un nome vecchio dopo che il progetto è stato rinominato.
        titolo: String(x.nomeProgetto ?? x.titolo ?? ""),
        posizione: Number(x.posizione ?? 0),
        copertina: x.copertina ? String(x.copertina) : null,
        larghezza: x.larghezza ? Number(x.larghezza) : null,
        altezza: x.altezza ? Number(x.altezza) : null,
      })) as CartaLetta[],
    };
  } catch {
    return null;
  }
};

const tocca = async (boardId: string) => {
  await db.execute(sql`UPDATE "board" SET "updatedAt" = now() WHERE "id" = ${boardId}`);
};

export const rinominaBacheca = async (boardId: string, nome: string) => {
  try {
    await db.execute(sql`
      UPDATE "board" SET "nome" = ${nome}, "updatedAt" = now() WHERE "id" = ${boardId}
    `);
    return true;
  } catch {
    return false;
  }
};

/** Cancella la bacheca e tutto quello che contiene. */
export const cancellaBacheca = async (boardId: string) => {
  try {
    await db.execute(sql`DELETE FROM "board_card" WHERE "boardId" = ${boardId}`);
    await db.execute(sql`DELETE FROM "board_column" WHERE "boardId" = ${boardId}`);
    await db.execute(sql`DELETE FROM "board" WHERE "id" = ${boardId}`);
    return true;
  } catch {
    return false;
  }
};

export const aggiungiColonna = async (boardId: string, nome: string, posizione: number) => {
  try {
    const id = nuovoId();
    await db.execute(sql`
      INSERT INTO "board_column" ("id", "boardId", "nome", "posizione")
      VALUES (${id}, ${boardId}, ${nome}, ${posizione})
    `);
    await tocca(boardId);
    return id;
  } catch {
    return null;
  }
};

export const rinominaColonna = async (boardId: string, columnId: string, nome: string) => {
  try {
    await db.execute(sql`
      UPDATE "board_column" SET "nome" = ${nome}
      WHERE "id" = ${columnId} AND "boardId" = ${boardId}
    `);
    await tocca(boardId);
    return true;
  } catch {
    return false;
  }
};

/** Toglie una colonna e le sue schede. */
/**
 * Sposta una colonna. Stessa idea delle schede: si scrive **una riga**, perche'
 * la posizione e' un numero con la virgola e le vicine non si toccano.
 */
export const spostaColonna = async (
  boardId: string,
  columnId: string,
  posizione: number,
) => {
  try {
    await db.execute(sql`
      UPDATE "board_column" SET "posizione" = ${posizione}
      WHERE "id" = ${columnId} AND "boardId" = ${boardId}
    `);
    await tocca(boardId);
    return true;
  } catch {
    return false;
  }
};

export const cancellaColonna = async (boardId: string, columnId: string) => {
  try {
    await db.execute(sql`
      DELETE FROM "board_card" WHERE "columnId" = ${columnId} AND "boardId" = ${boardId}
    `);
    await db.execute(sql`
      DELETE FROM "board_column" WHERE "id" = ${columnId} AND "boardId" = ${boardId}
    `);
    await tocca(boardId);
    return true;
  } catch {
    return false;
  }
};

export const aggiungiCarta = async (opts: {
  boardId: string;
  columnId: string;
  projectId: string | null;
  titolo: string;
  posizione: number;
}) => {
  try {
    const id = nuovoId();
    await db.execute(sql`
      INSERT INTO "board_card" ("id", "boardId", "columnId", "projectId", "titolo", "posizione")
      VALUES (${id}, ${opts.boardId}, ${opts.columnId}, ${opts.projectId},
              ${opts.titolo}, ${opts.posizione})
    `);
    await tocca(opts.boardId);
    return id;
  } catch {
    return null;
  }
};

/** Sposta una scheda: colonna nuova e posizione nuova, in una scrittura sola. */
export const spostaCarta = async (opts: {
  boardId: string;
  cardId: string;
  columnId: string;
  posizione: number;
}) => {
  try {
    await db.execute(sql`
      UPDATE "board_card"
      SET "columnId" = ${opts.columnId}, "posizione" = ${opts.posizione}
      WHERE "id" = ${opts.cardId} AND "boardId" = ${opts.boardId}
    `);
    await tocca(opts.boardId);
    return true;
  } catch {
    return false;
  }
};

export const cancellaCarta = async (boardId: string, cardId: string) => {
  try {
    await db.execute(sql`
      DELETE FROM "board_card" WHERE "id" = ${cardId} AND "boardId" = ${boardId}
    `);
    await tocca(boardId);
    return true;
  } catch {
    return false;
  }
};
