import { enCampaign } from "@/lib/i18n/en-campaign";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enCampaign);
import { applyRow, matchColumns, placeholdersOf, type CsvTable } from "./csv-bulk";

type Node = Record<string, unknown>;
export type CampaignPage = { id: string; name: string; json: string };
export type CampaignBinding = {
  v: 1;
  campaignId: string;
  keyColumn: string;
  rowKey: string;
  fields: Record<string, { template: string; value: string }>;
};
export type CampaignChange = {
  pageId: string;
  rowKey: string;
  field: string;
  before: string;
  after: string;
  state: "update" | "manual" | "missing" | "protected";
};
export type CampaignPlan = {
  before: CampaignPage[];
  after: CampaignPage[];
  changes: CampaignChange[];
  unmatched: string[];
  group: string;
};

const keyOf = (value: string) => value.normalize("NFC").trim();
const isNode = (value: unknown): value is Node => !!value && typeof value === "object" && !Array.isArray(value);
const textFields = ["text", "label", "altText", "frameName"];

/** Only design objects; never descend into a binding's stored source values. */
const walk = (node: unknown, visit: (n: Node, protectedParent: boolean) => void, inherited = false): void => {
  if (!isNode(node)) return;
  const protectedNode = inherited || !!node.locked || !!node.immaginiaPro;
  visit(node, protectedNode);
  if (Array.isArray(node.objects)) node.objects.forEach((child) => walk(child, visit, protectedNode));
};

const bindingOf = (node: Node): CampaignBinding | null => {
  const b = node.campaignBinding;
  if (!isNode(b) || b.v !== 1 || typeof b.campaignId !== "string" || typeof b.keyColumn !== "string"
    || typeof b.rowKey !== "string" || !isNode(b.fields)) return null;
  return b as CampaignBinding;
};

const rowsByKey = (table: CsvTable, keyColumn: string) => {
  const headers = table.headers.map(keyOf);
  const canonical = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s_-]+/g, "");
  if (headers.some((h) => !h) || new Set(headers.map(canonical)).size !== headers.length) {
    throw new Error("campaign.columns");
  }
  const index = headers.indexOf(keyColumn);
  if (index < 0) throw new Error("campaign.keyMissing");
  const rows = new Map<string, string[]>();
  for (const row of table.rows) {
    const key = keyOf(row[index] ?? "");
    if (!key || rows.has(key) || row.length !== headers.length) throw new Error("campaign.rows");
    rows.set(key, row);
  }
  if (!rows.size) throw new Error("campaign.empty");
  return rows;
};

const valueFor = (template: string, table: CsvTable, row: string[], field: string) => {
  const { mapping, missing } = matchColumns(placeholdersOf(template), table.headers);
  if (missing.length) throw new Error("campaign.columnsMissing");
  const value = applyRow(template, row, mapping);
  if (field === "src") {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    } catch { throw new Error("campaign.imageUrl"); }
  }
  return value;
};

export function campaignGroups(pages: readonly CampaignPage[]): { group: string; keyColumn: string }[] {
  const groups = new Map<string, string>();
  for (const page of pages) {
    if (!page.json) continue;
    walk(JSON.parse(page.json), (node) => {
      const b = bindingOf(node);
      if (b) groups.set(b.campaignId, b.keyColumn);
    });
  }
  return [...groups].map(([group, keyColumn]) => ({ group, keyColumn }));
}

/** A source marker survives save/reload, page duplication and resizing. */
export function createCampaignPages(base: string, table: CsvTable, keyColumn: string, group: string, newId: () => string): CampaignPage[] {
  keyColumn = keyOf(keyColumn);
  const rows = rowsByKey(table, keyColumn);
  return [...rows].map(([rowKey, row]) => {
    const tree: unknown = JSON.parse(base);
    let count = 0;
    walk(tree, (node, protectedNode) => {
      delete node.campaignBinding;
      if (protectedNode) return;
      const fields: CampaignBinding["fields"] = {};
      for (const field of textFields) {
        const template = node[field];
        if (typeof template !== "string" || !placeholdersOf(template).length) continue;
        const target = node.type === "image" && field === "altText" && /^\{\{[^}]+\}\}$/.test(template.trim()) ? "src" : field;
        const value = valueFor(template, table, row, target);
        fields[target] = { template, value };
        node[target] = value;
        if (target === "src") node.crossOrigin = "anonymous";
      }
      if (Object.keys(fields).length) {
        node.campaignBinding = { v: 1, campaignId: group, keyColumn, rowKey, fields } satisfies CampaignBinding;
        count++;
      }
    });
    if (!count) throw new Error("campaign.noFields");
    return { id: newId(), name: rowKey, json: JSON.stringify(tree) };
  });
}

/** Three-way comparison: edited values stay intact, including custom photo choices. */
export function planCampaignUpdate(pages: readonly CampaignPage[], table: CsvTable, group: string): CampaignPlan {
  const source = campaignGroups(pages).find((g) => g.group === group);
  if (!source) throw new Error("campaign.notFound");
  const rows = rowsByKey(table, source.keyColumn);
  const seen = new Set<string>();
  const changes: CampaignChange[] = [];
  const after = pages.map((page) => {
    if (!page.json) return { ...page };
    const tree: unknown = JSON.parse(page.json);
    let changed = false;
    walk(tree, (node, protectedNode) => {
      const binding = bindingOf(node);
      if (!binding || binding.campaignId !== group) return;
      if (binding.keyColumn !== source.keyColumn) throw new Error("campaign.columns");
      const row = rows.get(binding.rowKey);
      seen.add(binding.rowKey);
      for (const [field, bound] of Object.entries(binding.fields)) {
        if (![...textFields, "src"].includes(field) || !isNode(bound) || typeof bound.template !== "string" || typeof bound.value !== "string") {
          throw new Error("campaign.invalidBinding");
        }
        const current = typeof node[field] === "string" ? node[field] as string : "";
        const incoming = row ? valueFor(bound.template, table, row, field) : "";
        if (row && incoming === bound.value) continue;
        const state = !row ? "missing" : protectedNode ? "protected" : current !== bound.value ? "manual" : "update";
        changes.push({ pageId: page.id, rowKey: binding.rowKey, field, before: current, after: incoming, state });
        if (state === "update") {
          node[field] = incoming;
          bound.value = incoming;
          changed = true;
        }
      }
    });
    return changed ? { ...page, json: JSON.stringify(tree) } : { ...page };
  });
  return { group, before: pages.map((p) => ({ ...p })), after, changes, unmatched: [...rows.keys()].filter((key) => !seen.has(key)) };
}
