import type { CampaignPage } from "./campaign-data";
import type { CsvTable } from "./csv-bulk";

export type DesignNode = Record<string, unknown> & { objects?: DesignNode[]; name?: string; type?: string; text?: string; objectId?: string };
type Drawing = DesignNode & { objects: DesignNode[] };
export type Variant = { variantId: string; experimentId: string; hypothesis: string; headline: string; sourcePageId: string };
const parse = (json: string): Drawing => {
  const drawing = JSON.parse(json) as Drawing;
  if (!Array.isArray(drawing.objects)) throw new Error("workflow.invalidDesign");
  return drawing;
};
function visit(nodes: DesignNode[], callback: (node: DesignNode, protectedNode: boolean) => void, protectedParent = false, visibleOnly = false) {
  for (const node of nodes) {
    if (visibleOnly && node.visible === false) continue;
    const protectedNode = protectedParent || Boolean(node.locked || node.immaginiaPro);
    callback(node, protectedNode);
    if (node.objects) visit(node.objects, callback, protectedNode, visibleOnly);
  }
}
const workspace = (drawing: Drawing) => {
  const clip = drawing.objects.find((node) => node.name === "clip");
  if (!clip) throw new Error("workflow.invalidDesign");
  return clip;
};

export function commercialPhoto(source: CampaignPage, selectedId: string, style: "white" | "warm" | "cool", bounds: { left: number; top: number; width: number; height: number }, newId: string): CampaignPage {
  const drawing = parse(source.json);
  const product = drawing.objects.find((node) => node.objectId === selectedId && node.type === "image");
  if (!product || product.locked || product.immaginiaPro) throw new Error("workflow.selectPhoto");
  const clip = workspace(drawing);
  clip.fill = { white: "#ffffff", warm: "#f3e8d8", cool: "#e5edf5" }[style];
  clip.workflowData = { kind: "product-photo", sourcePageId: source.id, style, checkedByUser: true };
  const shadow: DesignNode = {
    type: "ellipse", objectId: `${newId}-shadow`, originX: "left", originY: "top",
    left: bounds.left + bounds.width * .1, top: bounds.top + bounds.height * .95,
    rx: bounds.width * .4, ry: Math.max(4, bounds.height * .025), fill: "rgba(0,0,0,0.12)",
    selectable: true, evented: true,
  };
  // Keep every pixel, crop, mask and transform of the product; only its surroundings change.
  drawing.objects = [clip, shadow, product, ...drawing.objects.filter((node) => node.name !== "clip" && (node.immaginiaPro || node.name === "watermark"))];
  return { id: newId, name: `${source.name || "Photo"} · ${style}`, json: JSON.stringify(drawing) };
}

export function advertisingVariants(source: CampaignPage, textId: string, values: { headline: string; hypothesis: string }[], experimentId: string, newId: () => string): CampaignPage[] {
  if (values.length < 2 || values.length > 5 || values.some((v) => !v.headline.trim() || v.headline.length > 300 || !v.hypothesis.trim() || v.hypothesis.length > 300)) throw new Error("workflow.variantValues");
  return values.map((value, i) => {
    const drawing = parse(source.json);
    let replaced = false;
    visit(drawing.objects, (node, protectedNode) => {
      if (node.objectId === textId && typeof node.text === "string" && !protectedNode) {
        node.text = value.headline.trim();
        // Generated text is an explicit manual exception to any campaign source.
        replaced = true;
      }
    });
    if (!replaced) throw new Error("workflow.selectText");
    const id = newId();
    const variant: Variant = { variantId: id, experimentId, sourcePageId: source.id, headline: value.headline.trim(), hypothesis: value.hypothesis.trim() };
    workspace(drawing).workflowData = { kind: "ad-variant", ...variant };
    return { id, name: `${source.name || "Ad"} · ${i + 1} · ${id.slice(0, 8)}`, json: JSON.stringify(drawing) };
  });
}

export function readVariants(pages: CampaignPage[]): Variant[] {
  return pages.flatMap((page) => {
    const data = workspace(parse(page.json)).workflowData as ({ kind: string } & Variant) | undefined;
    if (data?.kind !== "ad-variant") return [];
    // Imported projects can contain arbitrary metadata. IDs become ZIP paths
    // and CSV cells, so only the identifier alphabet is accepted here.
    if (![data.variantId, data.experimentId].every((id) => typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(id))
      || [data.headline, data.hypothesis, data.sourcePageId].some((v) => typeof v !== "string" || !v || v.length > 500)) throw new Error("workflow.manifestInvalid");
    return [data];
  });
}

