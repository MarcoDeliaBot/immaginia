import assert from "node:assert/strict";
import test, { after, before, beforeEach, describe } from "node:test";
import { sql } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";

import { createPlannerCustomStyle } from "@/features/planner/planner-style";
import { plannerSearchPattern } from "@/lib/server/planner-community";
import { createPlannerCommunityDbGateway } from "@/lib/server/planner-community-db";

import {
  apriBanco,
  chiudiBanco,
  guarda,
  iniettaGuasto,
  portePerIlBanco,
  preparaSchema,
  svuota,
} from "./banco-community-125";

// ─────────────────────────────────────────────────────────────────────────────
// LE PROPRIETA' CHE SI PROVANO SOLTANTO CON UN DATABASE VERO (voce 125)
//
// Tutto cio' che si poteva misurare senza Postgres sta in `tests/`. Qui restano
// le tre domande che una finta non puo' rispondere:
//   · un errore a meta' lascia dietro qualcosa?
//   · un secondo tentativo ripara o raddoppia?
//   · la ricerca trova davvero la riga che l'utente vede?
// Il guasto si INIETTA su una istruzione precisa e poi si va a GUARDARE le
// righe con una connessione pulita: e' la differenza fra provare l'atomicita'
// e provare l'ordine in cui abbiamo scritto le chiamate.
//
// Limiti dichiarati: vedi l'intestazione di `banco-community-125.ts`. In breve
// — driver di produzione e Postgres veri, ma NON lo store Neon, e lo schema e'
// una copia del DDL delle migrazioni.
// ─────────────────────────────────────────────────────────────────────────────

let banco: NeonDatabase<Record<string, never>>;
const gateway = () => createPlannerCommunityDbGateway(portePerIlBanco(banco));

const stileJson = (id: string, nome: string) => {
  const stile = createPlannerCustomStyle("studio", "botanical", nome, id);
  return JSON.stringify({ ...stile, revision: 1, createdAt: 1_700_000_000_000, updatedAt: 1_700_000_000_000 });
};

const seminaAutore = async (id: string, nome: string | null, handle: string | null) => {
  await banco.execute(sql`
    INSERT INTO "user" ("id", "name", "email", "handle")
    VALUES (${id}, ${nome}, ${`${id}@esempio.invalid`}, ${handle})
  `);
};

const seminaTema = async (opzioni: {
  id: string;
  autore: string;
  titolo: string;
  descrizione?: string | null;
  licenza?: string;
  pubblicatoIl?: string;
}) => {
  const styleId = `style-${opzioni.id}`;
  await banco.execute(sql`
    INSERT INTO "planner_style" ("id", "userId", "name", "revision", "style")
    VALUES (${styleId}, ${opzioni.autore}, ${opzioni.titolo}, 1, ${stileJson(styleId, opzioni.titolo)})
  `);
  await banco.execute(sql`
    INSERT INTO "planner_style_publication"
      ("id", "sourceStyleId", "authorId", "title", "description", "license",
       "style", "snapshotRevision", "revision", "copyCount", "favoriteCount", "publishedAt")
    VALUES (${opzioni.id}, ${styleId}, ${opzioni.autore}, ${opzioni.titolo},
            ${opzioni.descrizione ?? null}, ${opzioni.licenza ?? "non-dichiarata"},
            ${stileJson(styleId, opzioni.titolo)}, 1, 1, 0, 0,
            ${opzioni.pubblicatoIl ?? "2026-08-01T10:00:00Z"})
  `);
};

const conta = async (tabella: string) => {
  const righe = await guarda<{ n: number }>(
    banco,
    sql`SELECT count(*)::int AS n FROM ${sql.raw(`"${tabella}"`)}`,
  );
  return righe[0]?.n ?? 0;
};

before(async () => {
  banco = await apriBanco();
  await preparaSchema(banco);
});

beforeEach(async () => {
  iniettaGuasto(null);
  await svuota(banco);
});

after(async () => {
  iniettaGuasto(null);
  await chiudiBanco();
});

// ── 1. SEGNALAZIONE: ATOMICA E RIPARABILE ───────────────────────────────────

