// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151 — IL TRASPORTO PROVVISORIO DEL LIBRO COLLABORATIVO (polling).
//
// Il nucleo (`libro-collaborativo.ts`) è puro e non sa da dove arrivano le
// operazioni. Questa rotta è il primo canale VERO che lo monta: le sessioni
// SPEDISCONO le loro operazioni e RILEGGE lo stato fuso — la fusione avviene
// SEMPRE QUI, in un solo posto, perché il `localeCompare` dello spareggio è
// coerente dentro un solo runtime e la convergenza non è affidata a due
// motori diversi che ordinano diverso.
//
// ── ⚠️ TRASPORTO PROVVISORIO, DICHIARATO ─────────────────────────────────────
// Lo stato vive in una mappa IN MEMORIA di questo processo server: va bene
// per un libro in una sessione di lavoro, NON è persistenza né realtime. È
// il "sondaggio ogni 2-3 secondi (tappa A)" già descritto in
// `progetto-collaborativo.ts`; quando la voce 134 deciderà il trasporto vero
// (WebSocket/CRDT), QUESTO file si sostituisce e il nucleo non cambia — è
// esattamente il motivo per cui il nucleo non sa niente del filo.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { verifyAuth } from "@hono/auth-js";

import {
  applica,
  daOperazioni,
  fondi,
  type Libro,
  type OperazioneLibro,
  type RuoloLibro,
} from "@/features/editor/utils/libro-collaborativo";

/** Lo stato dei libri di questo processo. Provvisorio per dichiarazione. */
export const libriInMemoria = new Map<string, Libro>();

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



/** Il libro fuso, normalizzato (l'unione tollera doppioni e ordini strani). */
const statoDi = (id: string, libro: Libro) => ({ libro: id, ...libro });

/**
 * La mano che la rotta usa: accetta operazioni da una sessione, applica i
 * filtri di ruolo del nucleo e fonde nello stato del processo. Pura da
 * chiamare (e da provare) senza rete.
 */
export const riceviOperazioni = (
  id: string,
  operazioni: readonly OperazioneLibro[],
  ruoli: Readonly<Record<string, RuoloLibro>>,
) => {
  const arrivate: OperazioneLibro[] = [];
  let libro = libriInMemoria.get(id) ?? { operazioni: [], pagine: {} };
  for (const op of operazioni) {
    const prima = libro.operazioni.length;
    libro = applica(libro, op, ruoli);
    if (libro.operazioni.length > prima) arrivate.push(op);
  }
  // le operazioni già note arrivano da una sessione che si risincronizza:
  // la FUSIONE (unione deterministica) non le perde e non le duplica
  libro = fondi(libro, daOperazioni(arrivate));
  libriInMemoria.set(id, libro);
  return statoDi(id, libro);
};

export const leggiLibro = (id: string) => {
  const libro = libriInMemoria.get(id) ?? { operazioni: [], pagine: {} };
  return statoDi(id, libro);
};

export const libroCollaborativo = new Hono()
  .get("/:libro", verifyAuth(), async (c) => {
    return c.json(leggiLibro(c.req.param("libro")));
  })
  .post(
    "/:libro/operazioni",
    verifyAuth(),
    zValidator("json", corpoSchema),
    async (c) => {
      const id = c.req.param("libro");
      const { operazioni, ruoli } = c.req.valid("json");
      return c.json(riceviOperazioni(id, operazioni, ruoli as Readonly<Record<string, RuoloLibro>>));
    },
  );

export default libroCollaborativo;
