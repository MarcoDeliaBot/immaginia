import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enCampaign);
import type { CampaignPage } from "./campaign-data";
import { readVariants, type Variant } from "./product-workflows";
import { downloadFile } from "../utils";
import { bloccaInDemo } from "./demo-blocco";

export async function downloadWorkflowFile(blob: Blob, extension: string, filename: string) {
  if (bloccaInDemo("esporta")) return false;
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader(); reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result)); reader.readAsDataURL(blob);
  });
  return downloadFile(data, extension, filename);
}

export type ExportedVariant = Variant & { sha256: string; file: string };
export function readVariantManifest(raw: string): ExportedVariant[] {
  const value = JSON.parse(raw) as { v?: number; variants?: ExportedVariant[] };
  if (value.v !== 1 || !Array.isArray(value.variants) || !value.variants.length || value.variants.length > 30) throw new Error("workflow.manifestInvalid");
  const ids = new Set<string>();
  for (const row of value.variants) {
    if (!row || [row.variantId, row.experimentId, row.headline, row.hypothesis, row.file, row.sourcePageId].some((v) => typeof v !== "string" || !v || v.length > 500)
      || !/^[a-f0-9]{64}$/.test(row.sha256) || !row.variantId.endsWith(`-${row.sha256.slice(0, 12)}`) || ids.has(row.variantId)) throw new Error("workflow.manifestInvalid");
    ids.add(row.variantId);
  }
  return value.variants;
}

export async function exportVariantPack(pages: CampaignPage[]): Promise<ExportedVariant[]> {
  if (bloccaInDemo("esporta")) return [];
  const [{ default: JSZip }, { renderPageToPng }] = await Promise.all([import("jszip"), import("./page-render")]);
  const zip = new JSZip();
  const variants: ExportedVariant[] = [];
  for (const page of pages) {
    const source = readVariants([page])[0];
    if (!source) continue;
    const png = await renderPageToPng(page.json, { multiplier: 1 });
    if (!png) throw new Error("campaign.previewFailed");
    const bytes = Uint8Array.from(atob(png.split(",")[1]), (c) => c.charCodeAt(0));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const sha256 = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, "0")).join("");
    const variantId = `${source.variantId}-${sha256.slice(0, 12)}`;
    const file = `${variantId}.png`;
    variants.push({ ...source, variantId, sha256, file });
    zip.file(file, bytes);
  }
  if (!variants.length) throw new Error("workflow.noVariants");
  zip.file("manifest.json", JSON.stringify({ v: 1, variants }, null, 2));
  zip.file("results-template.csv", "variant_id,impressions,clicks,conversions,spend,currency,period_start,period_end\n" + variants.map((v) => `${v.variantId},,,,,,,`).join("\n"));
  const blob = await zip.generateAsync({ type: "blob" });
  return await downloadWorkflowFile(blob, "zip", "ad-variants") ? variants : [];
}
