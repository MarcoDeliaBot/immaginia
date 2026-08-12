import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";
import type { PlannerLivePageReferenceV1 } from "../src/features/planner/planner-live";

import { createPlannerExportRoute } from "../src/app/api/[[...route]]/planner-export";
import {
  PLANNER_CATALOG,
  applyPlannerCatalogTheme,
} from "../src/features/planner/planner-catalog";
import { generatePlannerExportPdf } from "../src/features/planner/planner-client";
import { plannerEntitlementsFromResolvedPlan } from "../src/features/planner/planner-entitlements";
import { PLANNER_FONT_ASSETS } from "../src/features/planner/planner-font-manifest";
import { inspectPlannerPdfBinary } from "../src/features/planner/planner-preflight";
import { defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";
import type { Piano } from "../src/features/subscriptions/piani";
import {
  createPlannerServerFontLoader,
  PlannerServerFontError,
} from "../src/lib/server/planner-font-loader";

const authenticated: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-export", email: "planner@example.test" },
  });
  await next();
};

const rejected: MiddlewareHandler = async (c) =>
  c.json({ error: "unauthorized" }, 401);

const entitlements = (paidPlan: Piano) => plannerEntitlementsFromResolvedPlan({
  piano: paidPlan,
  pagante: paidPlan,
  fonte: paidPlan === "gratis" ? "nessuna" : "stripe",
  scadeIl: null,
});