describe("segnalazione: o tutte e tre le scritture, o nessuna", () => {
  const segnala = (reporter: string) =>
    gateway().addReport({
      publicationId: "pub-1",
      reporterId: reporter,
      reason: "spam",
      details: null,
      authorId: "autore",
      title: "Botanico",
    });

  beforeEach(async () => {
    await seminaAutore("autore", "Ada", "ada");
    await seminaAutore("lettore", "Bea", "bea");
    await seminaTema({ id: "pub-1", autore: "autore", titolo: "Botanico" });
  });

  test("se cade l'apertura della pratica, NON resta una segnalazione orfana", async () => {
    // ⚠️ Il difetto vero: senza transazione la riga di `social_report` e' gia'
    // committata quando la pratica fallisce. Da quel momento l'indice unico
    // trasforma ogni ritentativo in «duplicato» e la moderazione non vede piu'
    // niente — per sempre, e in silenzio.
    iniettaGuasto(2);
    await assert.rejects(() => segnala("lettore"), /guasto-iniettato/);
    iniettaGuasto(null);
    assert.equal(await conta("social_report"), 0, "la segnalazione e' rimasta orfana");
    assert.equal(await conta("ticket"), 0);
    assert.equal(await conta("ticket_message"), 0);
  });

  test("dopo il guasto, un secondo tentativo riesce per intero", async () => {
    iniettaGuasto(2);
    await assert.rejects(() => segnala("lettore"));
    iniettaGuasto(null);
    assert.equal(await segnala("lettore"), "created");
    assert.equal(await conta("social_report"), 1);
    assert.equal(await conta("ticket"), 1);
    assert.equal(await conta("ticket_message"), 1);
  });

  test("una segnalazione senza pratica viene RIPARATA, non liquidata come duplicato", async () => {
    // Lo stato che il difetto ha gia' potuto produrre in produzione: la riga
    // c'e', la pratica no. Ritentare deve aprire la pratica mancante.
    await banco.execute(sql`
      INSERT INTO "social_report" ("id", "reporterId", "targetType", "targetId", "reason")
      VALUES ('vecchia', 'lettore', 'planner-style', 'pub-1', 'spam')
    `);
    assert.equal(await segnala("lettore"), "duplicate");
    assert.equal(await conta("social_report"), 1, "non si duplica la segnalazione");
    assert.equal(await conta("ticket"), 1, "la pratica mancante non e' stata aperta");
  });

  test("due persone diverse alimentano UNA sola pratica", async () => {
    await seminaAutore("terzo", "Cesare", "cesare");
    assert.equal(await segnala("lettore"), "created");
    assert.equal(await segnala("terzo"), "created");
    assert.equal(await conta("social_report"), 2);
    assert.equal(await conta("ticket"), 1, "l'indice unico su sorgente e riferimento tiene una pratica sola");
    assert.equal(await conta("ticket_message"), 2, "ogni segnalazione lascia il suo messaggio");
  });

  test("la stessa persona due volte non apre niente di nuovo", async () => {
    assert.equal(await segnala("lettore"), "created");
    assert.equal(await segnala("lettore"), "duplicate");
    assert.equal(await conta("social_report"), 1);
    assert.equal(await conta("ticket"), 1);
    assert.equal(await conta("ticket_message"), 1);
  });
});

// ── 2. MODERAZIONE: STATO E REGISTRO NELLA STESSA TRANSAZIONE ───────────────

describe("moderazione: lo stato cambia solo se resta scritto", () => {
  beforeEach(async () => {
    await seminaAutore("autore", "Ada", "ada");
    await seminaTema({ id: "pub-1", autore: "autore", titolo: "Botanico" });
  });

  const modera = (withdrawn: boolean, attore = "admin-1") =>
    gateway().moderate({
      publicationId: "pub-1",
      withdrawn,
      actorId: attore,
      action: withdrawn ? "withdraw" : "restore",
      reason: "copyright",
    });

  const pubblicazione = async () =>
    (await guarda<{ revision: number; withdrawnAt: string | null }>(
      banco,
      sql`SELECT "revision", "withdrawnAt" FROM "planner_style_publication" WHERE "id" = 'pub-1'`,
    ))[0];

  test("un ritiro riuscito lascia SEMPRE una riga di registro", async () => {
    // ⚠️ Prima l'audit passava da `logActivity`, che si mangia ogni errore:
    // l'API rispondeva «fatto» mentre il registro restava vuoto. La prova con
    // la finta non poteva vederlo, perche' misurava la CHIAMATA, non la riga.
    const esito = await modera(true);
    assert.equal(esito?.withdrawn, true);
    assert.equal(await conta("activity_log"), 1, "ritiro senza traccia: non e' moderazione");
    const righe = await guarda<{ action: string; targetId: string; meta: string }>(
      banco,
      sql`SELECT "action", "targetId", "meta" FROM "activity_log"`,
    );
    assert.match(righe[0].action, /withdraw/);
    assert.equal(righe[0].targetId, "pub-1");
    assert.match(righe[0].meta, /copyright/);
  });

  test("se il registro non si puo' scrivere, la pubblicazione NON cambia stato", async () => {
    iniettaGuasto(2);
    await assert.rejects(() => modera(true), /guasto-iniettato/);
    iniettaGuasto(null);
    const dopo = await pubblicazione();
    assert.equal(dopo.withdrawnAt, null, "la scheda e' sparita senza che nessuno l'abbia registrato");
    assert.equal(dopo.revision, 1, "la revisione e' avanzata su un'azione che non e' avvenuta");
    assert.equal(await conta("activity_log"), 0);
  });

  test("ritirare due volte non fa avanzare due volte la revisione", async () => {
    // La revisione e' il numero con cui l'AUTORE ritira dalla propria scheda
    // (`expectedRevision`): se la moderazione la fa scivolare a ogni retry, il
    // pulsante Ritira dell'autore inizia a rispondere «conflitto» per un motivo
    // che nessuno puo' vedere.
    const prima = await modera(true);
    assert.equal(prima?.changed, true);
    const seconda = await modera(true);
    assert.equal(seconda?.changed, false, "il secondo ritiro doveva essere un non-fare");
    const dopo = await pubblicazione();
    assert.equal(dopo.revision, 2, "la revisione e' avanzata due volte");
    assert.equal(await conta("activity_log"), 1, "un non-fare non si registra");
  });

  test("il ripristino riporta la scheda e lascia la sua traccia", async () => {
    await modera(true);
    const esito = await modera(false);
    assert.equal(esito?.withdrawn, false);
    assert.equal((await pubblicazione()).withdrawnAt, null);
    assert.equal(await conta("activity_log"), 2);
  });

  test("una pubblicazione che non esiste non produce ne' stato ne' registro", async () => {
    const esito = await gateway().moderate({
      publicationId: "mai-esistita",
      withdrawn: true,
      actorId: "admin-1",
      action: "withdraw",
      reason: "x",
    });
    assert.equal(esito, null);
    assert.equal(await conta("activity_log"), 0);
  });
});

