import assert from "node:assert/strict";
import test, { describe } from "node:test";

import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "@/features/planner/planner-style";
import {
  PLANNER_COMMUNITY_PAGE_DEFAULT,
  PLANNER_COMMUNITY_PAGE_MAX,
  PLANNER_COMMUNITY_REFILL_CAP,
  PLANNER_SEARCH_FOLD_FROM,
  PLANNER_SEARCH_FOLD_TO,
  collectPlannerCommunityPage,
  decodePlannerGalleryCursor,
  encodePlannerGalleryCursor,
  escapePlannerLike,
  foldPlannerSearch,
  plannerCommunityAuthor,
  plannerCommunityLicense,
  plannerCommunityPage,
  plannerCommunityPageSize,
  plannerSearchPattern,
  type PlannerCommunityGateway,
  type PlannerCommunityListQuery,
  type PlannerCommunityModerationInput,
  type PlannerCommunityReportInput,
  type PlannerCommunityRow,
} from "@/lib/server/planner-community";
import {
  createPlannerCommunityApp,
  type PlannerCommunityModerationGuard,
} from "@/app/api/[[...route]]/planner-community";
import {
  adminAuthUserId,
  hasAdminSetupKey,
  puoEntrareNelPannello,
  type AdminContext,
} from "@/lib/server/admin-auth";
import plannerStylesApp from "@/app/api/[[...route]]/planner-styles";
import { consumeSocialMutation } from "@/lib/server/social-integrity";

// ─────────────────────────────────────────────────────────────────────────────
// COMMUNITY #125 — RICERCA, PAGINAZIONE, AUTORI, PREFERITI E MODERAZIONE
//
// ── DOVE FINISCE QUESTO FILE E DOVE COMINCIA L'ALTRO ──
// Qui si prova cio' che si puo' misurare SENZA database: validazione, stati
// onesti, forma delle risposte, autorizzazione, e la composizione di una pagina
// quando qualche riga e' illeggibile. Le proprieta' del DATABASE — atomicita',
// idempotenza, ricerca SQL — stanno in `e2e/test-planner-community-db.ts`, che
// gira contro un PostgreSQL 16 vero. Una finta non puo' rispondere a «un errore
// a meta' lascia dietro una riga?», e non si finge che possa.
//
// ── LA FINTA NON DECIDE SE UNA RICERCA COMBACIA ──
// Il pattern LIKE viene misurato come stringa: cosi' non proviamo la nostra
// stessa finta. La finta ordina soltanto per chiave composita, che e'
// esattamente cio' che fa Postgres con `("publishedAt","id") < (…)`.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-voce-125-non-per-produzione";
const COOKIE = "authjs.session-token";
const CHIAVE_ADMIN = "chiave-admin-di-prova-125";

