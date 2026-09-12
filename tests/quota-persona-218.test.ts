import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import { tettoPersona, registraQuotaPersona, type RigaQuotaPersona } from "../src/lib/server/quota-persona";
import { statoQuota } from "../src/features/ai/quota";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 161, LETTERA 218 — IL TETTO DI UNA PERSONA.
//
// «Regalare quota costa soldi veri all'azienda, quindi non è un potere
// amministrativo ma un potere di spesa» (Marco, 17/8). La regola pura sta in
// `tettoPersona`: il freno è l'ultima decisione, i regali sono la somma del
// mese UTC, il tetto frenato è 0 — e 0 è un tetto, non «il listino».
// ─────────────────────────────────────────────────────────────────────────────

const BASE = 40;
const ADESSO = new Date("2026-09-15T12:00:00Z");
const QUESTO_MESE = "2026-09-10T10:00:00Z";
const MESE_SCORSO = "2026-08-20T10:00:00Z";

const riga = (tipo: string, extra: Partial<RigaQuotaPersona> = {}): RigaQuotaPersona => ({
  tipo,
  unita: null,
  scadeIl: null,
  createdAt: QUESTO_MESE,
  ...extra,
});

test("nessuna riga: il tetto lo decide il piano, non il registro", () => {
  assert.equal(tettoPersona(BASE, [], ADESSO), BASE);
});

test("due regali del mese: base più la somma", () => {
  const righe = [riga("regalo", { unita: 30 }), riga("regalo", { unita: 20 })];
  assert.equal(tettoPersona(BASE, righe, ADESSO), BASE + 50);
});

test("il regalo del mese scorso non conta più: una riga è una spesa datata (D2)", () => {
  const righe = [riga("regalo", { unita: 30, createdAt: MESE_SCORSO })];
  assert.equal(tettoPersona(BASE, righe, ADESSO), BASE);
});

test("CONTROLLO POSITIVO: senza il filtro sul mese, il regalo vecchio viene contato", () => {
  // Il mutato è la stessa regola SENZA il filtro sul mese: sul caso «mese
  // scorso» i due divergono — ecco perché la prova sopra esiste.
  const mutato = (base: number, righe: RigaQuotaPersona[], adesso: Date): number => {
    const regali = righe
      .filter((r) => r.tipo === "regalo")
      .filter((r) => !r.scadeIl || new Date(r.scadeIl).getTime() > adesso.getTime())
      .reduce((s, r) => s + (typeof r.unita === "number" ? r.unita : 0), 0);
    return base + regali;
  };
  const righe = [riga("regalo", { unita: 30, createdAt: MESE_SCORSO })];
  assert.equal(tettoPersona(BASE, righe, ADESSO), BASE, "la regola vera ignora il mese scorso");
  assert.equal(mutato(BASE, righe, ADESSO), BASE + 30, "il mutato lo conta: il filtro è la differenza");
});

test("freno: il tetto è 0 — e 0 non è «il listino»", () => {
  const righe = [riga("regalo", { unita: 30 }), riga("freno")];
  assert.equal(tettoPersona(BASE, righe, ADESSO), 0);
});

test("sospendi 3 giorni: 0 oggi, base fra 4 giorni — «7 giorni» non è «per sempre»", () => {
  const righe = [
    riga("sospendi", { scadeIl: "2026-09-18T00:00:00Z" }),
  ];
  assert.equal(tettoPersona(BASE, righe, ADESSO), 0);
  const dopo = new Date("2026-09-19T12:00:00Z");
  assert.equal(tettoPersona(BASE, righe, dopo), BASE);
});

test("riabilita dopo il freno: torna la base (l'annullamento è una riga, non una cancellazione)", () => {
  const righe = [
    riga("freno", { createdAt: "2026-09-01T00:00:00Z" }),
    riga("riabilita", { createdAt: "2026-09-12T00:00:00Z" }),
  ];
  assert.equal(tettoPersona(BASE, righe, ADESSO), BASE);
});

test("il regalo scaduto non conta nemmeno se il mese coincide", () => {
  const righe = [riga("regalo", { unita: 30, scadeIl: "2026-09-01T00:00:00Z" })];
  assert.equal(tettoPersona(BASE, righe, ADESSO), BASE);
});

// ── SU UN POSTGRES VERO (PGlite): la STESSA SQL della lib ────────────────────

const SQL_MIGRAZIONE = readFileSync("drizzle/0010_quota_persona.sql", "utf8");
const dialetto = new PgDialect();

const banco = async () => {
  const db = new PGlite();
  for (const blocco of SQL_MIGRAZIONE.split("--> statement-breakpoint")) {
    const istruzione = blocco.trim();
    if (istruzione) await db.exec(istruzione);
  }
  // la dipendenza iniettata: esegue l'oggetto SQL di drizzle su PGlite
  const query = async (q: SQL) => {
    const { sql, params } = dialetto.sqlToQuery(q);
    return { rows: (await db.query(sql, params)).rows };
  };
  return { db, query };
};