// ── 3. RICERCA: SI TROVA QUELLO CHE SI VEDE ─────────────────────────────────

describe("ricerca: l'@handle e' un'identita' visibile, quindi cercabile", () => {
  beforeEach(async () => {
    // ⚠️ `name` NULL e' esattamente il caso in cui la scheda mostra «@ada»:
    // se la ricerca guarda solo il nome, l'utente cerca cio' che legge e non
    // trova niente.
    await seminaAutore("autore", null, "ada");
    await seminaAutore("altro", "Bea Rossi", "bea");
    await seminaTema({ id: "pub-1", autore: "autore", titolo: "Zzz Quaderno" });
    await seminaTema({ id: "pub-2", autore: "altro", titolo: "Diario" });
  });

  const cerca = (testo: string, viewer: string | null = null) =>
    gateway().list({
      search: testo,
      pattern: plannerSearchPattern(testo),
      limit: 10,
      cursor: null,
      viewerId: viewer,
    });

  test("si cerca per handle", async () => {
    const trovate = await cerca("ada");
    assert.deepEqual(trovate.map((r) => r.publication.id), ["pub-1"]);
  });

  test("si cerca per handle scritto con la chiocciola, com'e' sullo schermo", async () => {
    const trovate = await cerca("@ada");
    assert.deepEqual(trovate.map((r) => r.publication.id), ["pub-1"]);
  });

  test("si continua a cercare per nome dell'autore", async () => {
    const trovate = await cerca("bea rossi");
    assert.deepEqual(trovate.map((r) => r.publication.id), ["pub-2"]);
  });

  test("l'attribuzione sopravvive alla ricerca", async () => {
    const trovate = await cerca("ada");
    assert.equal(trovate[0].authorHandle, "ada");
    assert.equal(trovate[0].authorName, null);
  });

  test("chi non c'e' non si trova: la ricerca non e' un colabrodo", async () => {
    assert.equal((await cerca("bob")).length, 0);
  });

  test("il jolly resta testo anche contro il database vero", async () => {
    // Controllo positivo dell'intera catena: `%` schermato deve trovare zero
    // righe, mentre una ricerca vera ne trova due.
    assert.equal((await cerca("%")).length, 0, "«%» ha aperto l'intera galleria");
    assert.equal((await cerca("")).length, 2, "senza filtro si vedono tutte");
  });

  test("gli accenti si piegano davvero in SQL, non solo in JavaScript", async () => {
    await seminaAutore("terzo", "Niccolò Città", "nick");
    await seminaTema({ id: "pub-3", autore: "terzo", titolo: "Città di carta" });
    // Una riga sola: «Città» compare sia nel titolo sia nel nome dell'autore,
    // ma è la stessa pubblicazione — un OR non moltiplica le righe.
    assert.deepEqual((await cerca("citta")).map((r) => r.publication.id), ["pub-3"]);
    assert.deepEqual((await cerca("CITTÀ")).map((r) => r.publication.id), ["pub-3"]);
  });
});

// ── 4. PREFERITI ────────────────────────────────────────────────────────────