const jsonRequest = (body: unknown) => new Request("http://planner.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const noRateLimit = () => ({ allowed: true, remaining: 99, retryAfter: 1 });
const freeSlot = () => () => undefined;
const route = (dependencies: Parameters<typeof createPlannerExportRoute>[0] = {}) =>
  createPlannerExportRoute({
    consumeLimit: noRateLimit,
    acquireSlot: freeSlot,
    ...dependencies,
  });

const liveReference = (overrides: Partial<PlannerLivePageReferenceV1> = {}): PlannerLivePageReferenceV1 => {
  const slug = "pl_0123456789abcdef01234567";
  return {
    version: 1,
    livePageId: "live-page-server",
    slug,
    revision: 1,
    publicUrl: `https://attacker.example/planner/live/${slug}`,
    placement: "last",
    ...overrides,
  };
};

describe("route Planner export autenticata", () => {
  test("non genera senza sessione", async () => {
    let rendered = false;
    const app = route({
      authenticate: rejected,
      resolveEntitlements: async () => entitlements("ultra"),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({ spec: defaultPlannerSpec("it-IT") }));
    assert.equal(response.status, 401);
    assert.equal(rendered, false);
  });

  test("ricalcola firma e piano senza fidarsi del browser", async () => {
    let receivedAttribution = "";
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("gratis"),
      render: async (_spec, policy) => {
        receivedAttribution = policy.attribution;
        const buffer = new TextEncoder().encode("%PDF-1.4\n%%EOF").buffer;
        return { buffer, pageCount: 91, widthPt: 768, heightPt: 1024 };
      },
    });
    const response = await app.request(jsonRequest({ spec: defaultPlannerSpec("it-IT") }));
    assert.equal(response.status, 200);
    assert.equal(receivedAttribution, "made-with-immaginia");
    assert.equal(response.headers.get("X-Planner-Attribution"), "made-with-immaginia");
    assert.equal(response.headers.get("X-Planner-Page-Count"), "91");
  });

  test("rifiuta renderPolicy e campi superiori usati per togliere la firma", async () => {
    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("gratis"),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({
      spec: defaultPlannerSpec("it-IT"),
      renderPolicy: { attribution: "none" },
      paidPlan: "ultra",
    }));
    assert.equal(response.status, 400);
    assert.equal((await response.json() as { error: string }).error, "invalid-request");
    assert.equal(rendered, false);
  });

  test("rifiuta uno spec incompleto invece di inventare un Planner predefinito", async () => {
    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("gratis"),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({ spec: {} }));
    assert.equal(response.status, 400);
    assert.equal((await response.json() as { error: string }).error, "invalid-planner");
    assert.equal(rendered, false);
  });

  test("riconosce il tema premium anche con ID e provenienza cancellati", async () => {
    const premium = PLANNER_CATALOG.find((item) => item.id === "theme-editorial-noir-pro");
    assert.ok(premium && premium.kind === "theme");
    const spec = applyPlannerCatalogTheme(defaultPlannerSpec("it-IT"), premium);
    assert.ok(spec.customStyle);
    spec.customStyle.id = "tema-personale-finto";
    delete spec.customStyle.catalogItemId;
    delete spec.customStyle.catalogItemVersion;

    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("gratis"),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({ spec }));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "premium-required", requiredPlan: "pro" });
    assert.equal(rendered, false);
  });

  test("consente al piano Pro lo stesso tema premium con policy senza firma", async () => {
    const premium = PLANNER_CATALOG.find((item) => item.id === "theme-editorial-noir-pro");
    assert.ok(premium && premium.kind === "theme");
    const spec = applyPlannerCatalogTheme(defaultPlannerSpec("it-IT"), premium);
    let receivedAttribution = "";
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("pro"),
      render: async (_spec, policy) => {
        receivedAttribution = policy.attribution;
        return {
          buffer: new TextEncoder().encode("%PDF-1.4\n%%EOF").buffer,
          pageCount: 91,
          widthPt: 768,
          heightPt: 1024,
        };
      },
    });
    const response = await app.request(jsonRequest({ spec }));
    assert.equal(response.status, 200);
    assert.equal(receivedAttribution, "none");
  });

  test("ferma il body oltre il limite prima del rendering", async () => {
    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("ultra"),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const body = JSON.stringify({ spec: defaultPlannerSpec("it-IT"), padding: "x".repeat(350_000) });
    const response = await app.request(new Request("http://planner.test/", {
      method: "POST",
      headers: {
        "Content-Length": String(Buffer.byteLength(body)),
        "Content-Type": "application/json",
      },
      body,
    }));
    assert.equal(response.status, 413);
    assert.equal((await response.json() as { error: string }).error, "request-too-large");
    assert.equal(rendered, false);
  });

  test("un piano non verificabile restituisce 503 e non firma un PDF per errore", async () => {
    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => {
        throw new Error("database-offline");
      },
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({ spec: defaultPlannerSpec("it-IT") }));
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { error: string }).error, "planner-entitlements-unavailable");
    assert.equal(rendered, false);
  });

  test("Pagina viva: Gratis riceve 403 prima di qualunque lookup", async () => {
    let lookedUp = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("gratis"),
      resolveLiveReference: async () => {
        lookedUp = true;
        return { ok: false, error: "not-found" };
      },
    });
    const response = await app.request(jsonRequest({
      spec: { ...defaultPlannerSpec("it-IT"), livePage: liveReference() },
    }));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "premium-required", requiredPlan: "ultra" });
    assert.equal(lookedUp, false);
  });

  test("Pagina viva: Ultra rifiuta un riferimento alterato o di un altro proprietario", async () => {
    let rendered = false;
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("ultra"),
      resolveLiveReference: async () => ({ ok: false, error: "reference-mismatch" }),
      render: async () => {
        rendered = true;
        throw new Error("must-not-render");
      },
    });
    const response = await app.request(jsonRequest({
      spec: { ...defaultPlannerSpec("it-IT"), livePage: liveReference({ revision: 9 }) },
    }));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "invalid-live-page" });
    assert.equal(rendered, false);
  });

  test("Pagina viva: Ultra esporta solo l'URL canonico restituito dal server", async () => {
    const canonical = liveReference({
      publicUrl: "https://www.immaginia.com/planner/live/pl_0123456789abcdef01234567",
    });
    let renderedUrl = "";
    const app = route({
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("ultra"),
      resolveLiveReference: async () => ({ ok: true, reference: canonical }),
      render: async (spec) => {
        renderedUrl = spec.livePage?.publicUrl ?? "";
        return {
          buffer: new TextEncoder().encode("%PDF-1.4\n%%EOF").buffer,
          pageCount: 91,
          widthPt: 768,
          heightPt: 1024,
        };
      },
    });
    const response = await app.request(jsonRequest({
      spec: { ...defaultPlannerSpec("it-IT"), livePage: liveReference() },
    }));
    assert.equal(response.status, 200);
    assert.equal(renderedUrl, canonical.publicUrl);
  });

  test("rate limit e concorrenza rispondono 429 con Retry-After", async () => {
    const common = {
      authenticate: authenticated,
      resolveEntitlements: async () => entitlements("pro"),
    };
    const limited = createPlannerExportRoute({
      ...common,
      consumeLimit: () => ({ allowed: false, remaining: 0, retryAfter: 37 }),
      acquireSlot: freeSlot,
    });
    const limitedResponse = await limited.request(jsonRequest({ spec: defaultPlannerSpec("it-IT") }));
    assert.equal(limitedResponse.status, 429);
    assert.equal(limitedResponse.headers.get("Retry-After"), "37");

    const busy = createPlannerExportRoute({
      ...common,
      consumeLimit: noRateLimit,
      acquireSlot: () => null,
    });
    const busyResponse = await busy.request(jsonRequest({ spec: defaultPlannerSpec("it-IT") }));
    assert.equal(busyResponse.status, 429);
    assert.equal(busyResponse.headers.get("Retry-After"), "10");
  });
});

