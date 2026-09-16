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
import { eq } from "drizzle-orm";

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

const corpoSchema = z.object({
  operazioni: z.array(operazioneSchema).max(200),
  ruoli: z.record(z.enum(["autore", "editore", "lettore"])),
});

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
  /** IL TAMPONE D'EMERGENZA (voce 151, collaudo del 15/9): chi può aprire il
   *  libro. Default: SOLO il proprietario del progetto — chi altro prende 404
   *  senza rivelare l'esistenza. Il modello dei partecipanti (chi invita chi,
   *  dove vive l'invito) è la decisione di Marco che verrà dopo. */
  autorizza?: (libroId: string, userId: string | null) => Promise<boolean>;
}

export const createLibroCollaborativoRoute = (
  dipendenze: LibroCollaborativoRouteDipendenze = {},
) => {
  const authenticate = dipendenze.authenticate ?? verifyAuth();

  // ── IL TAMPONE D'EMERGENZA (collaudo della voce 151, 15/9) ──
  // Chiunque fosse autenticato poteva leggere e SCRIVERE il libro di altri:
  // la rotta aveva solo «loggato», nessun «autorizzato», e i ruoli viaggiavano
  // nel corpo della richiesta. Finché il modello dei partecipanti non è
  // deciso da Marco, il libro risponde SOLO al proprietario del progetto.
  const userOf = (c: {
    get: (key: "authUser") => { token?: { id?: unknown } } | undefined;
  }) => {
    const token = c.get("authUser")?.token;
    return typeof token?.id === "string" ? token.id : null;
  };
  const autorizza =
    dipendenze.autorizza ??
    (async (libroId: string, userId: string | null) => {
      if (!userId) return false;
      const righe = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, libroId))
        .limit(1);
      return righe[0]?.userId === userId;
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

  return new Hono()
    .get("/:libro", authenticate, async (c) => {
      const negato = await bloccoStraniero(c);
      if (negato) return negato;
      return c.json(await leggiLibro(c.req.param("libro"), dipendenze));
    })
    .post(
      "/:libro/operazioni",
      authenticate,
      zValidator("json", corpoSchema),
      async (c) => {
        const negato = await bloccoStraniero(c);
        if (negato) return negato;
        const id = c.req.param("libro");
        const { operazioni, ruoli } = c.req.valid("json");
        return c.json(
          await riceviOperazioni(id, operazioni, ruoli as Readonly<Record<string, RuoloLibro>>, dipendenze),
        );
      },
    );
};

export default createLibroCollaborativoRoute();