describe("preferiti: di chi li mette, e una volta sola", () => {
  beforeEach(async () => {
    await seminaAutore("autore", "Ada", "ada");
    await seminaAutore("lettore", "Bea", "bea");
    await seminaAutore("terzo", "Cesare", "cesare");
    await seminaTema({ id: "pub-1", autore: "autore", titolo: "Botanico" });
  });

  const contatore = async () =>
    (await guarda<{ favoriteCount: number }>(
      banco,
      sql`SELECT "favoriteCount" FROM "planner_style_publication" WHERE "id" = 'pub-1'`,
    ))[0].favoriteCount;

  test("mettere due volte conta una volta sola", async () => {
    assert.deepEqual(await gateway().setFavorite("pub-1", "lettore", true), { favorited: true, favoriteCount: 1 });
    assert.deepEqual(await gateway().setFavorite("pub-1", "lettore", true), { favorited: true, favoriteCount: 1 });
    assert.equal(await contatore(), 1);
    assert.equal(await conta("planner_style_publication_favorite"), 1);
  });

  test("togliere due volte non scende sotto zero", async () => {
    await gateway().setFavorite("pub-1", "lettore", true);
    assert.deepEqual(await gateway().setFavorite("pub-1", "lettore", false), { favorited: false, favoriteCount: 0 });
    assert.deepEqual(await gateway().setFavorite("pub-1", "lettore", false), { favorited: false, favoriteCount: 0 });
    assert.equal(await contatore(), 0);
  });

  test("il preferito di una persona non e' quello di un'altra", async () => {
    await gateway().setFavorite("pub-1", "lettore", true);
    await gateway().setFavorite("pub-1", "terzo", true);
    assert.equal(await contatore(), 2);
    await gateway().setFavorite("pub-1", "lettore", false);
    assert.equal(await contatore(), 1, "togliere il proprio ha toccato quello di un altro");
    const righe = await guarda<{ userId: string }>(
      banco,
      sql`SELECT "userId" FROM "planner_style_publication_favorite"`,
    );
    assert.deepEqual(righe.map((r) => r.userId), ["terzo"]);
  });

  test("la galleria dice a CHI GUARDA se e' gia' nei suoi preferiti", async () => {
    await gateway().setFavorite("pub-1", "lettore", true);
    const perLettore = await gateway().list({ search: null, pattern: null, limit: 10, cursor: null, viewerId: "lettore" });
    const perTerzo = await gateway().list({ search: null, pattern: null, limit: 10, cursor: null, viewerId: "terzo" });
    const anonimo = await gateway().list({ search: null, pattern: null, limit: 10, cursor: null, viewerId: null });
    assert.equal(perLettore[0].favorited, true);
    assert.equal(perTerzo[0].favorited, false);
    assert.equal(anonimo[0].favorited, false, "senza sessione non si eredita il preferito di qualcun altro");
    assert.equal(perTerzo[0].publication.favoriteCount, 1, "il totale invece si vede sempre");
  });

  test("una pubblicazione ritirata non si mette fra i preferiti", async () => {
    await gateway().moderate({ publicationId: "pub-1", withdrawn: true, actorId: "admin-1", action: "withdraw", reason: "x" });
    assert.equal(await gateway().setFavorite("pub-1", "lettore", true), null);
    assert.equal(await conta("planner_style_publication_favorite"), 0);
  });
});

// ── 5. DESCRIZIONE E LICENZA ────────────────────────────────────────────────

describe("descrizione e licenza dichiarata arrivano fino alla scheda", () => {
  beforeEach(async () => {
    await seminaAutore("autore", "Ada", "ada");
    await seminaTema({
      id: "pub-1",
      autore: "autore",
      titolo: "Botanico",
      descrizione: "Verde, righe larghe.",
      licenza: "remix-attribuzione",
    });
    await seminaTema({ id: "pub-2", autore: "autore", titolo: "Muto" });
  });

  test("si leggono dalla galleria e dalla scheda singola", async () => {
    const riga = await gateway().find("pub-1");
    assert.equal(riga?.publication.description, "Verde, righe larghe.");
    assert.equal(riga?.publication.license, "remix-attribuzione");
    const elenco = await gateway().list({ search: null, pattern: null, limit: 10, cursor: null, viewerId: null });
    const trovata = elenco.find((r) => r.publication.id === "pub-1");
    assert.equal(trovata?.publication.license, "remix-attribuzione");
  });

  test("chi non dichiara niente resta «non-dichiarata», non «senza licenza»", async () => {
    const riga = await gateway().find("pub-2");
    assert.equal(riga?.publication.license, "non-dichiarata");
    assert.equal(riga?.publication.description, null);
  });

  test("la descrizione si cerca insieme al titolo", async () => {
    const trovate = await gateway().list({
      search: "righe larghe",
      pattern: plannerSearchPattern("righe larghe"),
      limit: 10,
      cursor: null,
      viewerId: null,
    });
    assert.deepEqual(trovate.map((r) => r.publication.id), ["pub-1"]);
  });
});
