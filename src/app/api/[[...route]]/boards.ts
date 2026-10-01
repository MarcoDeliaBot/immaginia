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
// Ogni rotta che scrive comincia con `permesso(me, id, "proprietario")`. Non è
// una ripetizione da togliere: è l'unico punto in cui si decide, e si vede in
// tre righe che c'è su tutte.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { PASSO } from "@/features/board/board-order";
import {
  MAX_COMMENTO,
  leggiAssegnati,
  puoAvvisare,
  scriviAssegnati,
  MAX_DESCRIZIONE,
  MAX_VOCE,
  copertinaValida,
  leggiEtichette,
  scriviEtichette,
  testoValido,
} from "@/features/board/board-card";
import { costruisciIcs } from "@/features/board/board-ics";
import { lavoraConQualcuno } from "@/lib/server/collaborazione";
import { sendCardEmail } from "@/lib/send-email";
import {
  aggiungiAllegato,
  allegatiCarta,
  togliAllegato,
  cartaDaAvvisare,
  emailAssegnati,
  membriBacheca,
  segnaAvvisata,
  aggiornaCarta,
  aggiungiCommento,
  aggiungiVoce,
  cambiaSfondo,
  cancellaCommento,
  cancellaVoce,
  commentiCarta,
  rinominaVoce,
  spuntaVoce,
  vociCarta,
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
  progettoDi,
  rinominaColonna,
  spostaColonna,
  togliMembro,
  spostaCarta,
} from "@/lib/server/boards";

