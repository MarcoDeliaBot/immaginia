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
  /** «proprietario» distingue le tue da quelle in cui ti hanno invitato. */
  ruolo: string;
}

export interface ColonnaLetta {
  id: string;
  nome: string;
  posizione: number;
}

interface RigaCorpo {
  descrizione: string;
  completata: boolean;
  scadenza: string | null;
  etichette: string;
  colore: string | null;
  /** Id delle persone assegnate, separati da virgola (v30). */
  assegnati: string;
  avvisatoIl: string | null;
  /** L'immagine scelta come copertina fra gli allegati (v32). */
  copertinaFile: string | null;
  /** Quanti file ci sono attaccati: si mostra SULLA scheda. */
  allegati: number;
}

/** Cosa vale una scheda finche' la migrazione v29 non e' passata. */
const CORPO_VUOTO: RigaCorpo = {
  descrizione: "",
  completata: false,
  scadenza: null,
  etichette: "",
  colore: null,
  assegnati: "",
  avvisatoIl: null,
  copertinaFile: null,
  allegati: 0,
};

export interface CartaLetta extends RigaCorpo {
  id: string;
  columnId: string;
  projectId: string | null;
  titolo: string;
  posizione: number;
  copertina: string | null;
  larghezza: number | null;
  altezza: number | null;
  /** Quante voci da spuntare, quante fatte, quanti commenti. */
  check: number;
  fatte: number;
  commenti: number;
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
             (SELECT COUNT(*) FROM "board_card" c WHERE c."boardId" = b."id") AS "carte",
             CASE WHEN b."userId" = ${userId} THEN 'proprietario'
                  ELSE COALESCE(m."ruolo", 'editor') END AS "ruolo"
      FROM "board" b
      LEFT JOIN "board_member" m ON m."boardId" = b."id" AND m."userId" = ${userId}
      WHERE b."userId" = ${userId} OR m."userId" IS NOT NULL
      ORDER BY b."updatedAt" DESC
      LIMIT 100
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      nome: String(x.nome ?? ""),
      carte: Number(x.carte ?? 0),
      aggiornata: String(x.aggiornata ?? ""),
      ruolo: String(x.ruolo ?? "editor"),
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

// ─────────────────────────────────────────────────────────────────────────────
// CHI PUÒ FARE COSA (30/7 — le bacheche condivise)
//
// Tre livelli, e la scala è quella: **proprietario** > **editor** > **lettore**.
// Il proprietario è registrato sulla bacheca stessa (`board.userId`); gli altri
// due stanno in `board_member`.
//
// ── UNA FUNZIONE SOLA, E OGNI ROTTA DICE COSA LE SERVE ──
// Non c'è un `eMia` che risponde sì/no e poi controlli sparsi: c'è `permesso`,
// che dice **quale** ruolo hai, e ogni rotta dichiara il minimo che pretende.
// Così la domanda «chi può cancellare una bacheca?» ha una risposta che si legge
// nella rotta, invece di essere sparsa fra tre file.
// ─────────────────────────────────────────────────────────────────────────────
export type RuoloBacheca = "proprietario" | "editor" | "lettore";

const FORZA: Record<RuoloBacheca, number> = {
  lettore: 1,
  editor: 2,
  proprietario: 3,
};

/** Il ruolo di una persona su una bacheca, o `null` se non ne ha nessuno. */
export const ruoloSuBacheca = async (
  userId: string,
  boardId: string,
): Promise<RuoloBacheca | null> => {
  try {
    const mio = await db.execute(sql`
      SELECT 1 FROM "board" WHERE "id" = ${boardId} AND "userId" = ${userId} LIMIT 1
    `);
    if (rowsOf(mio).length > 0) return "proprietario";
    const membro = await db.execute(sql`
      SELECT "ruolo" FROM "board_member"
      WHERE "boardId" = ${boardId} AND "userId" = ${userId} LIMIT 1
    `);
    const riga = rowsOf(membro)[0];
    if (!riga) return null;
    return riga.ruolo === "lettore" ? "lettore" : "editor";
  } catch {
    // Prima della migrazione v28 la tabella dei membri non c'è: la bacheca
    // resta personale, e il proprietario continua a lavorarci. Una condivisione
    // che non esiste ancora non deve rompere quello che funzionava.
    return null;
  }
};

/** `true` se il ruolo di questa persona arriva almeno a `minimo`. */
export const permesso = async (
  userId: string,
  boardId: string,
  minimo: RuoloBacheca,
): Promise<boolean> => {
  const ruolo = await ruoloSuBacheca(userId, boardId);
  return ruolo !== null && FORZA[ruolo] >= FORZA[minimo];
};

/** Compatibilità: «è la mia bacheca» ora vuol dire «ne sono il proprietario». */
export const eMia = async (userId: string, boardId: string): Promise<boolean> =>
  (await ruoloSuBacheca(userId, boardId)) === "proprietario";

/**
 * Il progetto esiste, è di questa persona e non è nel cestino. È la guardia
 * dei `projectId` che arrivano dal browser quando si crea o si cambia una
 * scheda (voce 154-adj): prima di oggi basta l'id di un progetto altrui per
 * farne comparire nome e miniatura in una bacheca che non è la sua. Come per
 * le bacheche, il controllo È la query: nessun secondo posto dove ricordarselo.
 */
export const progettoDi = async (
  userId: string,
  projectId: string,
): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      SELECT 1 FROM "project"
      WHERE "id" = ${projectId} AND "userId" = ${userId} AND "deletedAt" IS NULL
      LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

export interface MembroBacheca {
  userId: string;
  nome: string | null;
  email: string | null;
  handle: string | null;
  ruolo: RuoloBacheca;
}

/** Chi ha accesso a una bacheca, proprietario compreso e in cima. */
export const membriBacheca = async (boardId: string): Promise<MembroBacheca[]> => {
  try {
    const r = await db.execute(sql`
      SELECT u."id", u."name", u."email", u."handle", 'proprietario' AS "ruolo"
      FROM "board" b JOIN "user" u ON u."id" = b."userId"
      WHERE b."id" = ${boardId}
      UNION ALL
      SELECT u."id", u."name", u."email", u."handle", m."ruolo"
      FROM "board_member" m JOIN "user" u ON u."id" = m."userId"
      WHERE m."boardId" = ${boardId}
      LIMIT 50
    `);
    return rowsOf(r).map((x) => ({
      userId: String(x.id),
      nome: x.name ? String(x.name) : null,
      email: x.email ? String(x.email) : null,
      handle: x.handle ? String(x.handle) : null,
      ruolo: (x.ruolo === "proprietario"
        ? "proprietario"
        : x.ruolo === "lettore"
          ? "lettore"
          : "editor") as RuoloBacheca,
    }));
  } catch {
    return [];
  }
};

/**
 * Aggiunge qualcuno a una bacheca, cercandolo per email.
 *
 * Torna `"non-registrato"` se quell'indirizzo non ha un account: si dice, invece
 * di far finta di aver invitato qualcuno che non ricevera' niente. È la
 * differenza fra «fatto» e «fatto per finta», ed è il tipo di bugia che si
 * scopre solo quando la persona non arriva.
 */
export const aggiungiMembro = async (
  boardId: string,
  email: string,
  ruolo: "editor" | "lettore",
): Promise<"aggiunto" | "non-registrato" | "errore"> => {
  try {
    const u = await db.execute(sql`
      SELECT "id" FROM "user" WHERE lower("email") = ${email.toLowerCase().trim()} LIMIT 1
    `);
    const riga = rowsOf(u)[0];
    if (!riga) return "non-registrato";
    await db.execute(sql`
      INSERT INTO "board_member" ("boardId", "userId", "ruolo")
      VALUES (${boardId}, ${String(riga.id)}, ${ruolo})
      ON CONFLICT ("boardId", "userId") DO UPDATE SET "ruolo" = ${ruolo}
    `);
    await tocca(boardId);
    return "aggiunto";
  } catch {
    return "errore";
  }
};

export const togliMembro = async (boardId: string, userId: string) => {
  try {
    await db.execute(sql`
      DELETE FROM "board_member" WHERE "boardId" = ${boardId} AND "userId" = ${userId}
    `);
    await tocca(boardId);
    return true;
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
    // Chi legge puo' essere il proprietario O un invitato: il controllo passa da
    // `ruoloSuBacheca`, cosi' esiste UN SOLO posto che decide chi entra.
    const ruolo = await ruoloSuBacheca(userId, boardId);
    if (!ruolo) return null;
    const testa = await db.execute(sql`
      SELECT "id", "nome" FROM "board" WHERE "id" = ${boardId} LIMIT 1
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

    // ── IL CORPO DELLE SCHEDE, IN UNA QUERY A PARTE (v29, 30/7) ──
    // Non nella `SELECT` qui sopra: se la migrazione v29 non e' ancora stata
    // eseguita, quelle colonne non esistono e la query FALLIREBBE INTERA —
    // cioe' la bacheca si aprirebbe vuota, come se le schede fossero sparite.
    // Separata, il peggio che succede e' una bacheca senza etichette finche'
    // qualcuno non preme il pulsante in produzione.
    const corpi = new Map<string, RigaCorpo>();
    try {
      const extra = await db.execute(sql`
        SELECT "id", "descrizione", "completata", "scadenza", "etichette", "colore"
        FROM "board_card" WHERE "boardId" = ${boardId} LIMIT 500
      `);
      for (const x of rowsOf(extra)) {
        corpi.set(String(x.id), {
          descrizione: String(x.descrizione ?? ""),
          completata: Boolean(x.completata),
          scadenza: x.scadenza ? new Date(String(x.scadenza)).toISOString() : null,
          etichette: String(x.etichette ?? ""),
          colore: x.colore ? String(x.colore) : null,
          assegnati: "",
          avvisatoIl: null,
          copertinaFile: null,
          allegati: 0,
        });
      }
    } catch {}

    // ── LA v30 IN UNA QUERY ANCORA A PARTE ──
    // Stessa cautela della v29, e per lo stesso motivo: chi ha gia' premuto il
    // pulsante per la v29 ma non ancora per la v30 deve vedere le schede col
    // loro corpo, solo senza gli assegnati. Metterle insieme vorrebbe dire
    // perdere ANCHE il corpo per un campo aggiunto dopo.
    try {
      const chi = await db.execute(sql`
        SELECT "id", "assegnati", "avvisatoIl"
        FROM "board_card" WHERE "boardId" = ${boardId} LIMIT 500
      `);
      for (const x of rowsOf(chi)) {
        const corpo = corpi.get(String(x.id));
        if (!corpo) continue;
        corpo.assegnati = String(x.assegnati ?? "");
        corpo.avvisatoIl = x.avvisatoIl ? new Date(String(x.avvisatoIl)).toISOString() : null;
      }
    } catch {}

    // La v32 in una query a parte: chi ha premuto per la v29 ma non ancora per
    // la v32 deve vedere le schede col loro corpo, solo senza copertina e
    // allegati. Insieme, si perderebbe ANCHE il corpo.
    try {
      const cop = await db.execute(sql`
        SELECT c."id", c."copertinaFile", COUNT(a."id")::int AS "allegati"
        FROM "board_card" c
        LEFT JOIN "board_allegato" a ON a."cardId" = c."id"
        WHERE c."boardId" = ${boardId}
        GROUP BY c."id", c."copertinaFile"
        LIMIT 500
      `);
      for (const x of rowsOf(cop)) {
        const corpo = corpi.get(String(x.id));
        if (!corpo) continue;
        corpo.copertinaFile = x.copertinaFile ? String(x.copertinaFile) : null;
        corpo.allegati = Number(x.allegati ?? 0);
      }
    } catch {}

    // Anche lo sfondo: stessa ragione, stessa cautela.
    let sfondo: string | null = null;
    try {
      const r = await db.execute(sql`SELECT "sfondo" FROM "board" WHERE "id" = ${boardId} LIMIT 1`);
      const v = rowsOf(r)[0]?.sfondo;
      sfondo = v ? String(v) : null;
    } catch {}

    // Quante voci da spuntare e quanti commenti ha ogni scheda: si mostrano
    // SULLA scheda, come su Trello, perche' e' l'informazione che dice «qui
    // dentro c'e' del lavoro» senza doverla aprire.
    const conteggi = new Map<string, { check: number; fatte: number; commenti: number }>();
    const conta = (id: string) => {
      const c = conteggi.get(id) ?? { check: 0, fatte: 0, commenti: 0 };
      conteggi.set(id, c);
      return c;
    };
    try {
      const r = await db.execute(sql`
        SELECT k."cardId", COUNT(*)::int AS "tot",
               COUNT(*) FILTER (WHERE k."fatta")::int AS "fatte"
        FROM "board_check" k
        JOIN "board_card" c ON c."id" = k."cardId"
        WHERE c."boardId" = ${boardId}
        GROUP BY k."cardId"
      `);
      for (const x of rowsOf(r)) {
        const c = conta(String(x.cardId));
        c.check = Number(x.tot ?? 0);
        c.fatte = Number(x.fatte ?? 0);
      }
    } catch {}
    try {
      const r = await db.execute(sql`
        SELECT m."cardId", COUNT(*)::int AS "tot"
        FROM "board_comment" m
        JOIN "board_card" c ON c."id" = m."cardId"
        WHERE c."boardId" = ${boardId}
        GROUP BY m."cardId"
      `);
      for (const x of rowsOf(r)) conta(String(x.cardId)).commenti = Number(x.tot ?? 0);
    } catch {}

    return {
      id: String(riga.id),
      nome: String(riga.nome ?? ""),
      sfondo,
      // Il ruolo torna insieme ai dati: il client non lo ricalcola, lo applica.
      ruolo,
      membri: await membriBacheca(boardId),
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
        ...(corpi.get(String(x.id)) ?? CORPO_VUOTO),
        ...(conteggi.get(String(x.id)) ?? { check: 0, fatte: 0, commenti: 0 }),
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

// ─────────────────────────────────────────────────────────────────────────────
// IL CORPO DELLA SCHEDA (v29, 30/7).
//
// Tutto quello che sta sotto ha la stessa forma: `permesso` decide, la query
// porta sempre il `boardId`, e il `catch` torna `false` invece di far cadere la
// pagina. La ragione del `boardId` in ogni `WHERE` non e' la prudenza generica:
// senza, chi ha una bacheca sua potrebbe indovinare l'id di una scheda altrui e
// scriverci sopra — l'id non e' un segreto, il permesso si'.
// ─────────────────────────────────────────────────────────────────────────────

/** La scheda esiste ed e' su QUESTA bacheca? */
const cartaDiBacheca = async (boardId: string, cardId: string): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      SELECT 1 FROM "board_card" WHERE "id" = ${cardId} AND "boardId" = ${boardId} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

export interface PatchCarta {
  /** Collegare (o scollegare) un progetto a una scheda gia' esistente. */
  projectId?: string | null;
  copertinaFile?: string | null;
  assegnati?: string;
  titolo?: string;
  descrizione?: string;
  completata?: boolean;
  scadenza?: string | null;
  etichette?: string;
  colore?: string | null;
}

/**
 * Cambia una scheda. Ogni campo e' facoltativo e si scrive solo se e' arrivato:
 * mandare l'oggetto intero vorrebbe dire che due persone che modificano campi
 * diversi si cancellano a vicenda.
 */
export const aggiornaCarta = async (
  boardId: string,
  cardId: string,
  patch: PatchCarta,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    if (patch.titolo !== undefined) {
      await db.execute(sql`
        UPDATE "board_card" SET "titolo" = ${patch.titolo}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.descrizione !== undefined) {
      await db.execute(sql`
        UPDATE "board_card" SET "descrizione" = ${patch.descrizione}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.completata !== undefined) {
      await db.execute(sql`
        UPDATE "board_card" SET "completata" = ${patch.completata}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.scadenza !== undefined) {
      // `null` cancella la scadenza. Una stringa vuota sarebbe una data non
      // valida: si normalizza qui, non nel client.
      const quando = patch.scadenza ? new Date(patch.scadenza) : null;
      const valida = quando && Number.isFinite(quando.getTime()) ? quando : null;
      await db.execute(sql`
        UPDATE "board_card" SET "scadenza" = ${valida}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.etichette !== undefined) {
      await db.execute(sql`
        UPDATE "board_card" SET "etichette" = ${patch.etichette}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.colore !== undefined) {
      await db.execute(sql`
        UPDATE "board_card" SET "colore" = ${patch.colore}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.projectId !== undefined) {
      // Una scheda-appunto diventa una scheda-progetto senza rifarla: chi ha
      // gia' scritto descrizione, spunte e commenti non deve ricominciare.
      await db.execute(sql`
        UPDATE "board_card" SET "projectId" = ${patch.projectId}
        WHERE "id" = ${cardId} AND "boardId" = ${boardId}
      `);
    }
    if (patch.copertinaFile !== undefined) {
      try {
        await db.execute(sql`
          UPDATE "board_card" SET "copertinaFile" = ${patch.copertinaFile}
          WHERE "id" = ${cardId} AND "boardId" = ${boardId}
        `);
      } catch {}
    }
    if (patch.assegnati !== undefined) {
      // In un `try` suo: se la v30 non e' ancora passata, questa colonna non
      // esiste e la sua assenza non deve far fallire il resto della modifica.
      try {
        await db.execute(sql`
          UPDATE "board_card" SET "assegnati" = ${patch.assegnati}
          WHERE "id" = ${cardId} AND "boardId" = ${boardId}
        `);
      } catch {}
    }
    await db.execute(sql`UPDATE "board" SET "updatedAt" = now() WHERE "id" = ${boardId}`);
    return true;
  } catch {
    return false;
  }
};

/** Lo sfondo della bacheca. */
export const cambiaSfondo = async (boardId: string, sfondo: string): Promise<boolean> => {
  try {
    await db.execute(sql`UPDATE "board" SET "sfondo" = ${sfondo} WHERE "id" = ${boardId}`);
    return true;
  } catch {
    return false;
  }
};

// ── LE COSE DA SPUNTARE ────────────────────────────────────────────────────

export interface VoceLetta {
  id: string;
  testo: string;
  fatta: boolean;
  posizione: number;
}

export const vociCarta = async (boardId: string, cardId: string): Promise<VoceLetta[]> => {
  try {
    const r = await db.execute(sql`
      SELECT k."id", k."testo", k."fatta", k."posizione"
      FROM "board_check" k
      JOIN "board_card" c ON c."id" = k."cardId"
      WHERE k."cardId" = ${cardId} AND c."boardId" = ${boardId}
      ORDER BY k."posizione" ASC LIMIT 200
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      testo: String(x.testo ?? ""),
      fatta: Boolean(x.fatta),
      posizione: Number(x.posizione ?? 0),
    }));
  } catch {
    return [];
  }
};

export const aggiungiVoce = async (
  boardId: string,
  cardId: string,
  testo: string,
): Promise<string | null> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return null;
  try {
    const esistenti = await vociCarta(boardId, cardId);
    const id = nuovoId();
    const posizione = (esistenti.at(-1)?.posizione ?? 0) + PASSO;
    await db.execute(sql`
      INSERT INTO "board_check" ("id", "cardId", "testo", "posizione")
      VALUES (${id}, ${cardId}, ${testo}, ${posizione})
    `);
    return id;
  } catch {
    return null;
  }
};

export const spuntaVoce = async (
  boardId: string,
  cardId: string,
  voceId: string,
  fatta: boolean,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    await db.execute(sql`
      UPDATE "board_check" SET "fatta" = ${fatta}
      WHERE "id" = ${voceId} AND "cardId" = ${cardId}
    `);
    return true;
  } catch {
    return false;
  }
};

