import assert from "node:assert/strict";
import test, { afterEach, describe } from "node:test";

import { createPlannerCustomStyle } from "@/features/planner/planner-style";
import {
  PlannerStyleApiError,
  plannerStyleApi,
} from "@/features/planner/planner-style-api";

// ─────────────────────────────────────────────────────────────────────────────
// IL CLIENT DELLA COMMUNITY (voce 125)
//
// ── PERCHE' QUESTO FILE ESISTE ──
// Il difetto che la voce 125 nomina — «il client perde l'autore» — NON era nel
// server: `GET /gallery` spediva gia' `authorName`, e `normalizePublication`
// semplicemente non aveva quel campo. Un difetto che vive nel normalizzatore si
// vede solo esercitando il normalizzatore, cioe' chiamando il client vero con
// una risposta finta. `fetch` e' l'unica cosa sostituita.
//
// ── E LA PARTE CHE NON E' SOLO ATTRIBUZIONE ──
// L'autore compare in una scheda che il lettore legge come «di questa
// persona»: se il collegamento arrivasse dalla risposta cosi' com'e', una
// risposta manomessa potrebbe portarlo fuori dal sito con l'aria di essere un
// profilo. Percio' `profileHref` si ACCETTA solo se e' esattamente quello che
// l'handle produce — e le prove qui sotto lo pretendono.
// ─────────────────────────────────────────────────────────────────────────────

const stileFinto = (id: string, nome: string) =>
  JSON.parse(JSON.stringify(createPlannerCustomStyle("studio", "botanical", nome, id))) as unknown;

const scheda = (opzioni: {
  id?: string;
  author?: unknown;
  authorId?: string;
} = {}) => {
  const id = opzioni.id ?? "pub-1";
  return {
    id,
    sourceStyleId: `style-${id}`,
    authorId: opzioni.authorId ?? "u1",
    author: opzioni.author,
    title: "Botanico",
    description: "Un tema",
    style: stileFinto(`style-${id}`, "Botanico"),
    snapshotRevision: 1,
    revision: 1,
    copyCount: 3,
    publishedAt: "2026-08-01T10:00:00.000Z",
    updatedAt: "2026-08-01T10:00:00.000Z",
  };
};

interface Chiamata {
  url: string;
  method: string;
  body: unknown;
}

const fetchOriginale = globalThis.fetch;
let chiamate: Chiamata[] = [];

