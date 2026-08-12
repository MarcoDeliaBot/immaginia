import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  createPlannerLivePublicUrl,
  createPlannerLiveSnapshot,
  generatePlannerLiveSlug,
  isPlannerLiveSlug,
  normalizePlannerLiveContent,
  normalizePlannerLiveReference,
} from "../src/features/planner/planner-live";
import {
  appendPlannerLiveRevision,
  decidePlannerLiveMutation,
  projectPlannerLivePublicPage,
} from "../src/lib/server/planner-live";
import { normalizePlannerDocumentSpec } from "../src/features/planner/planner-document";
import { defaultPlannerSpec } from "../src/features/planner/planner-spec";

const slug = "pl_0123456789abcdef01234567";

test("pagina viva: lo slug e casuale, stabile nel formato e non deriva da PII", () => {
  const generated = generatePlannerLiveSlug(() => "01234567-89ab-cdef-0123-456789abcdef");
  assert.equal(generated, slug);
  assert.equal(isPlannerLiveSlug(generated), true);
  assert.doesNotMatch(generated, /marco|email|planner-2027/i);
  assert.equal(isPlannerLiveSlug("marco-rossi"), false);
});

test("pagina viva: l'URL canonico accetta HTTPS e preview LAN, mai query o redirect", () => {
  assert.equal(
    createPlannerLivePublicUrl(slug, "https://www.immaginia.com/qualunque"),
    `https://www.immaginia.com/planner/live/${slug}`,
  );
  assert.equal(
    createPlannerLivePublicUrl(slug, "http://192.168.1.104:3110"),
    `http://192.168.1.104:3110/planner/live/${slug}`,
  );
  assert.throws(() => createPlannerLivePublicUrl(slug, "http://example.com"));

  const valid = normalizePlannerLiveReference({
    version: 1,
    livePageId: "live-page-123",
    slug,
    revision: 2,
    publicUrl: `https://www.immaginia.com/planner/live/${slug}`,
    placement: "last",
  });
  assert.ok(valid);
  assert.equal(normalizePlannerLiveReference({
    ...valid,
    publicUrl: `https://www.immaginia.com/planner/live/${slug}?next=https://evil.example`,
  }), undefined);
});

test("pagina viva: il contenuto pubblico ignora campi URL/PII strutturali non previsti", () => {
  const content = normalizePlannerLiveContent({
    title: "  Novita   Planner  ",
    intro: "Prima riga\r\nSeconda riga",
    accentColor: "#12abEF",
    redirectUrl: "https://evil.example",
    ownerEmail: "privato@example.test",
    sections: [{ id: "Info!", title: "Avviso", body: "Testo" }],
  });
  assert.deepEqual(content, {
    title: "Novita Planner",
    intro: "Prima riga\nSeconda riga",
    accentColor: "#12ABEF",
    sections: [{ id: "info", title: "Avviso", body: "Testo" }],
  });
  assert.equal("redirectUrl" in content, false);
  assert.equal("ownerEmail" in content, false);
});

test("pagina viva: il documento Planner conserva il riferimento versionato", () => {
  const livePage = {
    version: 1 as const,
    livePageId: "live-page-123",
    slug,
    revision: 2,
    publicUrl: `https://www.immaginia.com/planner/live/${slug}`,
    placement: "last" as const,
  };
  const parsed = normalizePlannerDocumentSpec({
    ...defaultPlannerSpec("it-IT"),
    livePage,
  });
  assert.deepEqual(parsed?.livePage, { ...livePage, label: undefined });
});

test("pagina viva: solo il proprietario con la revisione corrente puo aggiungere", () => {
  const state = { ownerId: "owner-a", status: "active" as const, currentRevision: 3 };
  assert.equal(decidePlannerLiveMutation(state, "owner-a", 3), "append");
  assert.equal(decidePlannerLiveMutation(state, "owner-b", 3), "not-found");
  assert.equal(decidePlannerLiveMutation(state, "owner-a", 2), "revision-conflict");
  assert.equal(decidePlannerLiveMutation({ ...state, status: "retired" }, "owner-a", 3), "retired");
});

