// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151 — IL TRASPORTO DEL LIBRO COLLABORATIVO, ORA PERSISTENTE (tappa B).
//
// La tappa A (285) teneva lo stato in una mappa del processo, «provvisorio
// per dichiarazione»: un riavvio cancellava i libri. La tappa B (391) li
// mette in riga: UNA riga per libro in `libro_collaborativo` (migrazione
// 0018), lo stato fuso {operazioni, pagine} in jsonb. LA FUSIONE RESTA NEL
// NUCLEO PURO (`libro-collaborativo.ts` in utils): la riga la scrive la
// rotta dopo aver fuso, in un solo posto, perché il `localeCompare` dello
// spareggio è coerente dentro un solo runtime.
//
// ── IL MODELLO DEI PARTECIPANTI (Marco, 21/9 — lettera 452) ──
// Il libro è del PROPRIETARIO + GLI INVITATI: binario, dentro/fuori, niente
// ruoli a gradi. Chi possiede il progetto vede e scrive; chi compare in
// `invito_libro` (migrazione 0022, scritta e NON applicata — rito 194) vede
// e scrive; tutti gli altri, nemmeno l'esistenza. Il verdetto resta UNO
// (`bloccoStraniero` → `autorizza`): il tampone del 15/9 non si sposta, si
// apre la porta. Il server decide TUTTO: chi è l'autore di ogni operazione
// (postilla 452: autore ≠ sessione → 403, nessuna scrittura) e chi sta
// dentro (la mappa `ruoli` mandata dal client non conta più).
//
// ── PERCHÉ NON C'È PIÙ NESSUNA MEMORIA DI PROCESSO ──
// Il riavvio non ha più niente da perdere: due istanze della rotta condividono
// SOLO le righe, ed è la prova del banco (rotte-libro-persistenti-391).
// Le dipendenze di lettura/scrittura sono iniettabili (idioma 273/286/387):
// le prove guidano la rotta senza rete e senza database.
// ─────────────────────────────────────────────────────────────────────────────
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";

import {
  applica,
  daOperazioni,
  fondi,
  type Libro,
  type OperazioneLibro,
  type RuoloLibro,
} from "@/features/editor/utils/libro-collaborativo";
import { db } from "@/db/drizzle";
import { libriCollaborativi, projects } from "@/db/schema";

const operazioneSchema = z.object({
  id: z.string().min(1).max(120),
  autore: z.string().min(1).max(120),
  clock: z.number().int().min(0).max(1_000_000),
  pagina: z.string().min(1).max(200),
  campo: z.enum(["titolo", "testo", "immagini"]),
  valore: z.union([z.string().max(20_000), z.array(z.string().max(2_000)).max(200)]),
});

// POSTILLA 452: la mappa `ruoli` NON viaggia più nel corpo — chi scrive lo
// decide il server col suo unico verdetto. Qui è sparita.
const corpoSchema = z.object({
  operazioni: z.array(operazioneSchema).max(200),
});

const invitoSchema = z.object({
  // l'handle o l'email dell'utente da invitare: solo chi ha un account
  // (Marco, 21/9: niente inviti a chi non esiste, niente link magici)
  invito: z.string().min(1).max(320),
});

/** Una riga di `invito_libro` (migrazione 0022, DOTTRINA RAW: solo SQL). */
export interface InvitoLibro {
  userId: string;
  invitatoDa: string;
  creatoIl: string;
}

/** Le dipendenze dello stato: iniettabili per le prove, righe per la produzione. */
export interface DipendenzeLibro {
  lettura?: (id: string) => Promise<Libro | null>;
  scrittura?: (id: string, libro: Libro) => Promise<void>;
}

const letturaDiDefault = async (id: string): Promise<Libro | null> => {
  const righe = await db
    .select({ stato: libriCollaborativi.stato })
    .from(libriCollaborativi)
    .where(eq(libriCollaborativi.id, id))
    .limit(1);
  return (righe[0]?.stato as Libro | undefined) ?? null;
};

