// ─────────────────────────────────────────────────────────────────────────────
// COLLAUDO 97 · X19 — due linkAccount in gara sullo stesso account esterno.
//
// ⚠️ ISOLAMENTO: questo script SOVRASCRIVE process.env.DATABASE_URL con
// DATABASE_URL_RAMO prima di ogni import del db. Il ramo di collaudo è
// `collaudi-95-97` (endpoint ep-plain-union-ascn35nx); lo script si rifiuta
// di partire se l'host non è quello del ramo. Production non viene toccata.
// La connection string non viene mai stampata.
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

async function main() {
  const { db } = await import("@/db/drizzle");
  const { sql } = await import("drizzle-orm");
  const { DrizzleAdapter } = await import("@auth/drizzle-adapter");

  const chi = await db.execute(sql`SELECT current_database() AS db`);
  const riga = chi.rows[0] as { db: string; ip: string | null };
  console.log("[isolamento] connesso al database:", riga.db, "· host (mascherato):", mascherata.slice(0, 55), "…");

  const adapter = DrizzleAdapter(db);

  // Due utenti di collaudo: la gara è fra DUE PERSONE DIVERSE che collegano
  // lo STESSO account esterno — la collisione reale.
  const utenteA = "collaudo-97-a";
  const utenteB = "collaudo-97-b";
  const provider = "collaudo97";
  const esterno = "esterno-95-97";

  await db.execute(sql`
    INSERT INTO "user" ("id", "email", "name")
    VALUES (${utenteA}, ${utenteA + "@ramo.invalid"}, ${"Collaudo A"}),
           (${utenteB}, ${utenteB + "@ramo.invalid"}, ${"Collaudo B"})
    ON CONFLICT DO NOTHING
  `);

  const account = (userId: string) => ({
    userId,
    type: "oauth" as const,
    provider,
    providerAccountId: esterno,
    expires_at: null,
    token_type: null,
    scope: null,
    access_token: null,
    refresh_token: null,
    id_token: null,
    session_state: null,
  });

  console.log("[gara] due linkAccount partono insieme…");
  const [esitoA, esitoB] = await Promise.allSettled([
    adapter.linkAccount!(account(utenteA)),
    adapter.linkAccount!(account(utenteB)),
  ]);

  const descrivi = (esito: PromiseSettledResult<unknown>, chi: string) => {
    if (esito.status === "fulfilled") return `${chi}: RIESCE (riga inserita)`;
    const errore = esito.reason as { code?: string; message?: string };
    return `${chi}: FALLISCE — code=${errore?.code ?? "?"} · ${String(errore?.message ?? "").slice(0, 80)}`;
  };
  console.log(descrivi(esitoA, "utente A"));
  console.log(descrivi(esitoB, "utente B"));

  const righe = await db.execute(
    sql`SELECT "userId" FROM "account" WHERE "provider" = ${provider} AND "providerAccountId" = ${esterno}`,
  );
  const vincitori = righe.rows.map((x) => String(x.userId));
  console.log("[verifica] righe sullo stesso account esterno:", vincitori.length, "→", vincitori.join(", ") || "nessuna");

  // Cosa vede l'utente che perde: la chiamata dell'adapter rifiuta, NextAuth la
  // traduce nel suo errore di collegamento — nessuna sovrascrittura, nessun
  // silenzio sui dati: l'account esterno resta a chi l'ha collegato per primo.
  if (vincitori.length === 1) {
    console.log("[esito] INTEGRITÀ: una riga sola. Il secondo collegamento viene rifiutato dal database (violazione di chiave), e l'utente vede l'errore di collegamento di NextAuth — non una sovrascrittura.");
  } else {
    console.log("[esito] ⚠️ INTEGRITÀ VIOLATA: righe =", vincitori.length);
  }

  // Pulizia del collaudo (solo righe sintetiche, solo ramo).
  await db.execute(sql`DELETE FROM "account" WHERE "provider" = ${provider}`);
  await db.execute(sql`DELETE FROM "user" WHERE "id" IN (${utenteA}, ${utenteB})`);
  console.log("[pulizia] righe di collaudo tolte dal ramo");
  process.exit(0);
}

main().catch((e) => {
  console.error("[collaudo-97] fallito:", String(e).slice(0, 200));
  process.exit(1);
});