const cookieDiSessione = async (userId: string) => {
  const token = await encode({
    token: { sub: userId, id: userId },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

// ── LA FINTA: un archivio in memoria che ordina come Postgres ───────────────

interface RigaDiProva {
  id: string;
  publishedAt: number;
  title: string;
  authorId: string;
  authorName: string | null;
  authorHandle: string | null;
  description?: string | null;
  license?: string;
  favoriteCount?: number;
  favoritedBy?: string[];
  withdrawn?: boolean;
  /** Snapshot illeggibile: la riga esiste, la scheda non si puo' comporre. */
  corrotta?: boolean;
}

/**
 * ⚠️ Uno stile VERO, non un oggetto con un cast. Un `as never` avrebbe reso il
 * fixture immune a ogni controllo: un campo rinominato in `PlannerCustomStyle`
 * lascerebbe queste prove verdi mentre il prodotto si rompe, e la
 * serializzazione non verrebbe mai esercitata su uno stile valido.
 */
const stileValido = (id: string, nome: string): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", nome, id),
  revision: 1,
  createdAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_000,
});

const publicazione = (riga: RigaDiProva, viewerId: string | null): PlannerCommunityRow => ({
  publication: {
    id: riga.id,
    sourceStyleId: `style-${riga.id}`,
    authorId: riga.authorId,
    title: riga.title,
    description: riga.description ?? null,
    license: plannerCommunityLicense(riga.license),
    style: riga.corrotta ? null : stileValido(`style-${riga.id}`, riga.title),
    snapshotRevision: 1,
    revision: 1,
    copyCount: 0,
    favoriteCount: riga.favoriteCount ?? (riga.favoritedBy?.length ?? 0),
    publishedAt: riga.publishedAt,
    updatedAt: riga.publishedAt,
    withdrawnAt: riga.withdrawn ? riga.publishedAt : null,
  },
  authorName: riga.authorName,
  authorHandle: riga.authorHandle,
  favorited: Boolean(viewerId && riga.favoritedBy?.includes(viewerId)),
});

interface Registro {
  list: PlannerCommunityListQuery[];
  find: { id: string; viewerId: string | null | undefined }[];
  report: PlannerCommunityReportInput[];
  moderate: PlannerCommunityModerationInput[];
  favorite: { publicationId: string; userId: string; favorite: boolean }[];
}

const finta = (
  righe: RigaDiProva[],
  opzioni: { guasto?: "list" | "find" | "report" | "moderate" | "favorite" } = {},
) => {
  const registro: Registro = { list: [], find: [], report: [], moderate: [], favorite: [] };
  const visibili = () => righe.filter((riga) => !riga.withdrawn);
  const gateway: PlannerCommunityGateway = {
    async list(query) {
      registro.list.push(query);
      if (opzioni.guasto === "list") throw new Error("db-giu");
      // Chiave composita decrescente, come `ORDER BY "publishedAt" DESC, "id" DESC`.
      const ordinate = [...visibili()].sort((a, b) =>
        b.publishedAt - a.publishedAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
      const dopo = query.cursor
        ? ordinate.filter((riga) =>
            riga.publishedAt < query.cursor!.publishedAt ||
            (riga.publishedAt === query.cursor!.publishedAt && riga.id < query.cursor!.id))
        : ordinate;
      return dopo.slice(0, query.limit + 1).map((riga) => publicazione(riga, query.viewerId));
    },
    async find(publicationId, viewerId = null) {
      registro.find.push({ id: publicationId, viewerId });
      if (opzioni.guasto === "find") throw new Error("db-giu");
      const riga = visibili().find((candidata) => candidata.id === publicationId);
      return riga ? publicazione(riga, viewerId ?? null) : null;
    },
    async addReport(input) {
      registro.report.push(input);
      if (opzioni.guasto === "report") throw new Error("db-giu");
      const gia = registro.report.filter((precedente) =>
        precedente.publicationId === input.publicationId &&
        precedente.reporterId === input.reporterId).length;
      return gia > 1 ? "duplicate" : "created";
    },
    async moderate(input) {
      registro.moderate.push(input);
      if (opzioni.guasto === "moderate") throw new Error("db-giu");
      const riga = righe.find((candidata) => candidata.id === input.publicationId);
      if (!riga) return null;
      const gia = Boolean(riga.withdrawn) === input.withdrawn;
      if (!gia) riga.withdrawn = input.withdrawn;
      return {
        id: riga.id,
        revision: gia ? 1 : 2,
        withdrawn: Boolean(riga.withdrawn),
        changed: !gia,
      };
    },
    async setFavorite(publicationId, userId, favorite) {
      registro.favorite.push({ publicationId, userId, favorite });
      if (opzioni.guasto === "favorite") throw new Error("db-giu");
      const riga = visibili().find((candidata) => candidata.id === publicationId);
      if (!riga) return null;
      const elenco = new Set(riga.favoritedBy ?? []);
      if (favorite) elenco.add(userId);
      else elenco.delete(userId);
      riga.favoritedBy = [...elenco];
      return { favorited: favorite, favoriteCount: elenco.size };
    },
  };
  return { gateway, registro };
};

/**
 * La guardia della moderazione dentro le prove: NON una finta compiacente, ma
 * la tavola di verita' vera della voce 157 — `puoEntrareNelPannello` — con i
 * due fatti che qui il database non puo' dire: il ruolo di chi chiede e se un
 * superuser esista gia'. La chiave d'avvio la legge davvero dall'intestazione.
 *
 * ⚠️ Senza questo, ogni prova della moderazione risponderebbe 401: la guardia
 * di produzione interroga Postgres, e qui Postgres non c'e'. I casi «non
 * entra» passerebbero tutti — per la porta chiusa, non per la regola.
 */
const guardiaDi = (
  /** La tabella «user» in piccolo: id → ruolo. Chi non c'e' non ha ruolo. */
  ruoli: Record<string, string>,
  superuserEsistente: boolean | null,
): PlannerCommunityModerationGuard =>
  async (c: AdminContext) => {
    // ⚠️ Il ruolo si legge da CHI CHIAMA, come fa `getAdminRole` interrogando
    // il database: fissarlo a monte direbbe «chi chiede e' superuser» anche a
    // una richiesta senza sessione, e i casi «non entra» tornerebbero verdi
    // per il motivo sbagliato — che e' il difetto da cui nasce questa guardia.
    const id = adminAuthUserId((c as unknown as { get(key: "authUser"): unknown }).get("authUser"));
    const ruolo = id ? ruoli[id] ?? null : null;
    return puoEntrareNelPannello(ruolo, hasAdminSetupKey(c), superuserEsistente);
  };

const applicazione = (
  gateway: PlannerCommunityGateway,
  puoModerare?: PlannerCommunityModerationGuard,
) =>
  new Hono()
    .use(
      "*",
      initAuthConfig(() => ({
        secret: SEGRETO,
        providers: [],
        session: { strategy: "jwt" as const },
      })),
    )
    .route("/gallery", createPlannerCommunityApp(gateway, puoModerare));

const chiama = (
  gateway: PlannerCommunityGateway,
  percorso: string,
  init: RequestInit = {},
  puoModerare?: PlannerCommunityModerationGuard,
) =>
  applicazione(gateway, puoModerare).request(percorso, {
    ...init,
    headers: { host: "localhost", ...(init.headers ?? {}) },
  });

const corpo = async (risposta: Response) => (await risposta.json()) as Record<string, unknown>;

const scheda = (riga: Partial<RigaDiProva> & { id: string }): RigaDiProva => ({
  publishedAt: 400,
  title: "Botanico",
  authorId: "u1",
  authorName: "Ada",
  authorHandle: "ada",
  ...riga,
});

// ── 1. RICERCA: pieghe, fughe e il carattere jolly ──────────────────────────

describe("ricerca: la piega degli accenti e' una sola, condivisa con SQL", () => {
  test("le due stringhe della mappa hanno la stessa lunghezza", () => {
    assert.equal(
      [...PLANNER_SEARCH_FOLD_FROM].length,
      [...PLANNER_SEARCH_FOLD_TO].length,
      "FROM e TO di translate() devono corrispondere carattere per carattere",
    );
  });

  test("la piega JS applica esattamente la mappa passata a translate()", () => {
    const da = [...PLANNER_SEARCH_FOLD_FROM];
    const a = [...PLANNER_SEARCH_FOLD_TO];
    for (let indice = 0; indice < da.length; indice += 1) {
      assert.equal(foldPlannerSearch(da[indice]), a[indice]);
    }
  });

  test("maiuscole e accenti si incontrano nei due versi", () => {
    assert.equal(foldPlannerSearch("Città"), foldPlannerSearch("citta"));
    assert.equal(foldPlannerSearch("PERCHÉ"), foldPlannerSearch("perche"));
  });

  test("la chiocciola iniziale cade: sullo schermo l'autore e' «@ada»", () => {
    // ⚠️ Chi cerca copia quello che legge. Se «@ada» non piega a «ada», la
    // ricerca dell'identita' visibile non trova niente.
    assert.equal(foldPlannerSearch("@ada"), "ada");
    assert.equal(foldPlannerSearch("@@ada"), "ada");
    assert.equal(plannerSearchPattern("@Ada"), "%ada%");
  });

  test("una chiocciola in mezzo resta: non e' un prefisso", () => {
    assert.equal(foldPlannerSearch("post@ada"), "post@ada");
  });

  test("controllo negativo: due parole diverse restano diverse", () => {
    assert.notEqual(foldPlannerSearch("botanico"), foldPlannerSearch("minimal"));
  });

  test("gli spazi si compattano e il vuoto resta vuoto", () => {
    assert.equal(foldPlannerSearch("  due   parole "), "due parole");
    assert.equal(foldPlannerSearch("   "), "");
    assert.equal(foldPlannerSearch(undefined), "");
  });
});

describe("ricerca: i jolly di LIKE sono testo, non comandi", () => {
  test("percento, trattino basso e barra rovescia vengono protetti", () => {
    assert.equal(escapePlannerLike("100%"), "100\\%");
    assert.equal(escapePlannerLike("a_b"), "a\\_b");
    assert.equal(escapePlannerLike("c\\d"), "c\\\\d");
  });

  test("il testo normale non viene toccato", () => {
    assert.equal(escapePlannerLike("botanico"), "botanico");
  });

  test("una query di soli jolly cerca quei caratteri, non «tutto»", () => {
    assert.equal(plannerSearchPattern("%"), "%\\%%");
    assert.equal(plannerSearchPattern("_"), "%\\_%");
  });

  test("una ricerca vuota non produce nessun pattern", () => {
    for (const vuota of ["", "   ", undefined, null, 7, "@"]) {
      assert.equal(plannerSearchPattern(vuota as unknown), null);
    }
  });

  test("una ricerca lunghissima viene troncata, non rifiutata", () => {
    const pattern = plannerSearchPattern("a".repeat(500));
    assert.ok(pattern && pattern.length <= 84);
  });
});

// ── 2. CURSORE ──────────────────────────────────────────────────────────────

describe("cursore: si legge solo quello che abbiamo scritto noi", () => {
  test("andata e ritorno", () => {
    const cursore = { publishedAt: 1_700_000_000_000, id: "pub-7" };
    assert.deepEqual(decodePlannerGalleryCursor(encodePlannerGalleryCursor(cursore)), cursore);
  });

  test("spazzatura e manomissioni danno null, non pagina uno", () => {
    for (const rotto of [
      "",
      "non-base64",
      Buffer.from("{}").toString("base64url"),
      Buffer.from(JSON.stringify({ publishedAt: 1, id: "" })).toString("base64url"),
      Buffer.from(JSON.stringify({ publishedAt: -1, id: "x" })).toString("base64url"),
      Buffer.from(JSON.stringify({ publishedAt: 1.5, id: "x" })).toString("base64url"),
      Buffer.from(JSON.stringify({ publishedAt: "1", id: "x" })).toString("base64url"),
      Buffer.from(JSON.stringify({ publishedAt: 1, id: "x".repeat(200) })).toString("base64url"),
      undefined,
      42,
    ]) {
      assert.equal(decodePlannerGalleryCursor(rotto as unknown), null, `«${String(rotto)}» doveva essere rifiutato`);
    }
  });
});

describe("paginazione: nessun doppione, nessun buco, anche a parita' di orario", () => {
  test("la misura della pagina e' limitata in tutti e due i sensi", () => {
    assert.equal(plannerCommunityPageSize(undefined), PLANNER_COMMUNITY_PAGE_DEFAULT);
    assert.equal(plannerCommunityPageSize(0), PLANNER_COMMUNITY_PAGE_DEFAULT);
    assert.equal(plannerCommunityPageSize(-5), PLANNER_COMMUNITY_PAGE_DEFAULT);
    assert.equal(plannerCommunityPageSize(1_000), PLANNER_COMMUNITY_PAGE_MAX);
    assert.equal(plannerCommunityPageSize(10), 10);
  });

  test("il cursore nasce dall'ultima riga TENUTA, non dalla riga di sonda", () => {
    const righe = [
      { publishedAt: 30, id: "c" },
      { publishedAt: 20, id: "b" },
      { publishedAt: 10, id: "a" },
    ];
    const pagina = plannerCommunityPage(righe, 2, (riga) => riga);
    assert.deepEqual(pagina.items.map((riga) => riga.id), ["c", "b"]);
    assert.deepEqual(decodePlannerGalleryCursor(pagina.nextCursor), { publishedAt: 20, id: "b" });
  });

  test("l'ultima pagina dichiara la fine", () => {
    assert.equal(plannerCommunityPage([{ publishedAt: 10, id: "a" }], 2, (r) => r).nextCursor, null);
  });

  test("cinque temi con lo STESSO orario si leggono tutti, una volta sola", async () => {
    const righe = [500, 400, 400, 400, 400].map((publishedAt, indice) =>
      scheda({ id: `p${5 - indice}`, publishedAt, title: `Tema ${indice}` }));
    const { gateway } = finta(righe);
    const visti: string[] = [];
    let cursore: string | null = null;
    for (let giro = 0; giro < 10; giro += 1) {
      const query = new URLSearchParams({ limit: "2" });
      if (cursore) query.set("cursor", cursore);
      const risposta = await chiama(gateway, `/gallery?${query}`);
      assert.equal(risposta.status, 200);
      const letto = await corpo(risposta);
      for (const voce of letto.data as { id: string }[]) visti.push(voce.id);
      cursore = (letto.nextCursor as string | null) ?? null;
      if (!cursore) break;
    }
    assert.equal(cursore, null, "la paginazione non si e' chiusa");
    assert.deepEqual(visti, ["p5", "p4", "p3", "p2", "p1"]);
    assert.equal(new Set(visti).size, visti.length, "una scheda e' stata mostrata due volte");
  });
});

// ── 3. RIGHE ILLEGGIBILI: la pagina non mente ───────────────────────────────

describe("righe illeggibili: non svuotano una pagina e non chiudono la strada", () => {
  test("una finestra tutta corrotta viene ricomposta con la successiva", async () => {
    // ⚠️ IL DIFETTO CHIUSO QUI. Prima si tagliava a `limit` e POI si buttavano
    // via le righe illeggibili: tre snapshot corrotti in cima producevano
    // `data: []` — «non c'e' niente» — mentre sotto c'erano due temi validi.
    const righe = [
      scheda({ id: "p5", publishedAt: 500, corrotta: true }),
      scheda({ id: "p4", publishedAt: 400, corrotta: true }),
      scheda({ id: "p3", publishedAt: 300, corrotta: true }),
      scheda({ id: "p2", publishedAt: 200, title: "Valido A" }),
      scheda({ id: "p1", publishedAt: 100, title: "Valido B" }),
    ];
    const { gateway } = finta(righe);
    const letto = await corpo(await chiama(gateway, "/gallery?limit=2"));
    assert.deepEqual((letto.data as { id: string }[]).map((v) => v.id), ["p2", "p1"]);
    assert.equal(letto.skipped, 3, "le righe saltate vanno dichiarate, non nascoste");
    assert.equal(letto.nextCursor, null, "erano le ultime: la fine si dichiara");
  });

  test("se sono TUTTE corrotte la pagina e' vuota ma la strada resta aperta", async () => {
    // Il tetto ferma la scansione; il cursore pero' non diventa `null`, o
    // l'interfaccia non avrebbe piu' modo di andare avanti.
    const righe = Array.from({ length: 40 }, (_, indice) =>
      scheda({ id: `p${String(40 - indice).padStart(2, "0")}`, publishedAt: 1_000 - indice, corrotta: true }));
    const { gateway, registro } = finta(righe);
    const letto = await corpo(await chiama(gateway, "/gallery?limit=2"));
    assert.deepEqual(letto.data, []);
    assert.equal(letto.skipped, 2 * PLANNER_COMMUNITY_REFILL_CAP);
    assert.notEqual(letto.nextCursor, null, "vicolo cieco: nessun modo di proseguire");
    assert.equal(registro.list.length, PLANNER_COMMUNITY_REFILL_CAP, "il tetto non ha fermato la scansione");
  });

  test("il cursore avanza sull'ultima riga CONSUMATA, corrotta compresa", async () => {
    // Saltare una riga non deve voler dire ripresentarla al giro dopo.
    const righe = [
      scheda({ id: "p3", publishedAt: 300, title: "Valido" }),
      scheda({ id: "p2", publishedAt: 200, corrotta: true }),
      scheda({ id: "p1", publishedAt: 100, title: "Ultimo" }),
    ];
    const { gateway, registro } = finta(righe);
    const prima = await corpo(await chiama(gateway, "/gallery?limit=1"));
    assert.deepEqual((prima.data as { id: string }[]).map((v) => v.id), ["p3"]);
    const seconda = await corpo(await chiama(gateway, `/gallery?limit=1&cursor=${prima.nextCursor}`));
    assert.deepEqual((seconda.data as { id: string }[]).map((v) => v.id), ["p1"]);
    assert.equal(seconda.skipped, 1);
    const ultimoCursore = registro.list[registro.list.length - 1].cursor;
    assert.deepEqual(ultimoCursore, { publishedAt: 200, id: "p2" }, "il cursore non e' passato dalla riga saltata");
  });

  test("la raccolta si ferma al tetto anche se il gateway continuerebbe", async () => {
    let chiamate = 0;
    const raccolta = await collectPlannerCommunityPage(
      async () => {
        chiamate += 1;
        return [
          publicazione(scheda({ id: `c${chiamate}a`, publishedAt: 1_000 - chiamate * 2, corrotta: true }), null),
          publicazione(scheda({ id: `c${chiamate}b`, publishedAt: 999 - chiamate * 2, corrotta: true }), null),
        ];
      },
      1,
      null,
      3,
    );
    assert.equal(chiamate, 3);
    assert.equal(raccolta.items.length, 0);
    assert.equal(raccolta.skipped, 3);
    assert.equal(raccolta.capReached, true);
    assert.notEqual(raccolta.nextCursor, null);
  });
});

// ── 4. LA ROTTA: ricerca, stati onesti, errori ─────────────────────────────

describe("rotta galleria: quello che riceve il database e quello che torna", () => {
  test("la ricerca arriva al database gia' piegata e schermata", async () => {
    const { gateway, registro } = finta([]);
    await chiama(gateway, `/gallery?q=${encodeURIComponent("100% Città")}`);
    assert.equal(registro.list[0].pattern, "%100\\% citta%");
    assert.equal(registro.list[0].search, "100% citta");
  });

  test("senza ricerca il pattern e' nullo: nessun filtro finto", async () => {
    const { gateway, registro } = finta([]);
    await chiama(gateway, "/gallery");
    assert.equal(registro.list[0].pattern, null);
    assert.equal(registro.list[0].limit, PLANNER_COMMUNITY_PAGE_DEFAULT);
  });

  test("una galleria vuota e' 200 con elenco vuoto e fine dichiarata", async () => {
    const { gateway } = finta([]);
    const risposta = await chiama(gateway, "/gallery");
    assert.equal(risposta.status, 200);
    const letto = await corpo(risposta);
    assert.deepEqual(letto.data, []);
    assert.equal(letto.nextCursor, null);
    assert.equal(letto.skipped, 0, "vuota per davvero, non per righe saltate");
  });

  test("un cursore manomesso e' 400, non una pagina uno silenziosa", async () => {
    const { gateway, registro } = finta([]);
    const risposta = await chiama(gateway, "/gallery?cursor=non-un-cursore");
    assert.equal(risposta.status, 400);
    assert.equal((await corpo(risposta)).error, "invalid-cursor");
    assert.equal(registro.list.length, 0);
  });

  test("il database giu' e' 503 dichiarato, non un elenco vuoto", async () => {
    const { gateway } = finta([], { guasto: "list" });
    const risposta = await chiama(gateway, "/gallery");
    assert.equal(risposta.status, 503);
    assert.equal((await corpo(risposta)).error, "unavailable");
  });

  test("la misura della pagina resta limitata anche se la chiede il client", async () => {
    const { gateway, registro } = finta([]);
    await chiama(gateway, "/gallery?limit=9999");
    assert.equal(registro.list[0].limit, PLANNER_COMMUNITY_PAGE_MAX);
  });

  test("il filtro sopravvive al cursore", async () => {
    const { gateway, registro } = finta([]);
    const cursore = encodePlannerGalleryCursor({ publishedAt: 400, id: "p2" });
    await chiama(gateway, `/gallery?q=botanico&cursor=${cursore}`);
    assert.equal(registro.list[0].pattern, "%botanico%");
    assert.deepEqual(registro.list[0].cursor, { publishedAt: 400, id: "p2" });
  });

  test("descrizione e licenza dichiarata escono nella scheda", async () => {
    const { gateway } = finta([
      scheda({ id: "p1", description: "Verde, righe larghe.", license: "remix-attribuzione" }),
    ]);
    const carta = ((await corpo(await chiama(gateway, "/gallery"))).data as Record<string, unknown>[])[0];
    assert.equal(carta.description, "Verde, righe larghe.");
    assert.equal(carta.license, "remix-attribuzione");
  });

  test("una licenza sconosciuta non diventa un permesso", async () => {
    const { gateway } = finta([scheda({ id: "p1", license: "uso-commerciale-libero" })]);
    const carta = ((await corpo(await chiama(gateway, "/gallery"))).data as Record<string, unknown>[])[0];
    assert.equal(carta.license, "non-dichiarata");
  });
});

// ── 5. AUTORI ──────────────────────────────────────────────────────────────

describe("autore: visibile, collegabile, e mai piu' di quello", () => {
  test("con handle si ottiene il collegamento al profilo vero", () => {
    const autore = plannerCommunityAuthor({ authorId: "u1", authorName: "Ada Lovelace", authorHandle: "ada" });
    assert.deepEqual(autore, { id: "u1", name: "Ada Lovelace", handle: "ada", profileHref: "/u/ada" });
  });

  test("senza handle non si inventa un collegamento", () => {
    assert.equal(plannerCommunityAuthor({ authorId: "u1", authorName: "Ada", authorHandle: null }).profileHref, null);
  });

  test("senza nome il campo resta nullo: l'etichetta la sceglie l'interfaccia", () => {
    assert.equal(plannerCommunityAuthor({ authorId: "u1", authorName: "   ", authorHandle: null }).name, null);
  });

  test("un handle che non e' un handle non diventa un percorso", () => {
    const autore = plannerCommunityAuthor({ authorId: "u1", authorName: "Ada", authorHandle: "ada bianchi/../admin" });
    assert.equal(autore.profileHref, null);
    assert.equal(autore.handle, null);
  });

  test("nessun campo estraneo passa: l'email non esce mai", () => {
    // ⚠️ Niente cast: `Object.assign` produce un'intersezione, quindi i campi
    // canonici restano controllati da `tsc` mentre quelli estranei viaggiano.
    const canonici: Parameters<typeof plannerCommunityAuthor>[0] = {
      authorId: "u1",
      authorName: "Ada",
      authorHandle: "ada",
    };
    const autore = plannerCommunityAuthor(
      Object.assign({}, canonici, { email: "ada@example.com", password: "riservata" }),
    );
    const serializzato = JSON.stringify(autore);
    assert.ok(!serializzato.includes("ada@example.com"), serializzato);
    assert.ok(!serializzato.includes("riservata"), serializzato);
  });

  test("la scheda pubblica porta l'autore, non solo il suo id", async () => {
    const { gateway } = finta([scheda({ id: "p1" })]);
    const carta = ((await corpo(await chiama(gateway, "/gallery"))).data as { author: { name: string; profileHref: string } }[])[0];
    assert.equal(carta.author.name, "Ada");
    assert.equal(carta.author.profileHref, "/u/ada");
  });

  test("un autore senza nome ne' handle non rompe la scheda", async () => {
    const { gateway } = finta([scheda({ id: "p1", authorName: null, authorHandle: null })]);
    const risposta = await chiama(gateway, "/gallery");
    assert.equal(risposta.status, 200);
    const carta = ((await corpo(risposta)).data as { author: { name: null; profileHref: null } }[])[0];
    assert.equal(carta.author.name, null);
    assert.equal(carta.author.profileHref, null);
  });
});

// ── 6. PREFERITI ───────────────────────────────────────────────────────────

describe("preferiti: solo chi e' entrato, e solo sul proprio", () => {
  test("senza sessione e' 401 e il database non viene toccato", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/favorite", { method: "POST" });
    assert.equal(risposta.status, 401);
    assert.equal(registro.favorite.length, 0);
  });

  test("mettere e togliere passano l'identita' di CHI PREME", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const cookie = await cookieDiSessione("lettore-fav");
    const messo = await chiama(gateway, "/gallery/p1/favorite", { method: "POST", headers: { cookie } });
    assert.equal(messo.status, 200);
    assert.deepEqual(await corpo(messo), { ok: true, favorited: true, favoriteCount: 1 });
    const tolto = await chiama(gateway, "/gallery/p1/favorite", { method: "DELETE", headers: { cookie } });
    assert.deepEqual(await corpo(tolto), { ok: true, favorited: false, favoriteCount: 0 });
    assert.deepEqual(registro.favorite.map((v) => [v.userId, v.favorite]), [
      ["lettore-fav", true],
      ["lettore-fav", false],
    ]);
  });

  test("una pubblicazione ritirata o inesistente e' 404", async () => {
    const { gateway } = finta([scheda({ id: "p1", withdrawn: true })]);
    const cookie = await cookieDiSessione("lettore-fav-2");
    for (const bersaglio of ["p1", "mai-esistita"]) {
      const risposta = await chiama(gateway, `/gallery/${bersaglio}/favorite`, { method: "POST", headers: { cookie } });
      assert.equal(risposta.status, 404, `${bersaglio} doveva essere 404`);
    }
  });

  test("la galleria dice a chi guarda se e' gia' fra i suoi preferiti", async () => {
    const { gateway } = finta([scheda({ id: "p1", favoritedBy: ["lettore-fav-3"] })]);
    const mia = ((await corpo(await chiama(gateway, "/gallery", {
      headers: { cookie: await cookieDiSessione("lettore-fav-3") },
    }))).data as { favorited: boolean; favoriteCount: number }[])[0];
    assert.equal(mia.favorited, true);
    assert.equal(mia.favoriteCount, 1);
    const anonima = ((await corpo(await chiama(gateway, "/gallery"))).data as { favorited: boolean; favoriteCount: number }[])[0];
    assert.equal(anonima.favorited, false, "senza sessione non si eredita il preferito di un altro");
    assert.equal(anonima.favoriteCount, 1, "il totale invece si vede sempre");
  });

  test("il database giu' e' 503, non un cuore che finge", async () => {
    const { gateway } = finta([scheda({ id: "p1" })], { guasto: "favorite" });
    const risposta = await chiama(gateway, "/gallery/p1/favorite", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("lettore-fav-4") },
    });
    assert.equal(risposta.status, 503);
  });
});

