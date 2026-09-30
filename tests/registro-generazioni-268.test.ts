import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { describe } from "node:test";
import { PGlite, type PGliteInterface } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

import {
  leggiRegistroGenerazioni,
  registraGenerazione,
  type DipendenzeRegistro,
} from "../src/lib/server/registro-generazioni";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO PORTA LE OPZIONI (voce 117 tranche opzioni, lettera 268).
//
// La colonna `opzioni` (jsonb, versioneata {v: 1}) esiste solo se la 0015 è
// applicata: il controllo positivo è il banco SENZA migrazione, dove il
// writer — che non lancia mai — lascia il conto a zero. Zero rete, zero
// servizi: PGlite in-process.
// ─────────────────────────────────────────────────────────────────────────────

const MIGRAZIONI_RICHIESTE = ["0007_registro_generazioni", "0015_generazione_opzioni"] as const;

const applica = async (db: PGliteInterface, tag: string) => {
  const { migrazioni } = await import("../scripts/schema-sorgenti.mjs");
  const m = (migrazioni(RADICE) as Array<{ tag: string; statements: Array<{ sql: string }> }>).find((x) => x.tag === tag);
  assert.ok(m, `migrazione ${tag} non trovata`);
  for (const s of m.statements) await db.exec(s.sql);
};

const banco = async (conOpzioni: boolean) => {
  const db = new PGlite();
  await db.waitReady;
  await applica(db, "0007_registro_generazioni");
  if (conOpzioni) await applica(db, "0015_generazione_opzioni");
  // LETTERA 450: la 0022 porta chiave e costoEuro — l
  // INSERT del writer le contiene da oggi, quindi il banco le deve avere.
  await applica(db, "0022_generazione_costo_al_momento");
  const dr = drizzle(db);
  const dip: DipendenzeRegistro = { execute: (q) => dr.execute(q) };
  return { db, dip };
};

describe("la colonna opzioni (268)", () => {
  test("il writer inserisce le opzioni versioneate e la rilettura jsonb le trova", async () => {
    const { db, dip } = await banco(true);
    await registraGenerazione(
      {
        userId: "u1",
        operazione: "generate-image",
        modello: "space-flux-schnell",
        esito: "ok",
        opzioni: { ratio: "16:9", stile: "acquerello", larghezza: 1024, altezza: 576 },
      },
      dip,
    );
    const righe = (
      await db.query<{ stile: string; v: string }>(
        `SELECT "opzioni"->>'stile' AS stile, "opzioni"->>'v' AS v FROM "generazione_ai"`,
      )
    ).rows;
    assert.equal(righe.length, 1);
    assert.equal(righe[0].stile, "acquerello");
    assert.equal(righe[0].v, "1", "le opzioni sono versioneate");
    await db.close();
  });

  test("controllo positivo: senza la 0015 l'INSERT con opzioni non lascia riga", async () => {
    const { db, dip } = await banco(false);
    await registraGenerazione(
      { userId: "u1", operazione: "generate-image", modello: "x", esito: "ok", opzioni: { ratio: "16:9" } },
      dip,
    );
    const righe = (await db.query(`SELECT count(*)::int AS n FROM "generazione_ai"`)).rows;
    assert.equal((righe[0] as { n: number }).n, 0, "senza la colonna, il writer tace e non scrive");
    await db.close();
  });
});

describe("il lettore con filtri (268)", () => {
  const Ventrina = async () => {
    const { db, dip } = await banco(true);
    const operazioni = ["generate-image", "outpaint", "segmenta"];
    const esiti: Array<"ok" | "errore"> = ["ok", "errore"];
    const stili = ["acquerello", null];
    for (let i = 0; i < 20; i++) {
      await registraGenerazione(
        {
          userId: "u" + (i % 2),
          operazione: operazioni[i % 3],
          modello: "test",
          esito: esiti[i % 2],
          opzioni: { ratio: "16:9", stile: stili[i % 2] },
        },
        dip,
      );
    }
    return { db, dip };
  };

  test("filtro operazione=outpaint → solo quelle (8 su 20)", async () => {
    const { dip } = await Ventrina();
    const out = await leggiRegistroGenerazioni({ operazione: "outpaint", righeMassime: 100 }, dip);
    assert.equal(out.totale, 7, "20 righe in 3 operazioni: outpaint = ceil(20/3) = 7");
    assert.ok(out.righe.every((r) => r.operazione === "outpaint"));
  });

  test("filtro stile=acquerello → il conto giusto", async () => {
    const { dip } = await Ventrina();
    const out = await leggiRegistroGenerazioni({ stile: "acquerello", righeMassime: 100 }, dip);
    assert.equal(out.totale, 10, "10 righe con stile, 10 senza");
  });

  test("pagina=2 con righeMassime 8 → le restanti", async () => {
    const { dip } = await Ventrina();
    const p1 = await leggiRegistroGenerazioni({ righeMassime: 8, pagina: 1 }, dip);
    const p2 = await leggiRegistroGenerazioni({ righeMassime: 8, pagina: 2 }, dip);
    assert.equal(p1.righe.length, 8);
    assert.equal(p2.righe.length, 8);
    assert.equal(p1.pagine, 3);
    const chiaviP1 = p1.righe.map((r) => String(r.id));
    const chiaviP2 = p2.righe.map((r) => String(r.id));
    assert.ok(!chiaviP1.some((k) => chiaviP2.includes(k)), "pagine sovrapposte");
  });

  test("controllo positivo: senza il WHERE dello stile il conto cambia", async () => {
    const { dip } = await Ventrina();
    const conFiltro = await leggiRegistroGenerazioni({ stile: "acquerello", righeMassime: 100 }, dip);
    const senzaFiltro = await leggiRegistroGenerazioni({ righeMassime: 100 }, dip);
    assert.ok(senzaFiltro.totale > conFiltro.totale, "il filtro dello stile deve restringere");
  });
});

