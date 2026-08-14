import type { PlannerRenderPolicy } from "./planner-render-policy";
import { buildPlannerPageMap, normalizePlannerSpec, type PlannerSpec } from "./planner-spec";

export const ETSY_DIGITAL_FILE_LIMIT_BYTES = 20 * 1024 * 1024;
export const ETSY_DIGITAL_FILE_LIMIT = 5;
export const ETSY_DIGITAL_FILENAME_LIMIT = 70;
export const ETSY_DIGITAL_FILENAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

// I pacchetti creati nel browser sono sempre bozze. Una futura licenza
// commerciale dovra essere emessa e verificata dal server: non deve esistere
// un parametro client capace di auto-approvarla.
export type PlannerCommercialLicenseStatus = "pending";

export interface PlannerCommerceAsset {
  path: string;
  bytes: number;
  sha256: string;
  purpose: "buyer" | "listing" | "copy" | "license";
}

export interface PlannerCommerceManifestV1 {
  schema: "immaginia.planner-commerce-package";
  schemaVersion: 1;
  createdAt: string;
  planner: {
    title: string;
    profile: PlannerSpec["profile"];
    format: PlannerSpec["format"];
    pageCount: number;
  };
  marketplace: {
    target: "etsy";
    automaticPublishing: false;
    buyerFileLimitBytes: number;
    buyerFileLimit: number;
  };
  commercialLicense: {
    status: PlannerCommercialLicenseStatus;
    readyForSale: false;
    notice: string;
  };
  assets: PlannerCommerceAsset[];
}

export interface PlannerCommercePackageResult {
  blob: Blob;
  filename: string;
  manifest: PlannerCommerceManifestV1;
  readyForSale: false;
}

export interface PlannerCommerceListingRenderRequest {
  pdfBuffer: ArrayBuffer;
  pageNumbers: readonly number[];
  maxDimension: number;
}

export type PlannerCommerceListingRenderer = (
  request: PlannerCommerceListingRenderRequest,
// L'ultimo anello: chi rende le anteprime promette immagini, e ogni
// implementazione le costruisce con `new`/`from`. Dichiararlo chiude la
// catena senza un solo cast.
) => Promise<Uint8Array<ArrayBuffer>[]>;

export interface PlannerCommercePackageDependencies {
  renderListingImages?: PlannerCommerceListingRenderer;
  now?: Date;
}

const safeName = (value: string) => value
  .normalize("NFKD")
  .replace(/[^a-zA-Z0-9 _-]+/g, "")
  .trim()
  .replace(/\s+/g, "-")
  .slice(0, 48) || "planner";

