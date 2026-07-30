// ─────────────────────────────────────────────────────────────────────────────
// LE BACHECHE — l'API (30/7).
//
// Modulo a parte e non dentro `team.ts`: quello parla del **flusso di
// revisione** — stati del progetto, ruoli, mail a chi deve muoversi — e questo
// parla di bacheche personali. Sono due cose diverse che condividono solo la
// parola «bacheca», e tenerle insieme vorrebbe dire un file dove non si capisce
// più quale delle due si sta leggendo.
//
// ── LA PROPRIETÀ SI CONTROLLA UNA VOLTA, ALL'INGRESSO ──
// Ogni rotta che scrive comincia con `eMia`. Non è una ripetizione da togliere:
// è l'unico punto in cui si decide, e si vede in tre righe che c'è su tutte.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { PASSO } from "@/features/board/board-order";
import {
  aggiungiCarta,
  aggiungiColonna,
  bacheca,
  bacheche,
  cancellaBacheca,
  cancellaCarta,
  cancellaColonna,
  creaBacheca,
  nomeValido,
  rinominaBacheca,
  aggiungiMembro,
  permesso,
  rinominaColonna,
  spostaColonna,
  togliMembro,
  spostaCarta,
} from "@/lib/server/boards";

const chi = (c: { get: (k: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = chi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    return c.json({ data: await bacheche(me) });
  })
  .post(
    "/",
    verifyAuth(),
    zValidator("json", z.object({ nome: z.string() })),
    async (c) => {
      const me = chi(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const nome = nomeValido(c.req.valid("json").nome);
      if (!nome) return c.json({ error: "nome-mancante" }, 400);
      const id = await creaBacheca(me, nome);
      if (!id) return c.json({ error: "bacheche-non-disponibili" }, 503);
      return c.json({ ok: true, id });
    },
  )
  .get("/:id", verifyAuth(), async (c) => {
    const me = chi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const dati = await bacheca(me, c.req.param("id"));
    if (!dati) return c.json({ error: "non-trovata" }, 404);
    return c.json({ data: dati });
  })
  .patch(
    "/:id",
    verifyAuth(),
    zValidator("json", z.object({ nome: z.string() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "proprietario"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const nome = nomeValido(c.req.valid("json").nome);
      if (!nome) return c.json({ error: "nome-mancante" }, 400);
      await rinominaBacheca(id, nome);
      return c.json({ ok: true });
    },
  )
  .delete("/:id", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "proprietario"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await cancellaBacheca(id);
    return c.json({ ok: true });
  })
  // ── COLONNE ────────────────────────────────────────────────────────────────
  .post(
    "/:id/colonne",
    verifyAuth(),
    zValidator("json", z.object({ nome: z.string(), posizione: z.number().optional() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const nome = nomeValido(c.req.valid("json").nome, 40);
      if (!nome) return c.json({ error: "nome-mancante" }, 400);
      const dati = await bacheca(me, id);
      const ultima = dati?.colonne.at(-1)?.posizione ?? 0;
      const colonna = await aggiungiColonna(
        id,
        nome,
        c.req.valid("json").posizione ?? ultima + PASSO,
      );
      if (!colonna) return c.json({ error: "bacheche-non-disponibili" }, 503);
      return c.json({ ok: true, id: colonna });
    },
  )
  .patch(
    "/:id/colonne/:colonna",
    verifyAuth(),
    // Una sola rotta per le due cose che si fanno a una colonna: rinominarla e
    // spostarla. Entrambe facoltative, cosi' il client manda solo cio' che
    // cambia — e non c'e' modo di rinominare per sbaglio spostando.
    zValidator(
      "json",
      z.object({ nome: z.string().optional(), posizione: z.number().optional() }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const corpo = c.req.valid("json");
      const colonna = c.req.param("colonna");

      if (corpo.nome !== undefined) {
        const nome = nomeValido(corpo.nome, 40);
        if (!nome) return c.json({ error: "nome-mancante" }, 400);
        await rinominaColonna(id, colonna, nome);
      }
      if (corpo.posizione !== undefined) {
        // Arriva dal browser: se non e' un numero vero la colonna finirebbe in
        // un ordine indefinito, che e' peggio di un rifiuto.
        if (!Number.isFinite(corpo.posizione)) {
          return c.json({ error: "posizione-non-valida" }, 400);
        }
        await spostaColonna(id, colonna, corpo.posizione);
      }
      if (corpo.nome === undefined && corpo.posizione === undefined) {
        return c.json({ error: "niente-da-cambiare" }, 400);
      }
      return c.json({ ok: true });
    },
  )
  .delete("/:id/colonne/:colonna", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "editor"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await cancellaColonna(id, c.req.param("colonna"));
    return c.json({ ok: true });
  })
  // ── SCHEDE ─────────────────────────────────────────────────────────────────
  .post(
    "/:id/carte",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        columnId: z.string(),
        projectId: z.string().nullable().optional(),
        titolo: z.string().optional(),
        posizione: z.number().optional(),
      }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const corpo = c.req.valid("json");
      const titolo = nomeValido(corpo.titolo, 140) ?? "";
      // O e' un progetto, o e' un appunto con un titolo. Una scheda senza
      // nessuno dei due sarebbe un rettangolo vuoto che nessuno sa cos'e'.
      if (!corpo.projectId && !titolo) return c.json({ error: "scheda-vuota" }, 400);
      const carta = await aggiungiCarta({
        boardId: id,
        columnId: corpo.columnId,
        projectId: corpo.projectId ?? null,
        titolo,
        posizione: corpo.posizione ?? PASSO,
      });
      if (!carta) return c.json({ error: "bacheche-non-disponibili" }, 503);
      return c.json({ ok: true, id: carta });
    },
  )
  .patch(
    "/:id/carte/:carta",
    verifyAuth(),
    zValidator("json", z.object({ columnId: z.string(), posizione: z.number() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const corpo = c.req.valid("json");
      // `posizione` arriva dal browser: se non e' un numero vero la scheda
      // finirebbe in un ordine indefinito, che e' peggio di un rifiuto.
      if (!Number.isFinite(corpo.posizione)) return c.json({ error: "posizione-non-valida" }, 400);
      await spostaCarta({
        boardId: id,
        cardId: c.req.param("carta"),
        columnId: corpo.columnId,
        posizione: corpo.posizione,
      });
      return c.json({ ok: true });
    },
  )
  // ── CHI HA ACCESSO ─────────────────────────────────────────────────────────
  // Solo il PROPRIETARIO invita e revoca. Un editor che potesse invitare
  // potrebbe far entrare qualcuno nella bacheca di un altro, e chi l'ha creata
  // lo scoprirebbe guardando l'elenco dei membri — cioe' mai.
  .post(
    "/:id/membri",
    verifyAuth(),
    zValidator(
      "json",
      z.object({ email: z.string().email(), ruolo: z.enum(["editor", "lettore"]).optional() }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "proprietario"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const { email, ruolo } = c.req.valid("json");
      const esito = await aggiungiMembro(id, email, ruolo ?? "editor");
      if (esito === "non-registrato") {
        // Si dice, invece di far finta di aver invitato qualcuno che non
        // ricevera' niente: e' una bugia che si scopre solo quando la persona
        // non arriva.
        return c.json({ error: "non-registrato" }, 404);
      }
      if (esito === "errore") return c.json({ error: "bacheche-non-disponibili" }, 503);
      return c.json({ ok: true });
    },
  )
  .delete("/:id/membri/:chi", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "proprietario"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await togliMembro(id, c.req.param("chi"));
    return c.json({ ok: true });
  })
  .delete("/:id/carte/:carta", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "editor"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await cancellaCarta(id, c.req.param("carta"));
    return c.json({ ok: true });
  });

export default app;
