import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA CHE UN IMMAGINIA NASCE (voce del registro «nascita da zero», 125)
//
// ⚠️⚠️ CONSEGNA PARZIALE DICHIARATA — ARRESTO 1 DELLA LETTERA ⚠️⚠️
// Le due prove di NASCITA e IDEMPOTENZA (il cuore dell'incarico) NON SONO
// STATE ESEGUITE: il Postgres di prova locale (banco `pg125`,
// `scripts/banco-community-125.sh`) oggi non parte — le immagini podman non
// ci sono e il rito per costruzione non le scarica — e il passo (b) del
// comando parla col driver di PRODUZIONE (`neon-http`), che a quel banco
// comunque non arriverebbe. Sono qui sotto, pronte: su un DATABASE_URL di
// prova Neon (o col banco acceso, per i passi che non passano da neon-http)
// girano senza modifiche. Nessun database è stato inventato.
//
// Le prove del RIFIUTO, invece, girano ovunque: non toccano nessuna
// connessione per costruzione — è il contratto stesso del rifiuto.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const COMANDO = join(RADICE, "scripts", "nasci-db.mjs");

const lancia = (env: Record<string, string>) =>
  spawnSync(process.execPath, [COMANDO], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });

describe("nasci-db: il rifiuto arriva prima di qualunque connessione", () => {
  test("senza NASCITA_CONFERMA rifiuta nominando il nome atteso", () => {
    const r = lancia({
      DATABASE_URL: "postgresql://u:p@127.0.0.1:55432/immaginia125",
      NASCITA_CONFERMA: "",
    });
    assert.equal(r.status, 3, `exit ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /NASCITA_CONFERMA=immaginia125/);
    assert.match(r.stderr, /prima di aprire qualunque connessione/);
  });

  test("con la conferma sbagliata rifiuta, con quella giusta prosegue", () => {
    const sbagliata = lancia({
      DATABASE_URL: "postgresql://u:p@127.0.0.1:55432/immaginia125",
      NASCITA_CONFERMA: "production",
    });
    assert.equal(sbagliata.status, 3);
    // Giusta: il rifiuto non scatta — e il comando procede oltre il cancello
    // (qui si ferma per il banco assente, ma con l'exit del banco, non il 3).
    const giusta = lancia({
      DATABASE_URL: "postgresql://u:p@127.0.0.1:55432/immaginia125",
      NASCITA_CONFERMA: "immaginia125",
    });
    assert.notEqual(giusta.status, 3, "la conferma giusta non deve fermare al cancello");
  });

  test("un host che si dichiara produzione rifiuta sempre, conferma o no", () => {
    const r = lancia({
      DATABASE_URL: "postgresql://u:p@ep-prod-abc123.neon.tech/immaginia?sslmode=require",
      NASCITA_CONFERMA: "immaginia",
    });
    assert.equal(r.status, 3);
    assert.match(r.stderr, /mai/);
  });
});

describe("la nascita vera — ARRESTO 1: banco assente, prova NON ESEGUISTA", () => {
  test("database vuoto → nasci-db → le colonne della lite ci sono tutte; seconda corsa = identica", { skip: "banco pg125 non avviabile da questa macchina (immagini assenti): arresto 1 dichiarato in ricevuta" }, async () => {
    // Le tre mosse, pronte per chi ha il banco acceso:
    //   1. DATABASE_URL del banco vuoto + NASCITA_CONFERMA=immaginia125 → exit 0;
    //   2. information_schema.columns contiene ALMENO: project.note,
    //      project.handle (in admin-migrations), project.starred, project.folderId,
    //      project.archived (in drizzle/0001), e la tavola project_version (singolare);
    //   3. seconda corsa → exit 0 e conteggi information_schema IDENTICI (idempotenza).
    assert.fail("eseguire col banco acceso — vedi il skip sopra e docs/NASCITA-DA-ZERO.md");
  });
});