test("pagina viva: aggiornare crea una nuova fotografia e lascia intatta la precedente", () => {
  const firstSnapshot = createPlannerLiveSnapshot({ title: "Versione uno" }, "active", 1_000);
  const first = {
    ownerId: "owner-a",
    slug,
    status: "active" as const,
    currentRevision: 1,
    snapshot: firstSnapshot,
    updatedAt: firstSnapshot.createdAt,
  };
  const second = appendPlannerLiveRevision(
    first,
    "owner-a",
    1,
    { kind: "update", content: { title: "Versione due" } },
    2_000,
  );
  assert.ok(second);
  assert.equal(second.currentRevision, 2);
  assert.equal(second.snapshot.content.title, "Versione due");
  assert.equal(first.snapshot.content.title, "Versione uno");
  assert.notEqual(second.snapshot, first.snapshot);
});

test("pagina viva: il ritiro conserva lo slug ma non espone piu lo snapshot", () => {
  const snapshot = createPlannerLiveSnapshot({ title: "Contenuto privato dopo il ritiro" }, "retired", 3_000);
  const projected = projectPlannerLivePublicPage({
    slug,
    status: "retired",
    currentRevision: 4,
    snapshot,
    updatedAt: snapshot.createdAt,
  });
  assert.equal(projected.slug, slug);
  assert.equal(projected.status, "retired");
  assert.equal("snapshot" in projected, false);
});

test("pagina viva: migrazione, API e route rispettano il contratto di sicurezza", () => {
  const migration = readFileSync(new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8");
  const store = readFileSync(new URL("../src/lib/server/planner-live-store.ts", import.meta.url), "utf8");
  const api = readFileSync(new URL("../src/app/api/[[...route]]/planner-live.ts", import.meta.url), "utf8");
  const page = readFileSync(new URL("../src/app/planner/live/[slug]/page.tsx", import.meta.url), "utf8");

  assert.match(migration, /CREATE TABLE IF NOT EXISTS "planner_live_revision"/);
  assert.match(migration, /const v57 = async/);
  assert.match(migration, /await v56\(\);\s*await v57\(\);/);
  assert.match(migration, /REFERENCES "planner_document"\("id"\) ON DELETE CASCADE/);
  assert.match(migration, /BEFORE UPDATE ON "planner_live_revision"/);
  const v57Start = migration.indexOf("const v57 = async");
  const v57End = migration.indexOf("const v48 = async", v57Start);
  assert.ok(v57Start >= 0 && v57End > v57Start);
  assert.doesNotMatch(migration.slice(v57Start, v57End), /CREATE TABLE IF NOT EXISTS "planner_document"/);
  assert.match(store, /FROM "planner_document"[\s\S]*"userId" = \$\{userId\}/);
  assert.match(store, /d\."deletedAt" AS "plannerDeletedAt"/);
  assert.match(store, /status: row\.plannerDeletedAt \? "retired" : row\.status/);
  assert.match(api, /\.use\("\*", verifyAuth\(\)\)/);
  assert.match(api, /expectedRevision/);
  assert.match(api, /\/:id\/retire/);
  assert.doesNotMatch(page, /redirect\s*\(/);
  assert.doesNotMatch(page, /ownerId|plannerDocumentId|email/i);
});

test("pagina viva: la route API aggregata si inizializza davvero", async () => {
  // Variabile intenzionale: il gate e' runtime. Il controllo TypeScript mirato
  // non deve trasformarsi nel typecheck di tutte le rotte storiche dell'app.
  const aggregatedRouteModule = "../src/app/api/[[...route]]/route";
  const route = await import(aggregatedRouteModule);
  assert.equal(typeof route.GET, "function");
  assert.equal(typeof route.POST, "function");
  assert.equal(typeof route.PATCH, "function");
  assert.equal(typeof route.DELETE, "function");
});