// ── 7. SEGNALAZIONE ────────────────────────────────────────────────────────

describe("segnalazione: persiste, e' idempotente, e non parla con chi non e' entrato", () => {
  test("senza sessione e' 401 e il database non viene toccato", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason: "spam" }),
    });
    assert.equal(risposta.status, 401);
    assert.equal(registro.report.length, 0);
  });

  test("una pubblicazione inesistente o ritirata e' 404", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1", withdrawn: true })]);
    const cookie = await cookieDiSessione("lettore-125-a");
    for (const bersaglio of ["p1", "mai-esistita"]) {
      const risposta = await chiama(gateway, `/gallery/${bersaglio}/report`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ reason: "spam" }),
      });
      assert.equal(risposta.status, 404, `${bersaglio} doveva essere 404`);
    }
    assert.equal(registro.report.length, 0);
  });

  test("una segnalazione valida viene registrata con motivo e autore", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const cookie = await cookieDiSessione("lettore-125-b");
    const risposta = await chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ reason: "copyright", details: "e' mio" }),
    });
    assert.equal(risposta.status, 200);
    assert.equal((await corpo(risposta)).reported, true);
    assert.deepEqual(
      {
        publicationId: registro.report[0].publicationId,
        reporterId: registro.report[0].reporterId,
        reason: registro.report[0].reason,
      },
      { publicationId: "p1", reporterId: "lettore-125-b", reason: "copyright" },
    );
  });

  test("segnalare due volte non moltiplica le pratiche", async () => {
    const { gateway } = finta([scheda({ id: "p1" })]);
    const cookie = await cookieDiSessione("lettore-125-c");
    const invia = () => chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ reason: "spam" }),
    });
    assert.equal((await invia()).status, 200);
    assert.equal((await corpo(await invia())).duplicate, true);
  });

  test("un motivo inventato e' 400", async () => {
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("lettore-125-d"), "content-type": "application/json" },
      body: JSON.stringify({ reason: "non-mi-piace" }),
    });
    assert.equal(risposta.status, 400);
    assert.equal(registro.report.length, 0);
  });

  test("il database giu' durante la scrittura e' 503, non un falso «fatto»", async () => {
    const { gateway } = finta([scheda({ id: "p1" })], { guasto: "report" });
    const risposta = await chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("lettore-125-e"), "content-type": "application/json" },
      body: JSON.stringify({ reason: "spam" }),
    });
    assert.equal(risposta.status, 503);
  });

  test("il tetto delle segnalazioni e' quello sociale gia' in uso", async () => {
    const utente = "lettore-125-tetto";
    for (let giro = 0; giro < 500; giro += 1) {
      if (!(await consumeSocialMutation("report", utente)).allowed) break;
    }
    const { gateway } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/report", {
      method: "POST",
      headers: { cookie: await cookieDiSessione(utente), "content-type": "application/json" },
      body: JSON.stringify({ reason: "spam" }),
    });
    assert.equal(risposta.status, 429);
  });
});

