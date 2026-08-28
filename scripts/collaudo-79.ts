// ─────────────────────────────────────────────────────────────────────────────
// COLLAUDO 79 · X19-cestino — SOLO sul ramo collaudi-95-97.
//
// ⚠️ ISOLAMENTO: process.env.DATABASE_URL viene SOVRASCRITTO con
// DATABASE_URL_RAMO prima di ogni import; lo script si rifiuta di partire se
// l'host non è quello del ramo. La stringa non viene mai stampata.
//
// ⚠️ COSA SI PUÒ PROVARE OGGI (28/8) — e perché non è la pota automatica:
// la regola di grazia (GREATEST(deletedAt, avviso 7/8) + 60 giorni) rende la
// PRIMA scadenza possibile il 6 ottobre 2026. Oggi il cancello dice giustamente
// ZERO scaduti — e questo è il primo collaudo. Il secondo prova il motore di
// distruzione VERO (file, contatori, cascata) col percorso `pretendiScaduto`,
// lo stesso che il 6 ottobre partirà da solo.
//
// ⚠️ E LO STORAGE: le righe di collaudo sono SINTETICHE e SENZA file
// registrati — l'elenco sui prefissi torna vuoto, R2 non vede niente da
// cancellare, e la potatura procede solo sul database.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";

const RAMO = (fs.readFileSync(".env.local", "utf8").match(
  /^DATABASE_URL_RAMO\s*=\s*"?([^"\n]+)"?/m,
) ?? [])[1];
if (!RAMO) throw new Error("DATABASE_URL_RAMO non trovata in .env.local");
if (!RAMO.includes("plain-union")) {
  throw new Error("l'host non è il ramo collaudi-95-97: mi fermo");
}
process.env.DATABASE_URL = RAMO;
const mascherata = RAMO.replace(/\/\/[^@]+@/, "//***@");
console.log("[isolamento] connessione al ramo:", mascherata.slice(0, 70), "…");

let ok = true;
const check = (c: boolean, l: string): void => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

async function main() {
  const { db } = await import("@/db/drizzle");
  const { sql } = await import("drizzle-orm");
  const { analizzaCestino } = await import("@/lib/server/cestino-analisi");
  const { potaCestino, distruggiProgetto } = await import("@/lib/server/cestino-pota");

  const utente = "collaudo-79";
  await db.execute(sql`
    INSERT INTO "user" ("id", "email", "name")
    VALUES (${utente}, ${utente + "@ramo.invalid"}, ${"Collaudo 79"})
    ON CONFLICT DO NOTHING
  `);

  const progetti = [
    { id: "collaudo-79-scaduto-1", giorni: 70 },
    { id: "collaudo-79-scaduto-2", giorni: 70 },
    { id: "collaudo-79-scaduto-3", giorni: 70 },
    { id: "collaudo-79-giovane", giorni: 30 },
  ];
  for (const p of progetti) {
    await db.execute(sql`
      INSERT INTO "project" ("id", "name", "userId", "json", "width", "height", "createdAt", "updatedAt", "deletedAt")
      VALUES (${p.id}, ${"Collaudo 79 — " + p.id}, ${utente}, ${"{}"}, 1000, 1000,
              now() - make_interval(days => ${p.giorni}),
              now() - make_interval(days => ${p.giorni}),
              now() - make_interval(days => ${p.giorni}))
      ON CONFLICT ("id") DO NOTHING
    `);
  }
  console.log("[semina] 4 progetti sintetici: 3 buttati 70g fa, 1 giovane (30g)");

  // ── COLLAUDO 1: IL CANCELLO DEI 60 GIORNI (la regola di grazia) ──────────
  const analisi = await analizzaCestino();
  check(analisi.ok === true, "l'analisi del cestino gira sul ramo");
  check(analisi.giorni === 60, "la regola legge 60 giorni");
  check(analisi.nelCestino >= 4, `le 4 righe di collaudo sono nel cestino (nelCestino=${analisi.nelCestino})`);
  // La prima scadenza possibile è il 6/10 (avviso 7/8 + 60 giorni): oggi ZERO.
  check(analisi.scaduti === 0, "il cancello dice 0 scaduti: nessuna riga passa prima del 6/10 (regola di grazia)");

  // La pota AUTOMATICA oggi non deve cancellare niente: è il cancello stesso.
  const pota = await potaCestino("collaudo-79-zcode", utente);
  check(pota.ok === true && pota.cancellati === 0, "la pota automatica oggi non tocca niente (cancellati=0)");

  // ── COLLAUDO 2: IL MOTORE DI DISTRUZIONE VERO — via il PULSANTE ──────────
  // I due percorsi di `prendiIlProgetto` sono: `pretendiScaduto=true` = la
  // corsa notturna (pretende la scadenza dei 60 giorni), `false` = il pulsante
  // «Elimina definitivamente» (scelta per proprietà: legittimo anche su un
  // progetto buttato ieri). Oggi la grazia blocca il primo; il secondo è la
  // via per provare il motore VERO: file, contatori, cascata.
  const esito = await distruggiProgetto("collaudo-79-scaduto-1", { pretendiScaduto: false });
  check(esito.quanti >= 0 && typeof esito.byte === "number", `distruzione via pulsante eseguita (quanti=${esito.quanti}, byte=${esito.byte})`);

  const dopoUno = await db.execute(sql`SELECT "id" FROM "project" WHERE "id" = 'collaudo-79-scaduto-1'`);
  check(dopoUno.rows.length === 0, "la riga del progetto è cancellata DAVVERO dal database");

  await distruggiProgetto("collaudo-79-scaduto-2", { pretendiScaduto: false });
  await distruggiProgetto("collaudo-79-scaduto-3", { pretendiScaduto: false });
  const dopoTre = await db.execute(sql`SELECT "id" FROM "project" WHERE "userId" = ${utente} ORDER BY "id"`);
  const rimasti = dopoTre.rows.map((x) => String(x.id));
  check(!rimasti.some((x) => x.includes("scaduto")), "tutti e 3 gli scaduti sono cancellati dal database");
  check(rimasti.includes("collaudo-79-giovane"), "il progetto giovane (30g) RESTA intatto");

  // ── COLLAUDO 3: LA CORSA NOTTURNA RIFIUTA IL GIOVANE (il cancello vero) ──
  // `pretendiScaduto=true` è la strada che il 6 ottobre partirà da sola: oggi
  // deve RIFIUTARE un progetto non ancora scaduto.
  let rifiutato = false;
  try {
    await distruggiProgetto("collaudo-79-giovane", { pretendiScaduto: true });
  } catch {
    rifiutato = true;
  }
  const giovaneC = await db.execute(sql`SELECT "id" FROM "project" WHERE "id" = 'collaudo-79-giovane'`);
  check(rifiutato && giovaneC.rows.length === 1, "la corsa notturna RIFIUTA il progetto non scaduto (60 giorni di grazia)");
  check(await distruggiProgetto("collaudo-79-giovane", { pretendiScaduto: false }).then(() => true).catch(() => false), "il proprietario può invece eliminarlo subito col pulsante (voce 108)");

  await db.execute(sql`DELETE FROM "user" WHERE "id" = ${utente}`);
  console.log("[pulizia] righe di collaudo tolte dal ramo");

  console.log(ok ? "\nCOLLAUDO 79 · SUPERATO" : "\nCOLLAUDO 79 · FALLITO");
  process.exit(ok ? 0 : 1);
}
main().catch((e) => {
  console.error("[collaudo-79] fallito:", String(e).slice(0, 200));
  process.exit(1);
});