// ── CORREGGERE IL TESTO DI UNA RIGA (31/7, richiesta di Marco) ──────────────
// Prima una riga si poteva solo spuntare o cancellare: chi scriveva «pasat»
// doveva rifarla da capo, PERDENDO la spunta. Il testo non passava nemmeno dal
// server — la rotta accettava solo `{ fatta }`.
//
// Il testo arriva gia' ripulito e accorciato dalla rotta (`testoValido`), che
// rifiuta il vuoto: una spunta senza testo non si sa piu' cosa fosse, e
// salvarla sarebbe peggio di non salvare niente.
export const rinominaVoce = async (
  boardId: string,
  cardId: string,
  voceId: string,
  testo: string,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    await db.execute(sql`
      UPDATE "board_check" SET "testo" = ${testo}
      WHERE "id" = ${voceId} AND "cardId" = ${cardId}
    `);
    return true;
  } catch {
    return false;
  }
};

export const cancellaVoce = async (
  boardId: string,
  cardId: string,
  voceId: string,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    await db.execute(sql`
      DELETE FROM "board_check" WHERE "id" = ${voceId} AND "cardId" = ${cardId}
    `);
    return true;
  } catch {
    return false;
  }
};

// ── I COMMENTI ─────────────────────────────────────────────────────────────