// ⚠️ Qui il tipo largo stava sul PARAMETRO: `crypto.subtle.digest` vuole un
// `BufferSource` su `ArrayBuffer`, e chi chiama passa sempre il risultato di
// `Uint8Array.from(...)`, che un `ArrayBuffer` normale ce l'ha. Si stringe
// la richiesta a quello che i chiamanti già danno.
const sha256 = async (bytes: Uint8Array<ArrayBuffer>) => {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

const dataUrlBytes = (dataUrl: string) => {
  if (!dataUrl.startsWith("data:image/png;base64,")) throw new Error("planner-commerce-image-invalid");
  const base64 = dataUrl.split(",", 2)[1];
  if (!base64) throw new Error("planner-commerce-image-invalid");
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  if (bytes.length < 8 || ![137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) {
    throw new Error("planner-commerce-image-invalid");
  }
  return bytes;
};

export function validatePlannerCommerceAssets(assets: readonly PlannerCommerceAsset[]) {
  const errors: string[] = [];
  const buyer = assets.filter((asset) => asset.purpose === "buyer");
  if (buyer.length > ETSY_DIGITAL_FILE_LIMIT) errors.push("etsy-too-many-buyer-files");
  for (const asset of buyer) {
    if (asset.bytes > ETSY_DIGITAL_FILE_LIMIT_BYTES) errors.push(`etsy-file-too-large:${asset.path}`);
    const filename = asset.path.split("/").at(-1) ?? asset.path;
    if (filename.length > ETSY_DIGITAL_FILENAME_LIMIT) errors.push(`etsy-filename-too-long:${asset.path}`);
    if (!ETSY_DIGITAL_FILENAME_PATTERN.test(filename)) errors.push(`etsy-filename-invalid:${asset.path}`);
  }
  return errors;
}

const renderListingImagesInBrowser: PlannerCommerceListingRenderer = async ({
  pdfBuffer,
  pageNumbers,
  maxDimension,
}) => {
  const { openPdfDocument, pdfPageToDataUrl } = await import("@/lib/pdf-import");
  const document = await openPdfDocument(pdfBuffer);
  try {
    // ⚠️ Anche qui l'annotazione era più larga della verità: `dataUrlBytes`
    // costruisce con `Uint8Array.from(...)`, che alloca un `ArrayBuffer`
    // normale. Dichiararlo è ciò che permette a `sha256` di pretenderlo.
    const images: Uint8Array<ArrayBuffer>[] = [];
    for (const pageNumber of pageNumbers) {
      images.push(dataUrlBytes(await pdfPageToDataUrl(document, pageNumber, maxDimension)));
    }
    return images;
  } finally {
    await document.destroy();
  }
};

export async function buildPlannerCommerceManifest(
  spec: PlannerSpec,
  assets: Array<Omit<PlannerCommerceAsset, "sha256"> & { data: Uint8Array<ArrayBuffer> }>,
  now = new Date(),
): Promise<PlannerCommerceManifestV1> {
  const normalized = normalizePlannerSpec(spec);
  const mapped = await Promise.all(assets.map(async ({ data, ...asset }) => ({
    ...asset,
    sha256: await sha256(data),
  })));
  return {
    schema: "immaginia.planner-commerce-package",
    schemaVersion: 1,
    createdAt: now.toISOString(),
    planner: {
      title: normalized.title,
      profile: normalized.profile,
      format: normalized.format,
      pageCount: buildPlannerPageMap(normalized).pages.length,
    },
    marketplace: {
      target: "etsy",
      automaticPublishing: false,
      buyerFileLimitBytes: ETSY_DIGITAL_FILE_LIMIT_BYTES,
      buyerFileLimit: ETSY_DIGITAL_FILE_LIMIT,
    },
    commercialLicense: {
      status: "pending",
      readyForSale: false,
      notice: "DRAFT ONLY — commercial resale terms are not approved. Do not list or sell this package.",
    },
    assets: mapped.map(({ path, bytes, purpose, sha256: hash }) => ({ path, bytes, purpose, sha256: hash })),
  };
}

export async function buildPlannerEtsyPackage(
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
  dependencies: PlannerCommercePackageDependencies = {},
): Promise<PlannerCommercePackageResult> {
  const [{ default: JSZip }, { buildPlannerPdf }] = await Promise.all([
    import("jszip"),
    import("./planner-pdf"),
  ]);
  const normalized = normalizePlannerSpec(spec);
  const full = await buildPlannerPdf(normalized, { renderPolicy });
  // PDF.js can transfer the ArrayBuffer to its worker and detach it. Keep the
  // buyer PDF in independent memory before asking for the listing previews.
  const pdfBytes = new Uint8Array(full.buffer.slice(0));
  const map = buildPlannerPageMap(normalized);
  const requestedNumbers = [1, map.pages.findIndex((page) => page.kind === "month") + 1, map.pages.findIndex((page) => page.kind === "week") + 1]
    .filter((pageNumber, index, all) => pageNumber > 0 && all.indexOf(pageNumber) === index);
  const renderListingImages = dependencies.renderListingImages ?? renderListingImagesInBrowser;
  const renderedImages = await renderListingImages({
    pdfBuffer: full.buffer.slice(0),
    pageNumbers: requestedNumbers,
    maxDimension: 2_200,
  });
  if (renderedImages.length !== requestedNumbers.length) throw new Error("planner-commerce-image-count-mismatch");
  const listingImages = renderedImages.map((data, index) => ({
    path: `listing-images/${String(index + 1).padStart(2, "0")}-planner.png`,
    data,
  }));
  const filenameBase = safeName(normalized.title);
  const readme = new TextEncoder().encode([
    normalized.title,
    "",
    `Pages: ${full.pageCount}`,
    `Format: ${normalized.format}`,
    "",
    "This package was generated by Immaginia. It does not publish anything automatically.",
  ].join("\n"));
  const license = new TextEncoder().encode("DRAFT ONLY — resale and commercial distribution are not approved.");
  const copy = new TextEncoder().encode(`${normalized.title}\n\nDigital planner with ${full.pageCount} pages. Review and personalize this description before publishing.`);
  const assets = [
    { path: `buyer-files/${filenameBase}.pdf`, purpose: "buyer" as const, bytes: pdfBytes.byteLength, data: pdfBytes },
    ...listingImages.map((image) => ({ ...image, purpose: "listing" as const, bytes: image.data.byteLength })),
    { path: "listing-copy/description.txt", purpose: "copy" as const, bytes: copy.byteLength, data: copy },
    { path: "license/STATUS.txt", purpose: "license" as const, bytes: license.byteLength, data: license },
    { path: "README.txt", purpose: "copy" as const, bytes: readme.byteLength, data: readme },
  ];
  const manifest = await buildPlannerCommerceManifest(normalized, assets, dependencies.now);
  const validation = validatePlannerCommerceAssets(manifest.assets);
  if (validation.length > 0) throw new Error(validation.join(","));
  const zip = new JSZip();
  for (const asset of assets) zip.file(asset.path, asset.data);
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  return {
    blob,
    filename: `${filenameBase}-etsy-draft.zip`,
    manifest,
    readyForSale: manifest.commercialLicense.readyForSale,
  };
}
