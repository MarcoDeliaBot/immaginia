import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { createPlannerCustomStyle } from "../src/features/planner/planner-style";
import {
  createPlannerPrivateSnapshot,
  createPlannerPublicationSnapshot,
  plannerStyleDeletionDecision,
  registerPlannerPublicationCopyEvent,
  withdrawPlannerPublicationSnapshot,
} from "../src/lib/server/planner-style-cloud";

const privateStyle = () => createPlannerPrivateSnapshot(
  createPlannerCustomStyle("studio", "botanical", "Il mio tema", "client-id"),
  "owner-a",
  1_000,
  { id: "style-a" },
)!;

test("ripubblicare aggiorna lo snapshot attivo senza cambiare identita o contatori", () => {
  const sourceV1 = privateStyle();
  const first = createPlannerPublicationSnapshot(sourceV1, 2_000, {
    id: "publication-a",
    actorId: "owner-a",
    expectedStyleRevision: 1,
  });
  assert.ok(first);

  const sourceV2 = structuredClone(sourceV1);
  sourceV2.revision = 2;
  sourceV2.style.revision = 2;
  sourceV2.style.palette.accent = "#235789";
  const republished = createPlannerPublicationSnapshot(sourceV2, 3_000, {
    id: first.id,
    actorId: "owner-a",
    expectedStyleRevision: 2,
    previousRevision: first.revision,
    previousCopyCount: 9,
  });

  assert.ok(republished);
  assert.equal(republished.id, first.id);
  assert.equal(republished.snapshotRevision, 2);
  assert.equal(republished.revision, 2);
  assert.equal(republished.copyCount, 9);
  assert.equal(republished.style.palette.accent, "#235789");
  assert.notEqual(republished.style, sourceV2.style);
  assert.equal(first.snapshotRevision, 1, "la prima fotografia resta immutata");
});

test("uno stile pubblico va ritirato esplicitamente prima di poterlo cancellare", () => {
  const source = privateStyle();
  const publication = createPlannerPublicationSnapshot(source, 2_000, {
    id: "publication-a",
    actorId: "owner-a",
    expectedStyleRevision: 1,
  });
  assert.ok(publication);

  assert.equal(
    plannerStyleDeletionDecision(source, publication, "owner-a", 1),
    "published-style",
  );
  assert.equal(
    plannerStyleDeletionDecision(source, publication, "intruder", 1),
    "not-found",
  );
  assert.equal(
    plannerStyleDeletionDecision(source, publication, "owner-a", 99),
    "revision-conflict",
  );

  const withdrawn = withdrawPlannerPublicationSnapshot(publication, "owner-a", 1, 3_000);
  assert.ok(withdrawn);
  assert.equal(plannerStyleDeletionDecision(source, withdrawn, "owner-a", 1), "delete");
});

test("ricopiare con lo stesso account non gonfia il contatore", () => {
  const publication = createPlannerPublicationSnapshot(privateStyle(), 2_000, {
    id: "publication-a",
    actorId: "owner-a",
    expectedStyleRevision: 1,
  });
  assert.ok(publication);

  const first = registerPlannerPublicationCopyEvent(publication, [], "reader-a", 3_000);
  assert.ok(first);
  assert.equal(first.firstCopy, true);
  assert.equal(first.copyCount, 1);

  const repeated = registerPlannerPublicationCopyEvent(
    { ...publication, copyCount: first.copyCount },
    [first.event],
    "reader-a",
    4_000,
  );
  assert.ok(repeated);
  assert.equal(repeated.firstCopy, false);
  assert.equal(repeated.copyCount, 1);
  assert.equal(repeated.event.firstCopiedAt, 3_000);
});

test("due account diversi producono due conteggi", () => {
  const publication = createPlannerPublicationSnapshot(privateStyle(), 2_000, {
    id: "publication-a",
    actorId: "owner-a",
    expectedStyleRevision: 1,
  });
  assert.ok(publication);
  const first = registerPlannerPublicationCopyEvent(publication, [], "reader-a", 3_000);
  assert.ok(first);
  const second = registerPlannerPublicationCopyEvent(
    { ...publication, copyCount: first.copyCount },
    [first.event],
    "reader-b",
    4_000,
  );
  assert.ok(second);
  assert.equal(second.firstCopy, true);
  assert.equal(second.copyCount, 2);
});

test("il contratto database rende idempotenti anche due richieste concorrenti", () => {
  const migration = readFileSync(new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8");
  const route = readFileSync(new URL("../src/app/api/[[...route]]/planner-styles.ts", import.meta.url), "utf8");
  assert.match(migration, /PRIMARY KEY \("publicationId", "userId"\)/);
  assert.match(route, /WHERE "id" = \$\{publicationId\} AND "withdrawnAt" IS NULL\s+FOR UPDATE/);
  assert.match(route, /ON CONFLICT \("publicationId", "userId"\) DO NOTHING/);
  assert.match(route, /if \(copyEvent\) \{[\s\S]*SET "copyCount" = "copyCount" \+ 1/);
});

test("una pubblicazione ritirata non registra copie", () => {
  const publication = createPlannerPublicationSnapshot(privateStyle(), 2_000, {
    id: "publication-a",
    actorId: "owner-a",
    expectedStyleRevision: 1,
  });
  assert.ok(publication);
  const withdrawn = withdrawPlannerPublicationSnapshot(publication, "owner-a", 1, 3_000);
  assert.ok(withdrawn);
  assert.equal(registerPlannerPublicationCopyEvent(withdrawn, [], "reader-a", 4_000), null);
});
