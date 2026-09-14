import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync as leggiSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { intenzioneDi } from "../src/lib/server/versioni-intenzione";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 288-r (LETTERA 394): LE VERSIONI RICORDANO L'INTENZIONE.
//
// `project_version` salva anche unità di misura e densità: una versione
// aperta anni dopo si presenta con l'intenzione che aveva. Le versioni
// vecchie (NULL) ereditano quella attuale del progetto — dichiarato.
//
// Le prove: (a) la migrazione 0018 gira DUE VOLTE su un banco PGlite con la
// tabella vecchia — idempotente, e le colonne ci restano; (b) l'apertura di
// una versione VECCHIA eredita l'intenzione attuale, quella NUOVA resta
// fedele alla sua; (c) la lettura nella rotta passa dall'eredità (sorgente).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const SQL_0018 = readFileSync(
  path.join(RADICE, "drizzle", "0018_versioni_intenzione.sql"),
  "utf8",
);

describe("394: la migrazione 0018 è idempotente (su banco vero PGlite)", () => {
  test("due corse di fila su tabella vecchia: niente errori, colonne presenti", async () => {
    const db = new PGlite();
    await db.waitReady;
    try {
      // la tabella COM'ERA prima della 0018 (senza intenzione)
      await db.exec(`CREATE TABLE "project_version" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
        "name" text NOT NULL, "json" text NOT NULL, "width" integer NOT NULL,
        "height" integer NOT NULL, "thumbnailUrl" text,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )`);
      // via le righe di commento RIGA PER RIGA: il primo statement inizia con
      // l'intestazione, e filtrare a chunk interi scartava l'ALTER intero
      const statement = SQL_0018
        .split("\n")
        .filter((riga) => !riga.trim().startsWith("--"))
        .join("\n");
      // PRIMA corsa: le colonne nascono
      await db.exec(statement);
      // SECONDA corsa: idempotente, nessun errore
      await db.exec(statement);
      const colonne = (await db.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns WHERE table_name = 'project_version'`,
      )).rows.map((r) => r.column_name);
      assert.ok(colonne.includes("unitaMisura"), "unitaMisura c'è");
      assert.ok(colonne.includes("dpi"), "dpi c'è");
    } finally { await db.close(); }
  });
});

describe("394: l'apertura di una versione vecchia e di una nuova", () => {
  const attuale = { unitaMisura: "cm", dpi: 300 };
  const vecchia = { unitaMisura: null, dpi: null };
  const nuova = { unitaMisura: "px", dpi: 96 };

  test("versione VECCHIA (NULL): eredita l'intenzione attuale (cm a 300 DPI)", () => {
    assert.deepEqual(intenzioneDi(vecchia, attuale), { unitaMisura: "cm", dpi: 300 });
  });

  test("versione NUOVA: resta fedele all'intenzione che aveva", () => {
    assert.deepEqual(intenzioneDi(nuova, attuale), { unitaMisura: "px", dpi: 96 });
  });

  test("l'eredità è per campo: una vecchia con solo i dpi li conserva", () => {
    assert.deepEqual(
      intenzioneDi({ unitaMisura: null, dpi: 150 }, attuale),
      { unitaMisura: "cm", dpi: 150 },
    );
  });

  test("l'intenzione è DETTA dalla rotta: la lettura passa dall'eredità (sorgente)", () => {
    const rotta = leggiSync(
      path.join(RADICE, "src", "app", "api", "[[...route]]", "projects.ts"),
      "utf8",
    );
    assert.ok(rotta.includes("intenzioneDi("), "la lettura usa l'eredità dichiarata");
    assert.ok(rotta.includes("unitaMisura: projectVersions.unitaMisura"), "la lettura legge l'intenzione registrata");
    assert.ok(rotta.includes("unitaMisura: progetto.unitaMisura"), "l'istantanea la fotografa");
  });

  test("anche gli altri due scrittori (collaborazione) fotografonto l'intenzione", () => {
    const collab = leggiSync(
      path.join(RADICE, "src", "app", "api", "[[...route]]", "collaboration.ts"),
      "utf8",
    );
    assert.equal(collab.split("unitaMisura: project.unitaMisura").length - 1, 2, "i due scrittori la fotografano");
  });
});