const scritturaDiDefault = async (id: string, libro: Libro): Promise<void> => {
  await db
    .insert(libriCollaborativi)
    .values({ id, stato: libro })
    .onConflictDoUpdate({
      target: libriCollaborativi.id,
      set: { stato: libro, updatedAt: new Date() },
    });
};

// ── LE RIGHE DEGLI INVITI (tabella `invito_libro`, non in schema.ts) ──
// Stesso idioma di users.ts per le colonne raw: il risultato del driver si
// legge in entrambe le forme (`r?.rows ?? r`) e il banco senza tabelle non
// fa esplodere niente.
const formaRighe = <T,>(r: unknown): T[] => {
  const conRighe = r as { rows?: unknown } | undefined;
  return ((conRighe?.rows ?? r ?? []) as T[]) ?? [];
};

const listaInvitiDiDefault = async (libroId: string): Promise<InvitoLibro[]> => {
  try {
    return formaRighe<InvitoLibro>(
      await db.execute(
        sql`SELECT "userId", "invitatoDa", "creatoIl" FROM "invito_libro" WHERE "libroId" = ${libroId} ORDER BY "creatoIl" ASC`,
      ),
    );
  } catch {
    return []; // tabella non migrata (rito 194): nessun invitato, il proprietario resta solo
  }
};

const invitaDiDefault = async (libroId: string, userId: string, invitatoDa: string): Promise<void> => {
  // la PK doppia rende il reinvito un nulla di fatto, non un errore
  await db.execute(
    sql`INSERT INTO "invito_libro" ("libroId", "userId", "invitatoDa") VALUES (${libroId}, ${userId}, ${invitatoDa}) ON CONFLICT DO NOTHING`,
  );
};

const revocaDiDefault = async (libroId: string, userId: string): Promise<void> => {
  await db.execute(
    sql`DELETE FROM "invito_libro" WHERE "libroId" = ${libroId} AND "userId" = ${userId}`,
  );
};

/** L'utente da invitare, per handle o email (lower, come users.ts): solo chi
 *  ha già un account. Nessuna corrispondenza → null, e la rotta risponde
 *  «utente-inesistente». La colonna `handle` è raw: se non è migrata non si
 *  blocca niente, si trova solo per email. */
const trovaUtenteDiDefault = async (cerca: string): Promise<{ id: string } | null> => {
  const chi = cerca.trim().toLowerCase();
  if (!chi) return null;
  try {
    return (
      formaRighe<{ id: string }>(
        await db.execute(
          sql`SELECT "id" FROM "user" WHERE lower("handle") = ${chi} OR lower("email") = ${chi} LIMIT 1`,
        ),
      )[0] ?? null
    );
  } catch {
    return null;
  }
};

/** Il libro fuso, normalizzato (l'unione tollera doppioni e ordini strani). */
const statoDi = (id: string, libro: Libro) => ({ libro: id, ...libro });

/**
 * La mano che la rotta usa: accetta operazioni da una sessione, applica i
 * filtri di ruolo del nucleo e fonde NELLO STATO PERSISTENTE. Pura da
 * chiamare (e da provare) senza rete.
 */
export const riceviOperazioni = async (
  id: string,
  operazioni: readonly OperazioneLibro[],
  ruoli: Readonly<Record<string, RuoloLibro>>,
  dipendenze: DipendenzeLibro = {},
) => {
  const lettura = dipendenze.lettura ?? letturaDiDefault;
  const scrittura = dipendenze.scrittura ?? scritturaDiDefault;
  const arrivate: OperazioneLibro[] = [];
  let libro = (await lettura(id)) ?? { operazioni: [], pagine: {} };
  for (const op of operazioni) {
    const prima = libro.operazioni.length;
    libro = applica(libro, op, ruoli);
    if (libro.operazioni.length > prima) arrivate.push(op);
  }
  // le operazioni già note arrivano da una sessione che si risincronizza:
  // la FUSIONE (unione deterministica) non le perde e non le duplica
  libro = fondi(libro, daOperazioni(arrivate));
  await scrittura(id, libro);
  return statoDi(id, libro);
};