// ── 8. MODERAZIONE ─────────────────────────────────────────────────────────

describe("moderazione: solo chi puo', e in un colpo solo", () => {
  const conChiave = { "x-admin-key": CHIAVE_ADMIN, "content-type": "application/json" };
  // Il mondo di oggi (voce 157, 17/8): un superuser esiste, ed e' l'unico che
  // modera. E' lo stato in cui gira il prodotto vero, quindi e' il caso base.
  const daSuperuser = guardiaDi({ "super-1": "superuser" }, true);
  // Prima accensione, trono ancora vuoto: e' l'unica finestra in cui la chiave
  // d'avvio apre, e serve perche' a database vergine nessun superuser esiste.
  const alPrimoAvvio = guardiaDi({}, false);

  test("senza sessione ne' chiave e' 401 e non ritira niente", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, daSuperuser);
    assert.equal(risposta.status, 401);
    assert.equal(registro.moderate.length, 0);
  });

  test("una sessione qualunque non basta: serve il ruolo", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("u1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, guardiaDi({ "u1": "user" }, true));
    // ⚠️ L'autore stesso NON e' un moderatore: ritira dalla propria scheda,
    // con la rotta che controlla la revisione.
    assert.equal(risposta.status, 401);
    assert.equal(registro.moderate.length, 0);
  });

  test("157: anche il ruolo admin modera (corretto da Marco il 17/8)", async () => {
    // Questa prova codificava il «solo superuser», e Marco l'ha corretta il
    // 17/8: «157 entrambi» — admin e superuser. L'admin moderare e' la
    // decisione, non il difetto: si chiede 200 e la traccia scritta.
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("admin-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, guardiaDi({ "admin-1": "admin" }, true));
    assert.equal(risposta.status, 200);
    assert.equal(registro.moderate.length, 1);
  });

  test("157: con un superuser gia' insediato la chiave d'avvio non modera piu'", async () => {
    // La chiave e' un bootstrap, non una scorciatoia permanente.
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: conChiave,
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, daSuperuser);
    assert.equal(risposta.status, 401);
    assert.equal(registro.moderate.length, 0);
  });

  test("con la sessione del superuser il ritiro avviene in UNA chiamata sola", async () => {
    // ⚠️ Stato e registro non sono piu' due passi: erano due, e un registro non
    // scritto lasciava una scheda ritirata senza traccia.
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("super-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, daSuperuser);
    assert.equal(risposta.status, 200);
    assert.equal(registro.moderate.length, 1);
    assert.equal(registro.moderate[0].withdrawn, true);
    assert.equal(registro.moderate[0].reason, "copyright");
    assert.equal(registro.moderate[0].actorId, "super-1", "il registro nomina la persona che ha agito");
  });

  test("alla prima accensione la chiave d'avvio modera, e si registra come tale", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: conChiave,
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, alPrimoAvvio);
    assert.equal(risposta.status, 200);
    assert.equal(registro.moderate.length, 1);
    assert.equal(registro.moderate[0].actorId, "admin-key", "l'azione con la chiave si registra come tale");
  });

  test("dopo il ritiro la scheda sparisce dalla galleria pubblica", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway } = finta([scheda({ id: "p1" })]);
    await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("super-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, daSuperuser);
    assert.deepEqual((await corpo(await chiama(gateway, "/gallery"))).data, []);
  });

  test("un falso allarme si puo' rimettere", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1", withdrawn: true })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("super-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "restore", reason: "falso allarme" }),
    }, daSuperuser);
    assert.equal(risposta.status, 200);
    assert.equal(registro.moderate[0].withdrawn, false);
  });

  test("ripetere l'azione lo dichiara: «changed» resta falso", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway } = finta([scheda({ id: "p1" })]);
    const cookie = await cookieDiSessione("super-1");
    const invia = () => chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "copyright" }),
    }, daSuperuser);
    assert.equal(((await corpo(await invia())).data as { changed: boolean }).changed, true);
    assert.equal(((await corpo(await invia())).data as { changed: boolean }).changed, false);
  });

  test("una pubblicazione che non esiste e' 404", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway } = finta([]);
    const risposta = await chiama(gateway, "/gallery/mai-esistita/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("super-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "x" }),
    }, daSuperuser);
    assert.equal(risposta.status, 404);
  });

  test("un'azione inventata e' 400", async () => {
    process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;
    const { gateway, registro } = finta([scheda({ id: "p1" })]);
    const risposta = await chiama(gateway, "/gallery/p1/moderate", {
      method: "POST",
      headers: { cookie: await cookieDiSessione("super-1"), "content-type": "application/json" },
      body: JSON.stringify({ action: "cancella-tutto", reason: "x" }),
    }, daSuperuser);
    assert.equal(risposta.status, 400);
    assert.equal(registro.moderate.length, 0);
  });
});

// ── 9. QUELLO CHE NON DEVE CAMBIARE ────────────────────────────────────────

describe("le superfici gia' esistenti restano dove sono", () => {
  test("POST /gallery/:id/copy resta la rotta della copia, non un 404", async () => {
    // La copia vive ancora in `planner-styles.ts` perche' tocca quote e
    // transazioni. Se il montaggio della community le passasse davanti, la
    // risposta sarebbe 404: qui si misura che arriva alla sua guardia.
    const applicazioneVera = new Hono()
      .use(
        "*",
        initAuthConfig(() => ({
          secret: SEGRETO,
          providers: [],
          session: { strategy: "jwt" as const },
        })),
      )
      .route("/planner-styles", plannerStylesApp);
    const risposta = await applicazioneVera.request("/planner-styles/gallery/p1/copy", {
      method: "POST",
      headers: { host: "localhost", "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(risposta.status, 401, "la copia deve chiedere la sessione, non sparire");
  });
});
