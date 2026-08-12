import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  ETSY_DIGITAL_FILE_LIMIT_BYTES,
  ETSY_DIGITAL_FILENAME_LIMIT,
  ETSY_DIGITAL_FILENAME_PATTERN,
  buildPlannerEtsyPackage,
  buildPlannerCommerceManifest,
  validatePlannerCommerceAssets,
} from "../src/features/planner/planner-commerce-package";
import { PLANNER_PAID_POLICY } from "../src/features/planner/planner-render-policy";
import { buildPlannerPageMap, defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";

const ONE_PIXEL_PNG = Uint8Array.from(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
));

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

test("il pacchetto client resta sempre una bozza senza ingresso di auto-approvazione", async () => {
  const manifest = await buildPlannerCommerceManifest(defaultPlannerSpec("it-IT"), [{
    path: "buyer-files/planner.pdf",
    purpose: "buyer",
    bytes: 4,
    data: new Uint8Array([1, 2, 3, 4]),
  }], new Date("2027-01-02T03:04:05.000Z"));
  assert.equal(manifest.commercialLicense.status, "pending");
  assert.equal(manifest.commercialLicense.readyForSale, false);
  assert.match(manifest.commercialLicense.notice, /DRAFT ONLY/);
  assert.equal(manifest.marketplace.automaticPublishing, false);
  assert.match(manifest.assets[0].sha256, /^[a-f0-9]{64}$/);
});

test("la bozza continua a controllare i limiti tecnici Etsy", async () => {
  const manifest = await buildPlannerCommerceManifest(defaultPlannerSpec("it-IT"), [{
    path: "buyer-files/planner.pdf",
    purpose: "buyer",
    bytes: ETSY_DIGITAL_FILE_LIMIT_BYTES + 1,
    data: new Uint8Array([9]),
  }]);
  assert.equal(manifest.commercialLicense.status, "pending");
  assert.equal(manifest.commercialLicense.readyForSale, false);
  assert.deepEqual(validatePlannerCommerceAssets(manifest.assets), ["etsy-file-too-large:buyer-files/planner.pdf"]);
});

test("la validazione Etsy rifiuta anche nomi non caricabili", () => {
  const invalid = {
    path: "buyer-files/planner finale.pdf",
    purpose: "buyer" as const,
    bytes: 10,
    sha256: "0".repeat(64),
  };
  assert.deepEqual(validatePlannerCommerceAssets([invalid]), ["etsy-filename-invalid:buyer-files/planner finale.pdf"]);
});

test("il builder crea e riapre un vero ZIP con PDF, immagini, hash e licenza solo bozza", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner À prova / Etsy 2027",
    startMonth: "2027-01",
    durationMonths: 1,
    includeTrackers: false,
    notesPages: 0,
  });
  let requestedListingPages: readonly number[] = [];
  const result = await buildPlannerEtsyPackage(spec, PLANNER_PAID_POLICY, {
    now: new Date("2027-01-02T03:04:05.000Z"),
    renderListingImages: async ({ pdfBuffer, pageNumbers, maxDimension }) => {
      assert.match(new TextDecoder("latin1").decode(new Uint8Array(pdfBuffer).subarray(0, 8)), /%PDF-/);
      assert.equal(maxDimension, 2_200);
      requestedListingPages = [...pageNumbers];
      // Simula il trasferimento dell'ArrayBuffer al worker PDF.js: il PDF per
      // l'acquirente deve restare intatto anche se il buffer di anteprima viene staccato.
      structuredClone(pdfBuffer, { transfer: [pdfBuffer] });
      return pageNumbers.map(() => ONE_PIXEL_PNG.slice());
    },
  });

  assert.equal(result.readyForSale, false);
  assert.ok(result.blob.size > 1_000);
  assert.ok(result.blob.size <= ETSY_DIGITAL_FILE_LIMIT_BYTES);
  assert.ok(result.filename.length <= ETSY_DIGITAL_FILENAME_LIMIT);
  assert.match(result.filename, ETSY_DIGITAL_FILENAME_PATTERN);
  assert.deepEqual(requestedListingPages.length, 3);

  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
  const files = Object.values(zip.files).filter((entry) => !entry.dir).map((entry) => entry.name).sort();
  assert.deepEqual(files, [
    "README.txt",
    "buyer-files/Planner-A-prova-Etsy-2027.pdf",
    "license/STATUS.txt",
    "listing-copy/description.txt",
    "listing-images/01-planner.png",
    "listing-images/02-planner.png",
    "listing-images/03-planner.png",
    "manifest.json",
  ]);

  const manifestEntry = zip.file("manifest.json");
  assert.ok(manifestEntry);
  const manifest = JSON.parse(await manifestEntry.async("string")) as typeof result.manifest;
  assert.deepEqual(manifest, result.manifest);
  assert.equal(manifest.createdAt, "2027-01-02T03:04:05.000Z");
  assert.equal(manifest.planner.pageCount, buildPlannerPageMap(spec).pages.length);
  assert.equal(manifest.commercialLicense.status, "pending");
  assert.equal(manifest.commercialLicense.readyForSale, false);
  assert.equal(manifest.marketplace.automaticPublishing, false);

  for (const asset of manifest.assets) {
    const entry = zip.file(asset.path);
    assert.ok(entry, `asset mancante nello ZIP: ${asset.path}`);
    const bytes = await entry.async("uint8array");
    assert.equal(bytes.byteLength, asset.bytes, `dimensione errata: ${asset.path}`);
    assert.equal(sha256(bytes), asset.sha256, `hash errato: ${asset.path}`);
  }

  const buyerPdf = await zip.file("buyer-files/Planner-A-prova-Etsy-2027.pdf")!.async("uint8array");
  assert.match(new TextDecoder("latin1").decode(buyerPdf.subarray(0, 8)), /%PDF-/);
  assert.ok(buyerPdf.byteLength > 10_000);

  for (const path of files.filter((path) => path.startsWith("listing-images/"))) {
    const image = await zip.file(path)!.async("uint8array");
    assert.deepEqual([...image.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  }

  const draftText = await Promise.all([
    "README.txt",
    "license/STATUS.txt",
    "listing-copy/description.txt",
  ].map((path) => zip.file(path)!.async("string")));
  const commercialClaims = `${manifest.commercialLicense.notice}\n${draftText.join("\n")}`;
  assert.match(commercialClaims, /DRAFT ONLY/);
  assert.match(commercialClaims, /not approved/i);
  assert.doesNotMatch(commercialClaims, /\b(?:resale|commercial distribution)\s+(?:is\s+)?(?:approved|permitted|granted)\b/i);
});

test("UI Planner non promette notifiche Ultra che non registra", async () => {
  const { readFile } = await import("node:fs/promises");
  const panels = await Promise.all([
    "planner-ai-panel.tsx",
    "planner-commerce-panel.tsx",
    "planner-live-panel.tsx",
  ].map((file) => readFile(new URL(`../src/features/planner/${file}`, import.meta.url), "utf8")));
  for (const source of panels) {
    assert.doesNotMatch(source, /Avvisami quando Ultra apre|Notify me when Ultra opens/);
    assert.match(source, /Ultra in arrivo|Ultra coming soon/);
  }
});
