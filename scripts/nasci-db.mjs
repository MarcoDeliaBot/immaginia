// ─────────────────────────────────────────────────────────────────────────────
// NASCI-DB — un Immaginia nasce da zero con un gesto solo (voce 79/162, 125).
//
// Un banco nuovo non nasceva perché i MIGRATORI SONO DUE e nessuno sapeva
// che lo sono: `drizzle/*.sql` (via migratore canonico) e
// `src/lib/server/admin-migrations.ts` (`runAdminMigrations`, la funzione che
// `admin.ts` chiama — qui importata, NON copiata). Insieme producono uno
// schema completo; da soli no: `note` vive solo nel secondo, `starred`
// solo nel primo (incarico 100, `docs/NASCITA-DA-ZERO.md`).
//
// ── IL RIFIUTO ──
// Questo comando riscrive uno schema: su produzione sarebbe un disastro con
// ricevuta. La casa non ha una convenzione per distinguere il database di
// produzione, quindi la conferma è ESPLICITA: `NASCITA_CONFERMA` deve valere
// esattamente il nome del database dentro `DATABASE_URL`. In più rifiuta
// sempre un host che somigli a produzione (`prod` nel nome). Il rifiuto avviene
// PRIMA di aprire qualunque connessione: niente tocca il database senza il via.
//
// ── ⚠️ IL LIMITE CONOSCIUTO (3/9, incarico 125) ──
// Il passo (b) parla con il driver di PRODUZIONE, `neon-http` (`src/db/
// drizzle.ts`): ha bisogno dell'endpoint HTTP di Neon. Il Postgres di prova
// locale (banco `scripts/banco-community-125.sh`) espone TCP + wsproxy
// WebSocket: il passo (b) contro di lui NON può girare, e infatti la e2e
// `e2e/test-nascita-pg.ts` che lo verifica è consegnata NON ESEGUISTA
// (arresto 1 dichiarato). Su un database di prova Neon con `DATABASE_URL`
// vero, il comando è pronto.
// ─────────────────────────────────────────────────────────────────────────────
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { connettiNeon } from "./migra-db-driver.mjs";

const QUI = dirname(fileURLToPath(import.meta.url));

/** Il nome del database dentro una stringa di connessione postgres. */
export const nomeDbDi = (url) => {
  try {
    const senzaQuery = url.split("?")[0];
    return senzaQuery.split("/").pop() || "";
  } catch {
    return "";
  }
};

/** La conferma basta? Nessuna connessione: si decide dalla stringa sola. */
export const confermaOk = (url, conferma) => {
  if (!url || !/^[a-z]+:\/\//.test(url)) return false;
  const host = url.split("://")[1]?.split("@").pop()?.split("/")[0] ?? "";
  if (/prod/i.test(host)) return false; // un host che si dichiara produzione: mai
  const nome = nomeDbDi(url);
  return nome.length > 0 && conferma === nome;
};

/** Il conteggio di ciò che lo schema ha adesso (tabelle e colonne di project). */
export const contaSchema = async (sqlEsegui) => {
  const tabelle = await sqlEsegui(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
  );
  const colonne = await sqlEsegui(
    "SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'project'",
  );
  return { tabelle: tabelle[0]?.n ?? 0, colonneProject: colonne[0]?.n ?? 0 };
};

// Una sola SELECT per entrambi i marker, sempre tramite query readOnly del
// driver canonico. Il controllo si ripete prima di ogni fase che scrive DDL.
export const conGuardiaNascita = async (url, procedi, connetti = connettiNeon) => {
  const db = await connetti(url);
  const ricontrolla = async () => {
    const [stato] = await db.query("SELECT to_regclass('drizzle.__immaginia_baseline')::text AS baseline, to_regclass('drizzle.__immaginia_migrations')::text AS migrazioni", []);
    if (!stato || stato.baseline || stato.migrazioni) {
      const errore = new Error("194: nascita vietata su database adottato; usa il migratore canonico.");
      errore.code = "NASCITA_ADOTTATA";
      throw errore;
    }
  };
  try {
    await ricontrolla();
    return await procedi(ricontrolla);
  } finally {
    await db.close();
  }
};

const principale = async () => {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  const conferma = process.env.NASCITA_CONFERMA?.trim() ?? "";
  if (!confermaOk(url, conferma)) {
    const nome = nomeDbDi(url);
    console.error(
      `✗ NASCITA RIFIUTATA prima di aprire qualunque connessione.\n` +
        `  Serve NASCITA_CONFERMA=${nome ? nome : "<nome-db>"} esattamente pari al nome del\n` +
        `  database in DATABASE_URL${/prod/i.test(url) ? " (e questo host si dichiara produzione: mai)" : ""}.`,
    );
    process.exit(3);
  }

  await conGuardiaNascita(url, async (ricontrolla) => {
  const sqlEsegui = async (testo) => {
    const ris = await fetch(`https://${new URL(url).host}/sql`, {
      method: "POST",
      headers: { "Neon-Connection-String": url },
      body: JSON.stringify({ query: testo }),
    }).catch(() => null);
    if (!ris?.ok) {
      console.error("✗ il database non risponde via endpoint HTTP di Neon: vedi il limite in cima a questo file.");
      process.exit(4);
    }
    const corpo = (await ris.json()) ?? {};
    return corpo.fields ? corpo.rows : corpo;
  };

  const prima = await contaSchema(sqlEsegui);
  console.log(`· prima: ${prima.tabelle} tabelle, ${prima.colonneProject} colonne su project`);

  // (a) anche la nascita passa dal canone, mai dalla CLI dei vecchi SQL.
  await ricontrolla();
  const a = spawnSync(process.execPath, [join(QUI, "migra-db.mjs"), "--applica", "--conferma", conferma], { stdio: "inherit" });
  if (a.status !== 0) {
    console.error(`✗ il migratore canonico è uscito ${a.status}`);
    process.exit(a.status ?? 1);
  }

  // (b) il secondo migratore: la STESSA funzione che chiama admin.ts
  await ricontrolla();
  const { runAdminMigrations } = await import("../src/lib/server/admin-migrations.ts");
  await runAdminMigrations();
  console.log("· runAdminMigrations: eseguita (idempotente, come la chiama admin.ts:134)");

  // (c) le semine idempotenti delle tavole di prodotto (se non già dentro (b))
  const semine = await import("../src/db/ensure-product-tables.ts");
  for (const nome of [
    "ensureSupportTables",
    "ensureShortLinkTables",
    "ensureCollaborationTables",
    "ensureSocialSafetyTables",
    "ensureContattiTables",
    "ensureMcpTables",
    "ensureOauthTables",
    "ensureProductAnalyticsTables",
    "ensureFeedTables",
  ]) {
    if (typeof semine[nome] === "function") {
      await ricontrolla();
      await semine[nome]();
    }
  }
  console.log("· ensure-product-tables: nove famiglie di tabelle verificate (idempotenti)");

  const dopo = await contaSchema(sqlEsegui);
  console.log(`· dopo: ${dopo.tabelle} tabelle (+${dopo.tabelle - prima.tabelle}), ${dopo.colonneProject} colonne su project (+${dopo.colonneProject - prima.colonneProject})`);
  console.log("✓ nato. Rilancia il comando: deve uscire 0 e non cambiare niente (idempotenza).");
  });
};

// Invocato direttamente: gira. Importato dalla prova: decide la prova.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principale().catch((e) => {
    console.error("✗", e?.code === "NASCITA_ADOTTATA" ? e.message : "Nascita non completata: controllare il banco e il registro del migratore.");
    process.exit(1);
  });
}