describe("font Planner lato server", () => {
  const temporaryRoots: string[] = [];
  after(async () => {
    for (const root of temporaryRoots) await rm(root, { recursive: true, force: true });
  });

  test("legge il TTF dal filesystem e verifica l'hash del manifest", async () => {
    const loader = createPlannerServerFontLoader(path.resolve("public"));
    const asset = PLANNER_FONT_ASSETS["noto-sans"];
    const data = await loader(asset);
    assert.equal(data.byteLength, asset.bytes);
  });

  test("carica soltanto il font richiesto e riusa la copia verificata", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "immaginia-planner-font-lazy-"));
    temporaryRoots.push(root);
    const targetDirectory = path.join(root, "planner-fonts");
    await mkdir(targetDirectory, { recursive: true });
    const asset = PLANNER_FONT_ASSETS["noto-sans-arabic"];
    const target = path.join(targetDirectory, asset.file);
    await copyFile(path.resolve("public", asset.url.replace(/^\/+/, "")), target);

    // Nessuno degli altri sei TTF esiste in questo banco: un caricamento eager
    // fallirebbe. Dopo la prima lettura rimuoviamo anche il file richiesto; la
    // seconda deve usare esclusivamente la copia gia verificata in memoria.
    const loader = createPlannerServerFontLoader(root);
    const first = await loader(asset);
    await rm(target);
    const second = await loader(asset);
    assert.equal(first.byteLength, asset.bytes);
    assert.strictEqual(second, first);
  });

  test("blocca un TTF alterato anche se nome e dimensione restano uguali", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "immaginia-planner-font-"));
    temporaryRoots.push(root);
    const targetDirectory = path.join(root, "planner-fonts");
    await mkdir(targetDirectory, { recursive: true });
    const asset = PLANNER_FONT_ASSETS["noto-sans"];
    const source = path.resolve("public", asset.url.replace(/^\/+/, ""));
    const target = path.join(targetDirectory, asset.file);
    await copyFile(source, target);
    const corrupted = await readFile(target);
    corrupted[Math.floor(corrupted.length / 2)] ^= 1;
    await writeFile(target, corrupted);

    const loader = createPlannerServerFontLoader(root);
    await assert.rejects(
      () => loader(asset),
      (error: unknown) => error instanceof PlannerServerFontError
        && error.code === "planner-font-integrity-mismatch",
    );
  });
});

test("la route genera davvero i PDF da 91 e 456 pagine", { timeout: 120_000 }, async () => {
  const app = route({
    authenticate: authenticated,
    resolveEntitlements: async () => entitlements("pro"),
  });

  for (const includeDays of [false, true]) {
    const spec = {
      ...defaultPlannerSpec("it-IT"),
      startMonth: "2027-01",
      includeDays,
    };
    const expected = includeDays ? 456 : 91;
    const response = await app.request(jsonRequest({ spec }));
    assert.equal(response.status, 200, await response.clone().text());
    assert.equal(response.headers.get("Content-Type"), "application/pdf");
    assert.equal(response.headers.get("X-Planner-Page-Count"), String(expected));
    assert.equal(response.headers.get("X-Planner-Attribution"), "none");
    const buffer = await response.arrayBuffer();
    const report = inspectPlannerPdfBinary(buffer, spec);
    assert.equal(report.ready, true);
    assert.equal(report.detectedPages, expected);
  }
});