export const leggiLibro = async (
  id: string,
  dipendenze: DipendenzeLibro = {},
) => {
  const libro = (await (dipendenze.lettura ?? letturaDiDefault)(id)) ?? { operazioni: [], pagine: {} };
  return statoDi(id, libro);
};

export interface LibroCollaborativoRouteDipendenze extends DipendenzeLibro {
  authenticate?: MiddlewareHandler;
  /** IL VERDETTTO (voce 151, tampone del 15/9; lettera 452): chi può aprire
   *  il libro. Default: il proprietario del progetto OPPURE chi compare in
   *  `invito_libro` — modello binario, dentro/fuori. Chi altro prende 404
   *  senza rivelare l'esistenza. È l'UNICO punto in cui si decide l'accesso
   *  al libro: GET e POST ci passano tutti e due. */
  autorizza?: (libroId: string, userId: string | null) => Promise<boolean>;
  /** 452 — chi È il proprietario: serve alle rotte d'invito (sue e solo sue)
   *  e al pannello (il flag `proprietario` della lettura). */
  proprietario?: (libroId: string, userId: string | null) => Promise<boolean>;
  /** 452 — la gestione degli inviti: iniettabile per le prove, righe per la
   *  produzione. */
  inviti?: {
    lista: (libroId: string) => Promise<InvitoLibro[]>;
    invita: (libroId: string, userId: string, invitatoDa: string) => Promise<void>;
    revoca: (libroId: string, userId: string) => Promise<void>;
  };
  /** 452 — cercare l'utente da invitare per handle o email: solo utenti
   *  esistenti. */
  trovaUtente?: (cerca: string) => Promise<{ id: string } | null>;
}