const chi = (c: { get: (k: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

/**
 * L'indirizzo di un file NOSTRO, o `null`.
 *
 * Accettare un URL qualsiasi dal browser vorrebbe dire due cose sbagliate
 * insieme: un'immagine che la nostra pagina carica da un sito che non
 * controlliamo, e un allegato che sparisce quando quel sito decide di
 * toglierlo. I file veri passano da UploadThing, e i suoi indirizzi si
 * riconoscono.
 */
const HOST_FILE = ["utfs.io", "uploadthing.com", "ufs.sh"];

const indirizzoNostro = (v: unknown): string | null => {
  if (typeof v !== "string" || !v.trim()) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:") return null;
    return HOST_FILE.some((h) => u.hostname === h || u.hostname.endsWith("." + h))
      ? u.toString()
      : null;
  } catch {
    return null;
  }
};

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = chi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    // `collabora` decide se proporre il flusso di revisione: e' una funzione
    // che serve quando c'e' qualcuno che approva, e a chi lavora da solo e'
    // solo un riquadro grande in mezzo ai piedi.
    return c.json({ data: await bacheche(me), collabora: await lavoraConQualcuno(me) });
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
      // Voce 154-adj: il progetto attaccato alla scheda deve essere di chi usa
      // la bacheca. Un id altrui (o cestinato) non trova nulla di suo: 404 e
      // nessuna scheda. `projectId: null` passa: è un appunto, non un progetto.
      if (corpo.projectId && !(await progettoDi(me, corpo.projectId))) {
        return c.json({ error: "progetto-non-trovato" }, 404);
      }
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
  // ── IL CORPO DELLA SCHEDA (v29, 30/7) ─────────────────────────────────────
  // Una rotta sola per tutti i campi, ognuno facoltativo: mandare l'oggetto
  // intero vorrebbe dire che due persone che cambiano campi diversi si
  // cancellano a vicenda.
  .patch(
    "/:id/carte/:carta/corpo",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        titolo: z.string().optional(),
        descrizione: z.string().optional(),
        completata: z.boolean().optional(),
        scadenza: z.string().nullable().optional(),
        etichette: z.array(z.string()).optional(),
        colore: z.string().nullable().optional(),
        assegnati: z.array(z.string()).optional(),
        projectId: z.string().nullable().optional(),
        copertinaFile: z.string().nullable().optional(),
      }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const b = c.req.valid("json");
      // Voce 154-adj, stessa regola delle carte nuove: un progetto altrui non
      // entra in nessuna scheda. `projectId: null` resta permesso (stacca il
      // progetto dalla scheda), `projectId` assente non tocca niente.
      if (b.projectId && !(await progettoDi(me, b.projectId))) {
        return c.json({ error: "progetto-non-trovato" }, 404);
      }
      const ok = await aggiornaCarta(id, c.req.param("carta"), {
        ...(b.titolo !== undefined ? { titolo: nomeValido(b.titolo, 140) ?? "" } : {}),
        ...(b.descrizione !== undefined
          ? { descrizione: testoValido(b.descrizione, MAX_DESCRIZIONE) }
          : {}),
        ...(b.completata !== undefined ? { completata: b.completata } : {}),
        ...(b.scadenza !== undefined ? { scadenza: b.scadenza } : {}),
        // Le etichette passano SEMPRE dal filtro: quello che arriva dal browser
        // non decide cosa finisce nel database.
        ...(b.etichette !== undefined
          ? { etichette: scriviEtichette(leggiEtichette(b.etichette.join(","))) }
          : {}),
        ...(b.colore !== undefined ? { colore: copertinaValida(b.colore) } : {}),
        ...(b.projectId !== undefined ? { projectId: b.projectId } : {}),
        // La copertina deve essere un indirizzo NOSTRO: accettare un URL
        // qualsiasi dal browser vorrebbe dire mettere l'immagine di un altro
        // sito dentro la nostra pagina, e farla sparire quando quel sito
        // decide di toglierla.
        ...(b.copertinaFile !== undefined
          ? { copertinaFile: indirizzoNostro(b.copertinaFile) }
          : {}),
        // Gli assegnati passano dal filtro dei MEMBRI VERI: un id qualsiasi
        // mandato dal browser diventerebbe un destinatario di mail che non ha
        // accesso a questa bacheca.
        ...(b.assegnati !== undefined
          ? {
              assegnati: scriviAssegnati(
                b.assegnati,
                (await membriBacheca(id)).map((m) => m.userId),
              ),
            }
          : {}),
      });
      if (!ok) return c.json({ error: "non-trovata" }, 404);
      return c.json({ ok: true });
    },
  )
  .patch(
    "/:id/sfondo",
    verifyAuth(),
    zValidator("json", z.object({ sfondo: z.string() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      // Lo sfondo lo cambia il PROPRIETARIO: e' l'aspetto della bacheca di
      // qualcun altro, non il proprio lavoro dentro.
      if (!me || !(await permesso(me, id, "proprietario"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      await cambiaSfondo(id, c.req.valid("json").sfondo);
      return c.json({ ok: true });
    },
  )
  // ── LE COSE DA SPUNTARE ───────────────────────────────────────────────────
  .get("/:id/carte/:carta/dettaglio", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "lettore"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    const carta = c.req.param("carta");
    return c.json({
      data: {
        voci: await vociCarta(id, carta),
        commenti: await commentiCarta(id, carta),
        allegati: await allegatiCarta(id, carta),
      },
    });
  })
  .post(
    "/:id/carte/:carta/voci",
    verifyAuth(),
    zValidator("json", z.object({ testo: z.string() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const testo = testoValido(c.req.valid("json").testo, MAX_VOCE);
      if (!testo) return c.json({ error: "voce-vuota" }, 400);
      const voce = await aggiungiVoce(id, c.req.param("carta"), testo);
      if (!voce) return c.json({ error: "non-trovata" }, 404);
      return c.json({ ok: true, id: voce });
    },
  )
  .patch(
    "/:id/carte/:carta/voci/:voce",
    verifyAuth(),
    // ── DUE COSE DIVERSE SULLA STESSA RIGA (31/7) ─────────────────────────
    // `fatta` spunta, `testo` corregge. Sono facoltativi tutti e due ma ne
    // serve almeno uno: una PATCH vuota non e' una modifica, e rispondere
    // `ok` a una richiesta che non ha fatto niente e' il tipo di bugia che
    // poi fa cercare il difetto dalla parte sbagliata.
    zValidator(
      "json",
      z
        .object({ fatta: z.boolean().optional(), testo: z.string().optional() })
        .refine((v) => v.fatta !== undefined || v.testo !== undefined, {
          message: "niente-da-cambiare",
        }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const carta = c.req.param("carta");
      const voce = c.req.param("voce");
      const corpo = c.req.valid("json");

      if (corpo.testo !== undefined) {
        // Il vuoto si RIFIUTA, non si salva: una spunta senza testo non si sa
        // piu' cosa fosse. Chi vuole toglierla ha il cestino accanto.
        const testo = testoValido(corpo.testo, MAX_VOCE);
        if (!testo) return c.json({ error: "voce-vuota" }, 400);
        if (!(await rinominaVoce(id, carta, voce, testo))) {
          return c.json({ error: "non-trovata" }, 404);
        }
      }
      if (corpo.fatta !== undefined) {
        if (!(await spuntaVoce(id, carta, voce, corpo.fatta))) {
          return c.json({ error: "non-trovata" }, 404);
        }
      }
      return c.json({ ok: true });
    },
  )
  .delete("/:id/carte/:carta/voci/:voce", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "editor"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await cancellaVoce(id, c.req.param("carta"), c.req.param("voce"));
    return c.json({ ok: true });
  })
  // ── I COMMENTI ────────────────────────────────────────────────────────────
  // Commenta anche il LETTORE: e' il senso di invitare qualcuno a guardare —
  // che possa dire la sua senza poter spostare il lavoro.
  .post(
    "/:id/carte/:carta/commenti",
    verifyAuth(),
    zValidator("json", z.object({ testo: z.string() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "lettore"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const testo = testoValido(c.req.valid("json").testo, MAX_COMMENTO);
      if (!testo) return c.json({ error: "commento-vuoto" }, 400);
      const nome = c.get("authUser").token?.name;
      const commento = await aggiungiCommento(
        id,
        c.req.param("carta"),
        me,
        typeof nome === "string" ? nome.slice(0, 80) : "",
        testo,
      );
      if (!commento) return c.json({ error: "non-trovata" }, 404);
      return c.json({ ok: true, id: commento });
    },
  )
  .delete("/:id/carte/:carta/commenti/:commento", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "lettore"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await cancellaCommento(
      id,
      c.req.param("carta"),
      c.req.param("commento"),
      me,
      await permesso(me, id, "proprietario"),
    );
    return c.json({ ok: true });
  })
  // ── «GUARDA, DOVRESTI APPROVARE QUESTO» (v30, 30/7) ───────────────────────
  // Il pulsante manda la mail a chi e' assegnato. Serve il permesso di EDITOR:
  // un lettore che potesse far partire mail a nome della bacheca avrebbe in
  // mano un modo di scrivere a persone che non conosce.
  .post(
    "/:id/carte/:carta/avvisa",
    verifyAuth(),
    zValidator("json", z.object({ nota: z.string().optional() })),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const carta = c.req.param("carta");
      const dati = await cartaDaAvvisare(id, carta);
      if (!dati) return c.json({ error: "non-trovata" }, 404);

      const membri = (await membriBacheca(id)).map((m) => m.userId);
      const assegnati = leggiAssegnati(dati.assegnati, membri);
      if (!assegnati.length) return c.json({ error: "nessun-assegnato" }, 400);
      // La stessa mail dieci volte e' il modo piu' rapido di finire fra lo
      // spam: si dice di NO, e si dice perche'.
      if (!puoAvvisare(assegnati, dati.avvisatoIl, Date.now())) {
        return c.json({ error: "gia-avvisato" }, 429);
      }

      const destinatari = await emailAssegnati(id, assegnati);
      if (!destinatari.length) return c.json({ error: "nessun-assegnato" }, 400);

      const mittente = c.get("authUser").token?.name;
      const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.immaginia.com";
      const nota = testoValido(c.req.valid("json").nota, 300);
      let mandate = 0;
      for (const d of destinatari) {
        // Chi manda non riceve la propria mail: e' rumore, e fa pensare che
        // l'avviso sia partito a tutti quando magari e' fallito per gli altri.
        if (d.id === me) continue;
        const ok = await sendCardEmail({
          to: d.email,
          bacheca: dati.nomeBacheca,
          scheda: dati.titolo,
          mittente: typeof mittente === "string" && mittente ? mittente : "Qualcuno",
          nota,
          scadenza: dati.scadenza ? dati.scadenza.toISOString().slice(0, 10) : null,
          link: `${base}/board/${id}`,
        });
        if (ok) mandate++;
      }
      if (!mandate) return c.json({ error: "mail-non-partita" }, 502);
      await segnaAvvisata(id, carta);
      return c.json({ ok: true, mandate });
    },
  )
  // ── LE SCADENZE NEL CALENDARIO (30/7, punto 1) ────────────────────────────
  // Un file `.ics`: lo aprono Google Calendar, Apple Calendar e Outlook senza
  // chiedere niente a nessuno. Collegarsi a Google vorrebbe dire OAuth e i
  // permessi di scrittura sul calendario di qualcun altro — una superficie di
  // fiducia enorme per una funzione che serve a ricordarsi una data.
  .get("/:id/calendario.ics", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "lettore"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    const dati = await bacheca(me, id);
    if (!dati) return c.json({ error: "non-trovata" }, 404);
    const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.immaginia.com";
    const ics = costruisciIcs(
      dati.carte
        .filter((x) => x.scadenza)
        .map((x) => ({
          id: x.id,
          titolo: x.titolo,
          giorno: String(x.scadenza).slice(0, 10),
          bacheca: dati.nome,
          descrizione: x.descrizione,
          completata: x.completata,
          link: `${base}/board/${id}`,
        })),
      Date.now(),
      `Immaginia — ${dati.nome}`,
    );
    return new Response(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        // `attachment` e non `inline`: aperto nel browser sarebbe un muro di
        // testo, scaricato lo prende il programma di calendario.
        "Content-Disposition": `attachment; filename="immaginia-${id}.ics"`,
        "Cache-Control": "private, no-store",
      },
    });
  })
  // ── GLI ALLEGATI (v32, 31/7) ──────────────────────────────────────────────
  // Il file lo carica UploadThing dal browser: qui arriva solo il suo
  // indirizzo. Farlo transitare dal server sarebbe pagarne la banda due volte.
  .post(
    "/:id/carte/:carta/allegati",
    verifyAuth(),
    zValidator(
      "json",
      z.object({ nome: z.string(), url: z.string(), peso: z.number().optional() }),
    ),
    async (c) => {
      const me = chi(c);
      const id = c.req.param("id");
      if (!me || !(await permesso(me, id, "editor"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      const b = c.req.valid("json");
      const url = indirizzoNostro(b.url);
      // Un indirizzo che non e' nostro non si salva: sarebbe un allegato che
      // sparisce quando il sito di qualcun altro decide di toglierlo, e un
      // modo di far caricare alla nostra pagina roba che non controlliamo.
      if (!url) return c.json({ error: "indirizzo-non-valido" }, 400);
      const nome = testoValido(b.nome, 200) || "file";
      const allegato = await aggiungiAllegato(id, c.req.param("carta"), {
        nome,
        url,
        peso: Math.max(0, Math.floor(b.peso ?? 0)),
      });
      if (!allegato) return c.json({ error: "non-trovata" }, 404);
      return c.json({ ok: true, id: allegato });
    },
  )
  .delete("/:id/carte/:carta/allegati/:allegato", verifyAuth(), async (c) => {
    const me = chi(c);
    const id = c.req.param("id");
    if (!me || !(await permesso(me, id, "editor"))) {
      return c.json({ error: "non-trovata" }, 404);
    }
    await togliAllegato(id, c.req.param("carta"), c.req.param("allegato"));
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
