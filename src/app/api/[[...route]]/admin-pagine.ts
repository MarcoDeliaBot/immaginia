// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DEL PANNELLO PAGINE, ESTRATTE DA `admin.ts` (voce 44).
//
// ── PERCHÉ VIVONO IN UN FILE LORO ──
// Non per ordine: per poterle **eseguire in una prova**. In `admin.ts` i due
// gestori chiudevano sopra gli import di `page-content-store`, e quel modulo
// costruisce il suo store una volta sola all'import. Nessuna prova poteva
// quindi vedere una pubblicazione riuscita o una revisione superata: quei due
// esiti nascono dentro la transazione, e le prove ordinarie non hanno un
// PostgreSQL applicativo configurato né la connessione transazionale che lo
// raggiunge. (Per l'audit del 15/8 un PostgreSQL 16 locale ed effimero è stato
// usato a parte, fuori da queste prove, per verificare l'SQL del lock e la
// concorrenza vera.)
//
// Qui lo store arriva come **argomento**. `admin.ts` monta
// `creaRottePagine(storePagineReale)`; una prova monta la STESSA funzione con
// uno store che risponde a comando. Non è una copia del gestore e non è una
// rotta riscritta per l'occasione: è la stessa funzione, con una dipendenza
// diversa.
//
// ── ⚠️ NIENTE GANCI MUTABILI ──
// Non c'è nessun «imposta lo store per le prove»: quello che si può scambiare
// a runtime si scambia anche per sbaglio. La dipendenza si passa quando si
// costruisce la rotta, e basta.
//
// ── CHE COSA È CAMBIATO NELL'ESTRAZIONE, E RISPETTO A CHE COSA ──
// «Uguale a prima» non vuol dire niente se non si dice a quale «prima», e la
// prima stesura di questo commento diceva «riga per riga» rispetto a uno stato
// che in git non esiste: chi rilegge il commit confronta con 1cd575c1 e trova
// tutt'altro.
//
// Rispetto ad `admin.ts` **subito prima dell'estrazione**, i due gestori
// differiscono in TRE righe, e sono le tre chiamate allo store:
// `getPageContentPerPannello` → `store.leggiPerPannello`,
// `getPageContentHistory` → `store.cronologia`,
// `savePageContent` → `store.salva`. Permessi, ripulitura, risposte e stati
// sono identici.
//
// ⚠️ Rispetto a **1cd575c1** no, ed è bene dirlo: lì la GET prendeva il
// contenuto dalla cache pubblica e la revisione da una lettura a parte. Quella
// è la correzione della coerenza, che viene PRIMA di questa estrazione e sta
// nello stesso commit.
//
// ⚠️ E c'è un'aggiunta che non è uno spostamento: il middleware qui sotto, che
// cattura l'identità prima dei validatori. Montata da `admin.ts` non fa
// niente — il padre ha già scritto `authUser` — e serve solo quando questa
// rotta è montata da sola.
// ─────────────────────────────────────────────────────────────────────────────
import { getAuthUser } from "@hono/auth-js";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { logActivity } from "@/lib/activity";
import {
  EDITABLE_PAGES,
  SEZIONI_PER_PAGINA,
  isEditablePage,
  paginaUsaTema,
  sanitizePageContent,
} from "@/lib/page-content";
import {
  adminAuthUserId as authUserId,
  allowAdminRead as allow,
  allowAdminSuper as allowSuper,
  getAdminAuth as authOf,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import type { StorePagine } from "@/lib/server/page-content-core";
import {
  getPageContentHistory,
  getPageContentPerPannello,
  savePageContent,
} from "@/lib/server/page-content-store";

/**
 * Le sole tre operazioni che il pannello usa. I tipi vengono dallo store vero,
 * così una firma che cambia rompe qui invece di divergere in silenzio.
 */
export interface StorePagineRotta {
  leggiPerPannello: StorePagine["leggiPerPannello"];
  cronologia: StorePagine["cronologia"];
  salva: StorePagine["salva"];
}

/** Lo store vero: quello che serve le richieste dei clienti. */
export const storePagineReale: StorePagineRotta = {
  leggiPerPannello: getPageContentPerPannello,
  cronologia: getPageContentHistory,
  salva: savePageContent,
};

// ── PAGINE DEL SITO (25/7): contenuti a blocchi + tema, MAI markup libero.
// Il perché della scelta è in lib/page-content.ts. Sola lettura per admin,
// scrittura solo superuser. ──
export const creaRottePagine = (store: StorePagineRotta) =>
  new Hono<{ Variables: AdminVariables }>()
    // ── ⚠️ L'IDENTITÀ SI CATTURA PRIMA DEI VALIDATORI ──
    // `zValidator("json")` consuma il corpo della richiesta; dopo, leggere la
    // sessione fallisce («body disturbed or locked»), il ruolo torna `null` e
    // la POST risponde 401 **anche al superuser vero**. È un difetto già
    // pagato una volta, ed è il motivo del middleware in cima ad `admin.ts`.
    //
    // Finché i due gestori stavano dentro `admin.ts` questa rotta si appoggiava
    // a quel middleware senza dichiararlo. Estraendola è saltato fuori: da
    // sola rispondeva 401 a ogni pubblicazione. Adesso se lo porta dietro.
    //
    // ⚠️ E QUANDO È MONTATA DA `admin.ts` NON FA NIENTE: il middleware del
    // padre ha già scritto `authUser` (anche `null`, per chi non ha sessione),
    // quindi la guardia qui sotto lo trova diverso da `undefined` e passa
    // oltre senza rileggere la sessione. Nessuna chiamata in più sul percorso
    // vero, nessun cambio di comportamento.
    .use("*", async (c, next) => {
      if (c.get("authUser") === undefined) {
        let auth: unknown = null;
        try {
          auth = await getAuthUser(c);
        } catch {
          auth = null;
        }
        (c as unknown as { set(key: "authUser", value: unknown): void }).set("authUser", auth);
      }
      await next();
    })
    .get("/pages/:page", async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const page = c.req.param("page");
      if (!isEditablePage(page)) return c.json({ error: "unknown page" }, 400);
      // ⚠️ CONTENUTO E REVISIONE DALLA STESSA RIGA, in una lettura sola.
      // Prima il contenuto veniva da `getPublishedPageContent`, che passa dalla
      // cache pubblica e può rispondere con un valore calcolato prima, mentre la
      // revisione era fresca. Il pannello riceveva quindi il testo di prima di una
      // pubblicazione altrui insieme alla revisione DI quella pubblicazione: con
      // quella coppia in mano ripubblicava il testo vecchio, il controllo del 409
      // lo lasciava passare, e la protezione contro le sovrascritture diventava il
      // timbro che le autorizzava.
      //
      // La cronologia resta una lettura a sé: è un elenco, e non deve niente a
      // nessuno in fatto di coerenza con la riga in testa.
      const [pannello, history] = await Promise.all([
        store.leggiPerPannello(page),
        store.cronologia(page),
      ]);
      return c.json({
        ok: true,
        page,
        label: EDITABLE_PAGES[page].label,
        path: EDITABLE_PAGES[page].path,
        pages: Object.entries(EDITABLE_PAGES).map(([key, value]) => ({
          key,
          ...value,
        })),
        // Le sezioni riscrivibili sono quelle di QUESTA pagina. Il pannello
        // non deve offrire campi che il server poi scarta: prima mostrava le
        // cinque della home su ogni pagina, e su /prezzi quattro riscritture
        // su cinque si salvavano per poi non applicarsi da nessuna parte.
        sezioni: SEZIONI_PER_PAGINA[page] ?? [],
        // Se questa pagina il tema non lo applica, il pannello non deve
        // nemmeno mostrarne i comandi: un colore che si cambia e non si vede
        // è una promessa falsa, e il server lo scarta comunque.
        tema: paginaUsaTema(page),
        // `null` = la pagina usa i suoi testi predefiniti: il pannello lo dice.
        content: pannello.content,
        // La versione che il pannello sta per modificare. Torna indietro con
        // «Pubblica»: se nel frattempo ne è comparsa un'altra, il salvataggio
        // viene rifiutato invece di seppellire il lavoro di chi ha pubblicato
        // per primo.
        revisione: pannello.revisione,
        history: history.map((version) => ({
          id: version.id,
          createdAt: version.createdAt,
          blocks: version.content.blocks.length,
        })),
      });
    })
    .post(
      "/pages/:page",
      zValidator(
        "json",
        z.object({
          content: z.unknown(),
          // Assente = «quando ho aperto non c'era niente di pubblicato». È un
          // valore, non un permesso di saltare il controllo: se intanto una
          // versione è comparsa, resta un conflitto.
          revision: z.string().nullable().optional(),
        }),
      ),
      async (c) => {
        if (!(await allowSuper(c))) {
          return c.json({ error: "Unauthorized" }, 401);
        }
        const page = c.req.param("page");
        if (!isEditablePage(page)) return c.json({ error: "unknown page" }, 400);
        const authorId = authUserId(await authOf(c)) ?? null;
        const result = await store.salva({
          page,
          content: c.req.valid("json").content,
          authorId,
          revisioneAttesa: c.req.valid("json").revision ?? null,
        });
        // 409, non 503: qui il database ha risposto benissimo: è il contenuto
        // che è vecchio. Dire «servizio non disponibile» manderebbe il pannello
        // a suggerire «riprova», che è esattamente la cosa da non fare.
        if (!result.ok && result.conflitto) {
          return c.json({ ok: false, error: result.error, conflitto: true }, 409);
        }
        if (!result.ok) return c.json({ ok: false, error: result.error }, 503);
        await logActivity(authorId ?? "admin", "page_content_publish", page);
        // Restituisce il contenuto ripulito: il pannello vede subito che cosa è
        // stato davvero salvato, invece di credere di aver salvato altro.
        return c.json({
          ok: true,
          // Ripulito **per questa pagina**: la risposta mostra ciò che è stato
          // davvero conservato, riscritture scartate comprese.
          content: sanitizePageContent(c.req.valid("json").content, page),
          // La nuova revisione: il pannello la tiene e può ripubblicare senza
          // ricaricare.
          revisione: result.revisione,
        });
      },
    );
