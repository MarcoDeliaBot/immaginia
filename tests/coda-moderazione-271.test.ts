import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { describe } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PgDialect } from "drizzle-orm/pg-core";

import {
  attesaDi,
  ordinaPerEta,
  TEMPO_PROMESSO_ORE,
} from "../src/features/moderazione/tempo-promesso";
import { codaModerazione } from "../src/lib/server/coda-moderazione";
import { creaRottaModerazioneCoda } from "../src/app/api/[[...route]]/moderazione-coda";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const leggi = (p: string) => readFileSync(join(RADICE, p), "utf8");

// ─────────────────────────────────────────────────────────────────────────────
// LA CODA DI MODERAZIONE (voce 163 t2, lettera 271): età invece di peso,
// senza email né identità, col tempo promesso scritto e misurato.
// ─────────────────────────────────────────────────────────────────────────────

const ORA = 3_600_000;
const oreFa = (n: number, adesso: Date): Date => new Date(adesso.getTime() - n * ORA);

describe("la regola pura del tempo promesso (D1)", () => {
  const adesso = new Date("2026-09-12T12:00:00Z");

  test("a 23 ore non è in ritardo, a 24 e 26 sì", () => {
    assert.deepEqual(attesaDi(oreFa(23, adesso), adesso), { ore: 23, inRitardo: false });
    assert.deepEqual(attesaDi(oreFa(24, adesso), adesso), { ore: 24, inRitardo: true });
    assert.deepEqual(attesaDi(oreFa(26, adesso), adesso), { ore: 26, inRitardo: true });
  });

  test("ordinaPerEta: chi aspetta da più tempo sta in cima", () => {
    const ordinate = ordinaPerEta([
      { id: "a", attesaOre: 2 },
      { id: "b", attesaOre: 30 },
      { id: "c", attesaOre: 26 },
    ]);
    assert.deepEqual(ordinate.map((r) => r.id), ["b", "c", "a"]);
  });

  test("controllo positivo: l'ordine invertito arrossisce lo stesso rilevatore", () => {
    const invertito = [
      { id: "a", attesaOre: 2 },
      { id: "b", attesaOre: 30 },
    ];
    assert.notDeepEqual(invertito.map((r) => r.id), ordinaPerEta(invertito).map((r) => r.id));
  });
});

describe("il lettore su PGlite: senza email, per età (lettera 271)", () => {
  const ADESSO = new Date("2026-09-12T12:00:00Z");
  let db: PGlite;

  test("semina e legge: 4 righe, ordine 30/26/25/2, inRitardo 3, il chiuso assente, zero email", async () => {
    db = new PGlite();
    // L'ADESSO è fisso: i semi e la lettura condividono lo stesso riferimento,
    // così le ore non dipendono dall'orologio del banco.
    const ADESSO = new Date("2026-09-12T12:00:00Z");
    const ore = (n: number) => new Date(ADESSO.getTime() - n * ORA).toISOString();
    await db.exec(`CREATE TABLE "ticket" (
      "id" text PRIMARY KEY, "userId" text, "subject" text, "category" text,
      "status" text, "priority" text, "email" text,
      "createdAt" timestamp NOT NULL DEFAULT now(), "updatedAt" timestamp NOT NULL DEFAULT now()
    )`);
    await db.exec(`CREATE TABLE "comment_report" (
      "id" text PRIMARY KEY, "commentId" text, "reporterId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )`);
    await db.exec(`CREATE TABLE "design_comment" (
      "id" text PRIMARY KEY, "text" text, "createdAt" timestamp NOT NULL DEFAULT now()
    )`);
    // ⚠️ Senza la "Z" finale: la colonna è timestamp senza fuso, e PGlite
    // con un fuso di sessione spostato trasformerebbe le ore (Skew misurato +6h).
    const senza = (iso: string) => iso.replace("Z", "");
    const inserisciTicket = (id: string, n: number, status = "aperto") =>
      db.query(
        `INSERT INTO "ticket" ("id","subject","category","status","priority","createdAt","updatedAt") VALUES ($1,'Segnalazione '||$1,'segnalazione',$2,'alta',$3, now())`,
        [id, status, senza(ore(n))],
      );
    await inserisciTicket("t-30", 30);
    await inserisciTicket("t-26", 26);
    await inserisciTicket("t-2", 2);
    await inserisciTicket("t-40-chiuso", 40, "chiuso");
    await db.query(`INSERT INTO "design_comment" ("id","text","createdAt") VALUES ('c-1','commento in coda', $1)`, [senza(ore(25))]);
    await db.query(`INSERT INTO "comment_report" ("id","commentId","createdAt") VALUES ('r1','c-1', $1), ('r2','c-1', $2)`, [senza(ore(25)), senza(ore(25))]);

    const { codaModerazione } = await import("../src/lib/server/coda-moderazione");
    const dialetto = new PgDialect();
    const righe = await codaModerazione(
      {
        query: async (q) => {
          const { sql: testo, params } = dialetto.sqlToQuery(q);
          return { rows: (await db.query(testo, params)).rows };
        },
      },
      ADESSO,
    );

    assert.equal(righe.length, 4, "il chiuso non torna, il commento sì");
    assert.deepEqual(
      righe.map((r) => r.attesaOre),
      [30, 26, 25, 2],
      "dal più vecchio: 30, 26, 25, 2",
    );
    assert.equal(righe.filter((r) => r.inRitardo).length, 3, "30/26/25 oltre le 24 ore");
    assert.ok(!righe.some((r) => r.tipo === "segnalazione" && r.id === "t-40-chiuso"));
    const serializzate = JSON.stringify(righe).toLowerCase();
    assert.ok(!serializzate.includes("email"), "la parola email non compare nelle righe");
    assert.ok(!serializzate.includes("userid"), "userId dell'autore non compare");
  });

  test("controllo positivo: aggiungere l'email alla SELECT si vede dal sorgente", () => {
    const sorgente = leggi("src/lib/server/coda-moderazione.ts");
    // Il lettore vero NON deve contenere email, UPDATE, DELETE, INSERT (§3.4).
    assert.ok(!sorgente.includes('"email"') && !/u\."email"/.test(sorgente));
    assert.ok(!/\bUPDATE\b/.test(sorgente));
    assert.ok(!/\bDELETE\b/.test(sorgente));
    assert.ok(!/\bINSERT\b/.test(sorgente));
    // E se qualcuno la aggiungesse, questo rilevatore la vede (dimostrazione).
    const finto = sorgente + '\n// u."email"';
    assert.ok(/u\."email"/.test(finto), "il rilevatore vedrebbe la colonna aggiunta");
  });
});

