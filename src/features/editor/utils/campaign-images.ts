import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enCampaign);
import type { CampaignPage } from "./campaign-data";
import type { DesignNode } from "./product-workflows";

/** Fit a replacement photo into the existing visible box, including local masks. */
export function fitCampaignImage(node: DesignNode, naturalWidth: number, naturalHeight: number) {
  const width = Number(node.width), height = Number(node.height);
  if (![width, height, naturalWidth, naturalHeight].every((n) => Number.isFinite(n) && n > 0)) throw new Error("campaign.imageUrl");
  const scale = Math.max(width / naturalWidth, height / naturalHeight);
  node.width = width / scale; node.height = height / scale;
  node.cropX = Math.max(0, (naturalWidth - Number(node.width)) / 2);
  node.cropY = Math.max(0, (naturalHeight - Number(node.height)) / 2);
  node.scaleX = Number(node.scaleX ?? 1) * scale; node.scaleY = Number(node.scaleY ?? 1) * scale;
  if (typeof node.strokeWidth === "number") node.strokeWidth /= scale;
  const mask = node.clipPath as DesignNode | undefined;
  if (mask && !mask.absolutePositioned) {
    mask.scaleX = Number(mask.scaleX ?? 1) / scale; mask.scaleY = Number(mask.scaleY ?? 1) / scale;
    if (typeof mask.left === "number") mask.left /= scale;
    if (typeof mask.top === "number") mask.top /= scale;
  }
}

export async function prepareCampaignImages(pages: CampaignPage[], before: CampaignPage[] = []): Promise<CampaignPage[]> {
  const loads = new Map<string, Promise<{ width: number; height: number }>>();
  const load = (url: string) => {
    if (!loads.has(url)) loads.set(url, new Promise((resolve, reject) => {
      const image = new Image(); image.crossOrigin = "anonymous";
      const timeout = setTimeout(() => { image.src = ""; reject(new Error("campaign.previewFailed")); }, 15000);
      image.onload = () => { clearTimeout(timeout); resolve({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.onerror = () => { clearTimeout(timeout); reject(new Error("campaign.previewFailed")); };
      image.src = url;
    }));
    return loads.get(url)!;
  };
  const out: CampaignPage[] = [];
  for (const page of pages) {
    const previous = before.find((p) => p.id === page.id);
    if (previous?.json === page.json) { out.push(page); continue; }
    const old = new Map<string, unknown>();
    const collect = (node: DesignNode) => { if (node.objectId) old.set(node.objectId, node.src); node.objects?.forEach(collect); };
    if (previous) collect(JSON.parse(previous.json));
    const drawing = JSON.parse(page.json) as DesignNode;
    let changed = false;
    const walk = async (node: DesignNode) => {
      const binding = node.campaignBinding as { fields?: { src?: { value: string } } } | undefined;
      const value = binding?.fields?.src?.value;
      if (node.type === "image" && value && node.src === value && (!previous || old.get(node.objectId ?? "") !== value)) {
        const size = await load(value); fitCampaignImage(node, size.width, size.height); changed = true;
      }
      for (const child of node.objects ?? []) await walk(child);
    };
    await walk(drawing);
    out.push(changed ? { ...page, json: JSON.stringify(drawing) } : page);
  }
  return out;
}