test("l'export KDP server conserva il QR ma forza l'assenza di link", { timeout: 120_000 }, async () => {
  const slug = "pl_0123456789abcdef01234567";
  const app = route({
    authenticate: authenticated,
    resolveEntitlements: async () => entitlements("ultra"),
    resolveLiveReference: async (_ownerId, reference) => ({
      ok: true,
      reference: {
        ...reference,
        publicUrl: `https://www.immaginia.com/planner/live/${reference.slug}`,
      },
    }),
  });
  const rawSpec = {
    ...defaultPlannerSpec("it-IT"),
    title: "Planner KDP server",
    startMonth: "2027-01",
    profile: "kdp" as const,
    format: "kdp-6x9" as const,
    hyperlinks: true,
    bookmarks: true,
    calendarLinks: true,
    includeWeeks: false,
    includeTrackers: false,
    notesPages: 1,
    livePage: {
      version: 1 as const,
      livePageId: "live-page-server",
      slug,
      revision: 1,
      publicUrl: `https://www.immaginia.com/planner/live/${slug}`,
      placement: "last" as const,
    },
  };
  const response = await app.request(jsonRequest({ spec: rawSpec }));
  assert.equal(response.status, 200, await response.clone().text());
  const buffer = await response.arrayBuffer();
  const source = new TextDecoder("latin1").decode(buffer);
  assert.doesNotMatch(source, /\/Subtype\s*\/Link\b/);
  assert.doesNotMatch(source, /\/URI\b/);
  assert.doesNotMatch(source, /\/Subtype\s*\/Image\b/);

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = `${fileURLToPath(
    new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url),
  ).replaceAll("\\", "/").replace(/\/$/, "")}/`;
  const document = await pdfjs.getDocument({
    // pdf.js puo trasferire (e quindi staccare) il buffer che riceve: usiamo
    // una copia per poter eseguire anche il preflight binario sul PDF originale.
    data: new Uint8Array(buffer.slice(0)),
    standardFontDataUrl,
  }).promise;
  try {
    const livePage = await document.getPage(document.numPages);
    const content = await livePage.getTextContent();
    const text = content.items
      .filter((item): item is typeof item & { str: string } => "str" in item)
      .map((item) => item.str)
      .join(" ");
    assert.match(text, /PAGINA VIVA/);
    assert.match(text, /immaginia\.com\/planner\/live/);
  } finally {
    await document.destroy();
  }
  assert.equal(inspectPlannerPdfBinary(buffer, normalizePlannerSpec(rawSpec)).ready, true);
});

test("la route di produzione usa il risolutore commerciale fallibile", async () => {
  const entitlementSource = await readFile("src/lib/server/planner-entitlements.ts", "utf8");
  const routeSource = await readFile("src/app/api/[[...route]]/planner-export.ts", "utf8");
  assert.match(entitlementSource, /plannerExportEntitlementsForUser[\s\S]*pianoDiAffidabile/);
  assert.match(routeSource, /plannerExportEntitlementsForUser/);
  assert.doesNotMatch(routeSource, /dependencies\.resolveEntitlements \?\? plannerEntitlementsForUser/);
});

test("il client account invia solo lo spec e conserva il preflight a valle", async () => {
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  let sent: unknown;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { body: { dataset: { auth: "1" } } },
  });
  globalThis.fetch = async (_input, init) => {
    sent = JSON.parse(String(init?.body)) as unknown;
    return new Response(new TextEncoder().encode("%PDF-1.4\n%%EOF"), {
      headers: {
        "Content-Type": "application/pdf",
        "X-Planner-Height-Pt": "1024",
        "X-Planner-Page-Count": "91",
        "X-Planner-Width-Pt": "768",
      },
    });
  };
  try {
    const result = await generatePlannerExportPdf(defaultPlannerSpec("it-IT"));
    assert.equal(result.pageCount, 91);
    assert.deepEqual(Object.keys(sent as Record<string, unknown>), ["spec"]);
    assert.equal("renderPolicy" in (sent as Record<string, unknown>), false);
  } finally {
    globalThis.fetch = originalFetch;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: originalDocument,
    });
  }
});