export type AdResult = { variantId: string; impressions: number; clicks: number; conversions: number; spend: number; currency: string; start: string; end: string; ctr: number | null; cpa: number | null };
export function advertisingResults(table: CsvTable, variants: Variant[]): { rows: AdResult[]; comparable: boolean } {
  const required = ["variant_id", "impressions", "clicks", "conversions", "spend", "currency", "period_start", "period_end"];
  const headers = table.headers.map((h) => h.trim().toLowerCase());
  if (new Set(headers).size !== headers.length || required.some((h) => !headers.includes(h)) || !table.rows.length) throw new Error("workflow.resultsInvalid");
  const seen = new Set<string>();
  const rows = table.rows.map((row): AdResult => {
    const get = (column: string) => row[headers.indexOf(column)]?.trim() ?? "";
    const variantId = get("variant_id");
    const numeric = ["impressions", "clicks", "conversions", "spend"].map((c) => get(c));
    const [impressions, clicks, conversions, spend] = numeric.map(Number);
    const currency = get("currency").toUpperCase(), start = get("period_start"), end = get("period_end");
    const date = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
    if (row.length !== headers.length || !variants.some((v) => v.variantId === variantId) || seen.has(variantId)
      || numeric.some((v) => !/^\d+(\.\d+)?$/.test(v)) || [impressions, clicks, conversions, spend].some((v) => !Number.isFinite(v) || v < 0)
      || [impressions, clicks, conversions].some((v) => !Number.isSafeInteger(v)) || clicks > impressions || conversions > clicks
      || !/^[A-Z]{3}$/.test(currency) || !date(start) || !date(end) || start > end) throw new Error("workflow.resultsInvalid");
    seen.add(variantId);
    return { variantId, impressions, clicks, conversions, spend, currency, start, end, ctr: impressions ? clicks / impressions * 100 : null, cpa: conversions ? spend / conversions : null };
  });
  const periods = new Set(rows.map((r) => `${r.currency}:${r.start}:${r.end}`));
  const experiments = new Set(rows.map((r) => variants.find((v) => v.variantId === r.variantId)!.experimentId));
  return { rows, comparable: rows.length > 1 && periods.size === 1 && experiments.size === 1 };
}

export function slideText(page: CampaignPage): string {
  const text: string[] = [];
  visit(parse(page.json).objects, (node) => {
    if (node.visible === false) return;
    if (typeof node.text === "string" && node.text.trim()) text.push(node.text.trim());
    if (typeof node.altText === "string" && node.altText.trim() && node.type === "image") text.push(`[${node.altText.trim()}]`);
    const link = node.linkData as { url?: string } | string | undefined;
    const url = typeof link === "string" ? link : link?.url;
    if (url && /^https?:\/\//.test(url) && !text.includes(url)) text.push(url);
  }, false, true);
  return text.join("\n\n");
}

export function timedPresentation(pages: CampaignPage[], minutes: number, essentialIds: string[], wordsPerMinute = 130) {
  if (![3, 5, 10].includes(minutes) || !Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0 || !pages.length || !essentialIds.length || essentialIds.some((id) => !pages.some((p) => p.id === id))) throw new Error("workflow.presentationInvalid");
  const entries = pages.map((page) => {
    const text = slideText(page);
    const seconds = Math.max(15, Math.ceil(text.split(/\s+/).filter(Boolean).length / wordsPerMinute * 60));
    // A page containing a source URL stays with the presentation even when optional.
    const essential = essentialIds.includes(page.id) || /https?:\/\//.test(text);
    return { page, text, seconds, essential };
  });
  let total = entries.filter((e) => e.essential).reduce((n, e) => n + e.seconds, 0);
  const chosen = new Set(entries.filter((e) => e.essential).map((e) => e.page.id));
  for (const entry of entries) if (!chosen.has(entry.page.id) && total + entry.seconds <= minutes * 60) { chosen.add(entry.page.id); total += entry.seconds; }
  const slides = entries.filter((e) => chosen.has(e.page.id));
  return { slides, seconds: total, overBudget: total > minutes * 60, omitted: entries.filter((e) => !chosen.has(e.page.id)), minutes, wordsPerMinute };
}