export interface CommentoLetto {
  id: string;
  autore: string;
  autoreId: string;
  testo: string;
  quando: string;
}

export const commentiCarta = async (
  boardId: string,
  cardId: string,
): Promise<CommentoLetto[]> => {
  try {
    const r = await db.execute(sql`
      SELECT m."id", m."userId", m."autoreNome", m."testo", m."createdAt"
      FROM "board_comment" m
      JOIN "board_card" c ON c."id" = m."cardId"
      WHERE m."cardId" = ${cardId} AND c."boardId" = ${boardId}
      ORDER BY m."createdAt" DESC LIMIT 200
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      autoreId: String(x.userId ?? ""),
      autore: String(x.autoreNome ?? ""),
      testo: String(x.testo ?? ""),
      quando: new Date(String(x.createdAt)).toISOString(),
    }));
  } catch {
    return [];
  }
};

export const aggiungiCommento = async (
  boardId: string,
  cardId: string,
  userId: string,
  autore: string,
  testo: string,
): Promise<string | null> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return null;
  try {
    const id = nuovoId();
    await db.execute(sql`
      INSERT INTO "board_comment" ("id", "cardId", "userId", "autoreNome", "testo")
      VALUES (${id}, ${cardId}, ${userId}, ${autore}, ${testo})
    `);
    return id;
  } catch {
    return null;
  }
};

/** Un commento lo cancella chi l'ha scritto, o il proprietario della bacheca. */
export const cancellaCommento = async (
  boardId: string,
  cardId: string,
  commentoId: string,
  userId: string,
  proprietario: boolean,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    if (proprietario) {
      await db.execute(sql`
        DELETE FROM "board_comment" WHERE "id" = ${commentoId} AND "cardId" = ${cardId}
      `);
    } else {
      await db.execute(sql`
        DELETE FROM "board_comment"
        WHERE "id" = ${commentoId} AND "cardId" = ${cardId} AND "userId" = ${userId}
      `);
    }
    return true;
  } catch {
    return false;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO A CHI DEVE MUOVERSI (v30, 30/7 — richiesta di Marco).
//
// La scheda sa a chi mandarlo (gli assegnati) e quando l'ha gia' mandato. Il
// secondo dato non e' un dettaglio: senza, dieci clic sul pulsante sono dieci
// mail identiche, ed e' cosi' che un avviso utile diventa una ragione per
// mettere il mittente fra lo spam.
// ─────────────────────────────────────────────────────────────────────────────

export interface CartaDaAvvisare {
  titolo: string;
  assegnati: string;
  scadenza: Date | null;
  avvisatoIl: Date | null;
  nomeBacheca: string;
}

export const cartaDaAvvisare = async (
  boardId: string,
  cardId: string,
): Promise<CartaDaAvvisare | null> => {
  try {
    const r = await db.execute(sql`
      SELECT c."titolo", c."assegnati", c."scadenza", c."avvisatoIl",
             b."nome" AS "nomeBacheca", p."name" AS "nomeProgetto"
      FROM "board_card" c
      JOIN "board" b ON b."id" = c."boardId"
      LEFT JOIN "project" p ON p."id" = c."projectId" AND p."deletedAt" IS NULL
      WHERE c."id" = ${cardId} AND c."boardId" = ${boardId} LIMIT 1
    `);
    const x = rowsOf(r)[0];
    if (!x) return null;
    return {
      // Il titolo mostrato e' quello del progetto quando c'e': e' il nome che
      // chi riceve la mail riconosce.
      titolo: String(x.nomeProgetto ?? x.titolo ?? ""),
      assegnati: String(x.assegnati ?? ""),
      scadenza: x.scadenza ? new Date(String(x.scadenza)) : null,
      avvisatoIl: x.avvisatoIl ? new Date(String(x.avvisatoIl)) : null,
      nomeBacheca: String(x.nomeBacheca ?? ""),
    };
  } catch {
    return null;
  }
};

/** Le email di chi e' assegnato. Solo membri veri della bacheca. */
export const emailAssegnati = async (
  boardId: string,
  ids: string[],
): Promise<{ id: string; email: string; nome: string }[]> => {
  if (!ids.length) return [];
  try {
    // `membriBacheca` contiene GIA' il proprietario (e' una `UNION` con la
    // riga di `board.userId`): rileggerlo a parte sarebbe una query in piu' e
    // un secondo posto dove sbagliarsi su chi fa parte della bacheca.
    const membri = await membriBacheca(boardId);
    return membri
      .filter((m) => ids.includes(m.userId) && m.email)
      .map((m) => ({ id: m.userId, email: String(m.email), nome: m.nome ?? "" }));
  } catch {
    return [];
  }
};

export const segnaAvvisata = async (boardId: string, cardId: string): Promise<void> => {
  try {
    await db.execute(sql`
      UPDATE "board_card" SET "avvisatoIl" = now()
      WHERE "id" = ${cardId} AND "boardId" = ${boardId}
    `);
  } catch {}
};

// ─────────────────────────────────────────────────────────────────────────────
// GLI ALLEGATI (v32, 31/7).
//
// Il file NON passa da noi: lo carica UploadThing dal browser e qui arriva solo
// il suo indirizzo. Farlo transitare dal server vorrebbe dire pagarne la banda
// due volte — in entrata e in uscita — per non aggiungere niente.
// ─────────────────────────────────────────────────────────────────────────────

export interface AllegatoLetto {
  id: string;
  nome: string;
  url: string;
  peso: number;
  quando: string;
}

export const allegatiCarta = async (
  boardId: string,
  cardId: string,
): Promise<AllegatoLetto[]> => {
  try {
    const r = await db.execute(sql`
      SELECT a."id", a."nome", a."url", a."peso", a."createdAt"
      FROM "board_allegato" a
      JOIN "board_card" c ON c."id" = a."cardId"
      WHERE a."cardId" = ${cardId} AND c."boardId" = ${boardId}
      ORDER BY a."createdAt" ASC LIMIT 50
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      nome: String(x.nome ?? ""),
      url: String(x.url ?? ""),
      peso: Number(x.peso ?? 0),
      quando: new Date(String(x.createdAt)).toISOString(),
    }));
  } catch {
    return [];
  }
};