const rispondi = (corpo: unknown, status = 200) => {
  chiamate = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    chiamate.push({
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    });
    return new Response(JSON.stringify(corpo), {
      status,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
};

afterEach(() => {
  globalThis.fetch = fetchOriginale;
});

// ── L'AUTORE ────────────────────────────────────────────────────────────────

describe("il client non perde piu' l'autore", () => {
  test("nome, handle e collegamento arrivano fino alla scheda", async () => {
    rispondi({
      data: [scheda({ author: { id: "u1", name: "Ada Lovelace", handle: "ada", profileHref: "/u/ada" } })],
      nextCursor: null,
    });
    const esito = await plannerStyleApi.listCommunity();
    assert.equal(esito.data.length, 1);
    assert.deepEqual(esito.data[0].author, {
      id: "u1",
      name: "Ada Lovelace",
      handle: "ada",
      profileHref: "/u/ada",
    });
  });

  test("un collegamento ASSOLUTO viene rifiutato, il nome resta", async () => {
    // ⚠️ Il controllo che conta. Senza, la riga «di Ada» porterebbe fuori dal
    // sito con l'aria di un profilo.
    rispondi({
      data: [scheda({
        author: { id: "u1", name: "Ada", handle: "ada", profileHref: "https://esempio.invalid/u/ada" },
      })],
      nextCursor: null,
    });
    const esito = await plannerStyleApi.listCommunity();
    assert.equal(esito.data[0].author.profileHref, null);
    assert.equal(esito.data[0].author.name, "Ada");
  });

  test("un collegamento che non corrisponde all'handle viene rifiutato", async () => {
    rispondi({
      data: [scheda({ author: { id: "u1", name: "Ada", handle: "ada", profileHref: "/u/admin" } })],
      nextCursor: null,
    });
    assert.equal((await plannerStyleApi.listCommunity()).data[0].author.profileHref, null);
  });

  test("senza autore nella risposta la scheda resta valida e onesta", async () => {
    rispondi({ data: [scheda({ author: undefined, authorId: "u9" })], nextCursor: null });
    const autore = (await plannerStyleApi.listCommunity()).data[0].author;
    assert.deepEqual(autore, { id: "u9", name: null, handle: null, profileHref: null });
  });

  test("un nome fatto di soli spazi vale come assente", async () => {
    rispondi({ data: [scheda({ author: { id: "u1", name: "   ", handle: null } })], nextCursor: null });
    assert.equal((await plannerStyleApi.listCommunity()).data[0].author.name, null);
  });
});

// ── IL CURSORE ──────────────────────────────────────────────────────────────

describe("il client pagina a cursore", () => {
  test("senza opzioni non manda parametri inutili", async () => {
    rispondi({ data: [], nextCursor: null });
    await plannerStyleApi.listCommunity();
    assert.equal(chiamate[0].url, "/api/planner-styles/gallery");
  });

  test("ricerca e cursore finiscono nella richiesta", async () => {
    rispondi({ data: [], nextCursor: null });
    await plannerStyleApi.listCommunity({ query: "  botanico  ", cursor: "abc", limit: 12 });
    const url = new URL(chiamate[0].url, "https://locale.invalid");
    assert.equal(url.searchParams.get("q"), "botanico");
    assert.equal(url.searchParams.get("cursor"), "abc");
    assert.equal(url.searchParams.get("limit"), "12");
  });

  test("una ricerca di soli spazi non diventa un filtro", async () => {
    rispondi({ data: [], nextCursor: null });
    await plannerStyleApi.listCommunity({ query: "   " });
    assert.equal(new URL(chiamate[0].url, "https://locale.invalid").searchParams.has("q"), false);
  });

  test("il cursore successivo si legge solo se e' una stringa vera", async () => {
    rispondi({ data: [], nextCursor: "eyJ4IjoxfQ" });
    assert.equal((await plannerStyleApi.listCommunity()).nextCursor, "eyJ4IjoxfQ");
    for (const spazzatura of [null, 7, "", { a: 1 }]) {
      rispondi({ data: [], nextCursor: spazzatura });
      assert.equal(
        (await plannerStyleApi.listCommunity()).nextCursor,
        null,
        `nextCursor «${String(spazzatura)}» doveva diventare null`,
      );
    }
  });

  test("un cursore rifiutato dal server diventa un codice leggibile", async () => {
    rispondi({ error: "invalid-cursor" }, 400);
    await assert.rejects(
      () => plannerStyleApi.listCommunity({ cursor: "rotto" }),
      (errore: unknown) =>
        errore instanceof PlannerStyleApiError && errore.code === "invalid-cursor",
    );
  });
});

// ── LA SEGNALAZIONE ─────────────────────────────────────────────────────────

describe("segnalare dal client", () => {
  test("manda motivo e dettagli sulla rotta della pubblicazione", async () => {
    rispondi({ ok: true, reported: true, duplicate: false });
    const esito = await plannerStyleApi.reportCommunity("pub 1", "copyright", "  e' mio  ");
    assert.equal(chiamate[0].url, "/api/planner-styles/gallery/pub%201/report");
    assert.equal(chiamate[0].method, "POST");
    assert.deepEqual(chiamate[0].body, { reason: "copyright", details: "e' mio" });
    assert.equal(esito.duplicate, false);
  });

  test("senza dettagli non si spedisce un campo vuoto", async () => {
    rispondi({ ok: true, reported: true, duplicate: true });
    const esito = await plannerStyleApi.reportCommunity("pub-1", "spam", "   ");
    assert.deepEqual(chiamate[0].body, { reason: "spam" });
    assert.equal(esito.duplicate, true);
  });

  test("il tetto del server diventa «rate-limit», non un errore generico", async () => {
    // Serve a distinguere «riprova domani» da «non ha funzionato»: sono due
    // messaggi diversi e l'interfaccia li dice diversi.
    rispondi({ error: "rate-limit", retryAfter: 120 }, 429);
    await assert.rejects(
      () => plannerStyleApi.reportCommunity("pub-1", "spam"),
      (errore: unknown) =>
        errore instanceof PlannerStyleApiError && errore.code === "rate-limit",
    );
  });

  test("una pubblicazione sparita diventa «not-found»", async () => {
    rispondi({ error: "not-found" }, 404);
    await assert.rejects(
      () => plannerStyleApi.reportCommunity("pub-1", "spam"),
      (errore: unknown) =>
        errore instanceof PlannerStyleApiError && errore.code === "not-found",
    );
  });
});

// ── LICENZA, DESCRIZIONE, PREFERITI ─────────────────────────────────────────

describe("licenza dichiarata e descrizione arrivano fino alla scheda", () => {
  test("si leggono dalla risposta", async () => {
    rispondi({
      data: [{ ...scheda(), description: "Verde, righe larghe.", license: "remix-attribuzione" }],
      nextCursor: null,
    });
    const carta = (await plannerStyleApi.listCommunity()).data[0];
    assert.equal(carta.description, "Verde, righe larghe.");
    assert.equal(carta.license, "remix-attribuzione");
  });

  test("una licenza che non conosciamo NON diventa un permesso", async () => {
    // ⚠️ Il valore arriva dalla rete: se il client si fidasse, una risposta
    // manomessa potrebbe far comparire sulla scheda un uso commerciale che il
    // prodotto non offre e che nessun legale ha approvato.
    for (const inventata of ["uso-commerciale-libero", "", null, 7, { a: 1 }]) {
      rispondi({ data: [{ ...scheda(), license: inventata }], nextCursor: null });
      assert.equal(
        (await plannerStyleApi.listCommunity()).data[0].license,
        "non-dichiarata",
        `«${String(inventata)}» doveva tornare al silenzio dichiarato`,
      );
    }
  });

  test("senza descrizione il campo resta vuoto, non «undefined»", async () => {
    rispondi({ data: [{ ...scheda(), description: null }], nextCursor: null });
    assert.equal((await plannerStyleApi.listCommunity()).data[0].description, "");
  });

  test("il numero di schede saltate si legge, e senza di esso vale zero", async () => {
    rispondi({ data: [], nextCursor: "abc", skipped: 24 });
    assert.equal((await plannerStyleApi.listCommunity()).skipped, 24);
    rispondi({ data: [], nextCursor: null });
    assert.equal((await plannerStyleApi.listCommunity()).skipped, 0);
    rispondi({ data: [], nextCursor: null, skipped: "molte" });
    assert.equal((await plannerStyleApi.listCommunity()).skipped, 0, "un valore non numerico non diventa un conteggio");
  });

  test("preferito e totale arrivano dalla risposta, con ripiego prudente", async () => {
    rispondi({ data: [{ ...scheda(), favorited: true, favoriteCount: 7 }], nextCursor: null });
    const carta = (await plannerStyleApi.listCommunity()).data[0];
    assert.equal(carta.favorited, true);
    assert.equal(carta.favoriteCount, 7);
    // Senza i campi: mai «preferito» per difetto.
    rispondi({ data: [scheda()], nextCursor: null });
    const nuda = (await plannerStyleApi.listCommunity()).data[0];
    assert.equal(nuda.favorited, false);
    assert.equal(nuda.favoriteCount, 0);
  });

  test("«favorited» accetta solo il vero booleano", async () => {
    // Una stringa "false" e' vera in JavaScript: il controllo deve essere
    // sull'identita', non sulla verita' approssimata.
    for (const finto of ["true", "false", 1, {}]) {
      rispondi({ data: [{ ...scheda(), favorited: finto }], nextCursor: null });
      assert.equal((await plannerStyleApi.listCommunity()).data[0].favorited, false, String(finto));
    }
  });
});

describe("mettere e togliere un preferito", () => {
  test("POST per mettere, DELETE per togliere, sulla rotta della scheda", async () => {
    rispondi({ ok: true, favorited: true, favoriteCount: 3 });
    const messo = await plannerStyleApi.favoriteCommunity("pub 1", true);
    assert.equal(chiamate[0].url, "/api/planner-styles/gallery/pub%201/favorite");
    assert.equal(chiamate[0].method, "POST");
    assert.deepEqual(messo, { favorited: true, favoriteCount: 3 });

    rispondi({ ok: true, favorited: false, favoriteCount: 2 });
    const tolto = await plannerStyleApi.favoriteCommunity("pub-1", false);
    assert.equal(chiamate[0].method, "DELETE");
    assert.deepEqual(tolto, { favorited: false, favoriteCount: 2 });
  });

  test("una scheda sparita diventa «not-found», non un cuore che finge", async () => {
    rispondi({ error: "not-found" }, 404);
    await assert.rejects(
      () => plannerStyleApi.favoriteCommunity("pub-1", true),
      (errore: unknown) => errore instanceof PlannerStyleApiError && errore.code === "not-found",
    );
  });

  test("senza sessione il codice e' «unauthorized»", async () => {
    rispondi({ error: "Unauthorized" }, 401);
    await assert.rejects(
      () => plannerStyleApi.favoriteCommunity("pub-1", true),
      (errore: unknown) => errore instanceof PlannerStyleApiError && errore.code === "unauthorized",
    );
  });
});

describe("pubblicare porta descrizione e uso dichiarato al server", () => {
  test("i due campi viaggiano nel corpo, insieme alla revisione attesa", async () => {
    rispondi({ data: { ...scheda(), description: "Verde", license: "uso-personale" } });
    await plannerStyleApi.publish("style-1", 3, "Botanico", "Verde", "uso-personale");
    assert.equal(chiamate[0].url, "/api/planner-styles/style-1/publish");
    assert.deepEqual(chiamate[0].body, {
      expectedRevision: 3,
      title: "Botanico",
      description: "Verde",
      license: "uso-personale",
    });
  });

  test("una descrizione azzerata viaggia come null, non sparisce", async () => {
    // ⚠️ Togliere il campo invece di mandarlo `null` lascerebbe sul server la
    // descrizione precedente: cancellarla non funzionerebbe mai.
    rispondi({ data: scheda() });
    await plannerStyleApi.publish("style-1", 2, "Botanico", null, "non-dichiarata");
    assert.equal((chiamate[0].body as { description: unknown }).description, null);
  });
});