describe("la rotta: chi entra e con cosa (idioma 319)", () => {
  const RIGHE = [
    { id: "r1", tipo: "segnalazione" as const, oggetto: "vecchia", motivo: "segnalazione aperta", createdAt: "2026-09-11T06:00:00Z", attesaOre: 30, inRitardo: true },
    { id: "r2", tipo: "commento" as const, oggetto: "commento", motivo: "2 segnalazioni della community", createdAt: "2026-09-12T10:00:00Z", attesaOre: 2, inRitardo: false },
  ];
  const crea = (chiSono: () => Promise<{ id: string | null; ruolo: string | null }>) =>
    creaRottaModerazioneCoda({ chiSono, coda: async () => RIGHE });
  const finto = (ruolo: string | null, id: string | null = "mod-1") => async () => ({ id, ruolo });

  test("senza sessione → 401", async () => {
    const app = crea(finto(null, null));
    const res = await app.request("/");
    assert.equal(res.status, 401);
  });

  test("user → 403; moderatore, revisore, admin, superuser → 200 con tempoPromessoOre 24", async () => {
    for (const [ruolo, atteso] of [["user", 403], ["moderatore", 200], ["revisore", 200], ["admin", 200], ["superuser", 200]] as const) {
      const app = crea(finto(ruolo));
      const res = await app.request("/");
      assert.equal(res.status, atteso, `${ruolo} → ${atteso} (venne ${res.status})`);
      if (atteso === 200) {
        const corpo = await res.json();
        assert.equal(corpo.ok, true);
        assert.equal(corpo.tempoPromessoOre, 24);
        assert.equal(corpo.inRitardo, 1);
        assert.equal(corpo.righe.length, 2);
        assert.equal(res.headers.get("cache-control"), "no-store");
      }
    }
  });

  test("controllo positivo: togli il ramo 403 → lo user entrerebbe", () => {
    // Lo stesso verso, senza guardia: la prova arrossirebbe perché lo user
    // vedrebbe la coda (mutazione documentata, non applicata).
    const sorgente = leggi("src/app/api/[[...route]]/moderazione-coda.ts");
    assert.match(sorgente, /ruoloModeraContenuti\(ruolo\)/);
    assert.match(sorgente, /ruoloApreIlPannello\(ruolo\)/);
    assert.match(sorgente, /403/);
  });
});

describe("strutturale: la sezione in console e il sorgente onesto", () => {
  test("page.tsx monta AdminCodaModerazione dentro mostra(moderazione), prima di AdminProposte", () => {
    const pagina = leggi("src/app/admin/page.tsx");
    // L'uso JSX, non l'import: l'import della proposte sta prima nel file e
    // farebbe passare un ordine sbagliato.
    const coda = pagina.indexOf("<AdminCodaModerazione");
    const proposte = pagina.indexOf("<AdminProposte");
    assert.ok(coda > 0 && proposte > coda, "la coda sta sopra le proposte");
    const finestra = pagina.slice(pagina.lastIndexOf('mostra("moderazione")', coda), coda);
    assert.match(finestra, /mostra\("moderazione"\)/);
  });
});