export const aggiungiAllegato = async (
  boardId: string,
  cardId: string,
  file: { nome: string; url: string; peso: number },
): Promise<string | null> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return null;
  try {
    const id = nuovoId();
    await db.execute(sql`
      INSERT INTO "board_allegato" ("id", "cardId", "nome", "url", "peso")
      VALUES (${id}, ${cardId}, ${file.nome}, ${file.url}, ${file.peso})
    `);
    return id;
  } catch {
    return null;
  }
};

export const togliAllegato = async (
  boardId: string,
  cardId: string,
  allegatoId: string,
): Promise<boolean> => {
  if (!(await cartaDiBacheca(boardId, cardId))) return false;
  try {
    // Se era la copertina, la scheda torna senza copertina: lasciare puntato un
    // file cancellato darebbe un rettangolo rotto in cima alla scheda.
    await db.execute(sql`
      UPDATE "board_card" SET "copertinaFile" = NULL
      WHERE "id" = ${cardId} AND "copertinaFile" = (
        SELECT "url" FROM "board_allegato" WHERE "id" = ${allegatoId}
      )
    `);
    await db.execute(sql`
      DELETE FROM "board_allegato" WHERE "id" = ${allegatoId} AND "cardId" = ${cardId}
    `);
    return true;
  } catch {
    return false;
  }
};