export const createLibroCollaborativoRoute = (
  dipendenze: LibroCollaborativoRouteDipendenze = {},
) => {
  const authenticate = dipendenze.authenticate ?? verifyAuth();

  const userOf = (c: {
    get: (key: "authUser") => { token?: { id?: unknown } } | undefined;
  }) => {
    const token = c.get("authUser")?.token;
    return typeof token?.id === "string" ? token.id : null;
  };

  const proprietario =
    dipendenze.proprietario ??
    (async (libroId: string, userId: string | null) => {
      if (!userId) return false;
      const righe = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, libroId))
        .limit(1);
      return righe[0]?.userId === userId;
    });

  const listaInviti = dipendenze.inviti?.lista ?? listaInvitiDiDefault;
  const invita = dipendenze.inviti?.invita ?? invitaDiDefault;
  const revoca = dipendenze.inviti?.revoca ?? revocaDiDefault;
  const trovaUtente = dipendenze.trovaUtente ?? trovaUtenteDiDefault;

  // ── IL VERDETTTO, ANCORA UNO SOLO (il tampone del 15/9, aperto dalla 452) ──
  // Il tampone era un muro: solo il proprietario. Ora è una porta:
  // proprietario OPPURE invitato (la lettura della tabella degli inviti).
  // L'estraneo prende SEMPRE 404 qui, in lettura e in scrittura: il verdetto
  // non si è spostato né duplicato — le rotte GET e POST passano tutte e due
  // da bloccoStraniero, bloccoStraniero chiama autorizza, autorizza è questo.
  const autorizza =
    dipendenze.autorizza ??
    (async (libroId: string, userId: string | null) => {
      if (!userId) return false;
      if (await proprietario(libroId, userId)) return true;
      const invitati = await listaInviti(libroId);
      return invitati.some((invito) => invito.userId === userId);
    });
  const bloccoStraniero = async (c: {
    req: { param: (key: "libro") => string };
    get: (key: "authUser") => { token?: { id?: unknown } } | undefined;
    json: (v: { error: string }, status: 404) => Response;
  }) => {
    const libro = c.req.param("libro");
    if (!(await autorizza(libro, userOf(c)))) {
      return c.json({ error: "non-trovato" }, 404);
    }
    return null;
  };

  // ── LE ROTTE D'INVITO (lettera 452, il gesto minimo) ──
  // Lista, invito e revoca sono del PROPRIETARIO e solo suo: un invitato non
  // porta amici (il modello è binario e la decisione è del possessore). Per
  // chi non è proprietario la rotta è «non trovata», come per l'estraneo.
  const soloProprietario = async (
    libro: string,
    userId: string | null,
  ): Promise<Response | null> =>
    (await proprietario(libro, userId))
      ? null
      : new Response(JSON.stringify({ error: "non-trovato" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });

  return new Hono()
    .get("/:libro/inviti", authenticate, async (c) => {
      const libro = c.req.param("libro");
      const negato = await soloProprietario(libro, userOf(c));
      if (negato) return negato;
      return c.json({ invitati: await listaInviti(libro) });
    })
    .post(
      "/:libro/inviti",
      authenticate,
      zValidator("json", invitoSchema),
      async (c) => {
        const libro = c.req.param("libro");
        const userId = userOf(c);
        const negato = await soloProprietario(libro, userId);
        if (negato) return negato;
        const { invito } = c.req.valid("json");
        const trovato = await trovaUtente(invito);
        if (!trovato) {
          // niente inviti a chi non ha un account (Marco, 21/9)
          return c.json({ error: "utente-inesistente" }, 404);
        }
        if (trovato.id === userId) {
          // l'auto-invito è impossibile: il proprietario c'è già per diritto
          return c.json({ error: "auto-invito" }, 400);
        }
        await invita(libro, trovato.id, userId ?? "");
        return c.json({ invitati: await listaInviti(libro) });
      },
    )
    .delete("/:libro/inviti/:utente", authenticate, async (c) => {
      const libro = c.req.param("libro");
      const negato = await soloProprietario(libro, userOf(c));
      if (negato) return negato;
      await revoca(libro, c.req.param("utente"));
      return c.json({ invitati: await listaInviti(libro) });
    })
    .get("/:libro", authenticate, async (c) => {
      const negato = await bloccoStraniero(c);
      if (negato) return negato;
      const id = c.req.param("libro");
      const stato = await leggiLibro(id, dipendenze);
      // il flag per il pannello: il gesto dell'invito è del proprietario
      return c.json({ ...stato, proprietario: await proprietario(id, userOf(c)) });
    })
    .post(
      "/:libro/operazioni",
      authenticate,
      zValidator("json", corpoSchema),
      async (c) => {
        const negato = await bloccoStraniero(c);
        if (negato) return negato;
        const id = c.req.param("libro");
        const userId = userOf(c);
        const { operazioni } = c.req.valid("json");
        // POSTILLA 452, punto 1: L'AUTORE LO DECIDE IL SERVER. Un'operazione
        // firmata da un altro (l'invitato che si maschera da proprietario) →
        // 403 PRIMA di toccare il deposito: niente riscritture silenziose e
        // niente scrittura parziale — si controllano tutte, poi si scrive.
        if (operazioni.some((op) => op.autore !== userId)) {
          return c.json({ error: "autore-non-tuo" }, 403);
        }
        // POSTILLA 452, punto 2: I RUOLI LI DECIDE IL SERVER. Il modello è
        // binario: chi ha superato autorizza è dentro e scrive. La mappa la
        // costruisce la rotta qui, per la sessione che ha già passato il
        // verdetto — il nucleo puro non cambia.
        return c.json(
          await riceviOperazioni(id, operazioni, { [userId ?? ""]: "autore" as const }, dipendenze),
        );
      },
    );
};

export default createLibroCollaborativoRoute();