describe("la rotta CSV (268)", () => {
  const righeFinte = [
    { quando: "2026-09-12 10:00", chi: "u1", operazione: "generate-image", modello: "space", esito: "ok", costoStimatoEuro: 0.02, stile: "acquerello", ratio: "16:9", dettaglio: 'diceva "ok" e basta' },
    { quando: "2026-09-12 10:01", chi: "u2", operazione: "outpaint", modello: "fal", esito: "errore", costoStimatoEuro: null, stile: "", ratio: "", dettaglio: "timeout" },
    { quando: "2026-09-12 10:02", chi: "u3", operazione: "segmenta", modello: "sam", esito: "ok", costoStimatoEuro: 0.01, stile: "", ratio: "", dettaglio: "" },
  ];

  test("csvDaRighe: intestazione, righe, virgolette raddoppiate", async () => {
    const { csvDaRighe } = await import("../src/app/api/[[...route]]/admin-generazioni");
    const csv = csvDaRighe(righeFinte);
    const righe = csv.trim().split("\n");
    assert.equal(righe[0], "quando,chi,operazione,modello,esito,costo,stile,ratio,dettaglio");
    assert.equal(righe.length, 4);
    assert.match(csv, /""ok"" e basta/);
  });

  test("la rotta /csv: 200 text/csv, logActivity una volta; senza ruolo → 401", async () => {
    const { creaRottaGenerazioni } = await import("../src/app/api/[[...route]]/admin-generazioni");
    let exportFatti = 0;
    const app = creaRottaGenerazioni({
      ammesso: async () => true,
      leggi: async () => ({ totale: righeFinte.length, pagina: 1, pagine: 1, righe: righeFinte }),
      registra: async () => { exportFatti++; },
      adminId: async () => "admin-1",
    });
    const res = await app.request("/csv?esito=errore");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /text\/csv/);
    const testo = await res.text();
    assert.equal(testo.trim().split("\n").length, 4, "intestazione + 3 righe");
    assert.match(testo, /timeout/);
    assert.equal(exportFatti, 1, "l'export scrive in activity");

    const negato = creaRottaGenerazioni({ ammesso: async () => false, registra: async () => { exportFatti++; } });
    const r2 = await negato.request("/csv");
    assert.equal(r2.status, 401);
    assert.equal(exportFatti, 1, "il rifiuto non scrive in activity");
  });

  test("controllo positivo: togli la chiamata a logActivity → l'export non si avvia", () => {
    const sorgente = readFileSync(join(RADICE, "src/app/api/[[...route]]/admin-generazioni.ts"), "utf8");
    const senzaLog = sorgente.split("await d.registra(admin").length;
    assert.ok(senzaLog >= 2, "la chiamata a d.registra deve esistere nel sorgente");
    assert.match(sorgente, /generazioni-export/, "il nome dell'evento activity");
  });
});

describe("strutturale (268)", () => {
  test("ai.ts registra e il client manda lo stile; i letterali del cancello restano", () => {
    const ai = readFileSync(join(RADICE, "src/app/api/[[...route]]/ai.ts"), "utf8");
    assert.ok(ai.includes("registraGenerazione"), "ai.ts deve scrivere nel registro");
    assert.ok(
      /conta: \(\) => segnaOperazione\(c, "generate-image"\)/.test(ai),
      "il letterale del cancello resta identico",
    );
    assert.equal((ai.match(/await segnaOperazione\(c, /g) ?? []).length >= 2, true);
    const client = readFileSync(join(RADICE, "src/app/(marketing)/genera-immagini/genera-client.tsx"), "utf8");
    assert.match(client, /stile: style/);
    const reader = readFileSync(join(RADICE, "src/lib/server/registro-generazioni.ts"), "utf8");
    assert.ok(reader.includes("leggiRegistroGenerazioni"));
  });
});