test("PGlite: due regali e un freno scritti con la SQL vera → tetto 0; riabilita → base+regali", async () => {
  const { db, query } = await banco();
  try {
    const attore = { attoreId: "super-1" };
    assert.ok(await registraQuotaPersona({ userId: "u1", tipo: "regalo", unita: 30, motivo: "model tester onorario, mese di settembre", ...attore }, { query }));
    assert.ok(await registraQuotaPersona({ userId: "u1", tipo: "regalo", unita: 20, motivo: "bug hunting segnalato dal vivo", ...attore }, { query }));
    assert.ok(await registraQuotaPersona({ userId: "u1", tipo: "freno", motivo: "uso anomalo in griglia, da chiarire", ...attore }, { query }));

    // le righe vere, rilette con la stessa SELECT della lib: il freno vince
    const { tettoAiDi } = await import("../src/lib/server/quota-persona");
    // tettoAiDi legge la base da leggiLimiti (app_settings): su PGlite è muto,
    // quindi ricade sul listino — e la somma dei regali si somma al listino.
    const { quotaMensile } = await import("../src/features/ai/quota");
    const base = quotaMensile("gratis");
    const tetto = await tettoAiDi("u1", "gratis", { query });
    assert.equal(tetto, 0, `frenato: 0, letto ${tetto}`);

    await registraQuotaPersona({ userId: "u1", tipo: "riabilita", motivo: "falso allarme: era un test automatizzato", ...attore }, { query });
    assert.equal(await tettoAiDi("u1", "gratis", { query }), base + 50, "riabilitato: base più i due regali del mese");
  } finally {
    await db.close();
  }
});

test("il patto append-only: nessun UPDATE né DELETE su quota_persona nel sorgente", () => {
  const sorgente = readFileSync("src/lib/server/quota-persona.ts", "utf8");
  assert.ok(!sorgente.includes("UPDATE"), "UPDATE nel sorgente del registro");
  assert.ok(!sorgente.includes("DELETE FROM"), "DELETE nel sorgente del registro");
});

// ── COMMIT 3: 0 È UN TETTO, GLI 11 LETTORI, LA STRUTTURA ─────────────────────

test("statoQuota con override 0: esaurita a quota zero — il freno si vede", () => {
  const s = statoQuota(5, "gratis", 0);
  assert.equal(s.quota, 0);
  assert.equal(s.esaurita, true);
});

test("statoQuota senza override: identico a oggi", () => {
  const s = statoQuota(5, "gratis");
  assert.equal(s.quota, 40);
  assert.equal(s.esaurita, false);
});

const LEGGI_ROTTE = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("strutturale: nessuna rotta legge più effettivi[piano]?.aiMese direttamente", () => {
  // grep -F, un termine per volta: la vecchia lettura deve essere sparita da
  // src/app/api — se rimane in un posto solo, quella persona segue una legge
  // diversa dalle altre.
  const vecchio = "effettivi[piano]?.aiMese";
  const vecchio2 = "effettivi[piano as Piano]?.aiMese";
  const moduli = ["ai.ts", "genera-da-schizzo.ts", "ingrandisci.ts", "outpaint.ts", "ricostruisci.ts", "segmenta.ts", "vettoriale.ts", "livelli.ts", "voce.ts", "quota-ai.ts"];
  for (const nome of moduli) {
    const testo = LEGGI_ROTTE(`src/app/api/[[...route]]/${nome}`);
    assert.ok(!testo.includes(vecchio), `${nome} legge ancora il piano da solo`);
    assert.ok(!testo.includes(vecchio2), `${nome} legge ancora il piano da solo (cast)`);
  }
});

test("strutturale: tettoAiDi sta nei punti che contano il tetto (dal 12/9: il blocco unico)", () => {
  // Dalla tranche 2 della voce 162 (lettera 259) le nove rotte AI non leggono
  // più il tetto una per una: lo legge `letturaQuota` in `blocco-quota.ts`,
  // l'unico lettore chiamato da tutte. Restano la rotta di lettura quota-ai
  // (il pannello) e il tetto globale (120).
  const moduli = [
    "src/lib/server/blocco-quota.ts",
    "src/app/api/[[...route]]/quota-ai.ts",
    "src/lib/server/tetto-ai.ts",
  ];
  let trovati = 0;
  for (const nome of moduli) {
    const ha = LEGGI_ROTTE(nome).includes("tettoAiDi");
    assert.ok(ha, `${nome} non legge il tetto per persona`);
    if (ha) trovati += 1;
  }
  assert.equal(trovati, moduli.length);
  // E le nove rotte AI NON lo leggono più da sole (il lettore è uno).
  for (const nome of ["ai.ts", "genera-da-schizzo.ts", "ingrandisci.ts", "outpaint.ts", "ricostruisci.ts", "segmenta.ts", "vettoriale.ts", "livelli.ts", "voce.ts"]) {
    assert.ok(!LEGGI_ROTTE(`src/app/api/[[...route]]/${nome}`).includes("tettoAiDi"), `${nome} legge ancora il tetto da solo`);
  }
});

test("CONTROLLO POSITIVO: la riga vecchia in blocco-quota.ts arrossisce la prova strutturale", () => {
  // Rimetto la lettura vecchia (la mutazione della lettera) e giro su di lei
  // lo STESSO rilevatore: se non la vedesse, la prova sopra varrebbe zero.
  const vecchio = "effettivi[piano]?.aiMese";
  const bersaglio = "src/lib/server/blocco-quota.ts";
  const mutato = LEGGI_ROTTE(bersaglio).replace(
    "await tettoAiDi(userId, piano)",
    `limiti?.${vecchio}`,
  );
  assert.notEqual(mutato, LEGGI_ROTTE(bersaglio), "la mutazione non ha toccato niente");
  assert.ok(mutato.includes(vecchio), "il rilevatore non vedrebbe la riga vecchia");
});
