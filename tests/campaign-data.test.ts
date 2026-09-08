import test from "node:test";
import assert from "node:assert/strict";
import { campaignGroups, createCampaignPages, planCampaignUpdate } from "../src/features/editor/utils/campaign-data";

const table = { headers: ["id", "name", "price"], rows: [["A", "Pizza", "8"], ["B", "Pasta", "10"]] };
const source = JSON.stringify({ objects: [{ name: "clip", width: 1080 }, { type: "group", left: 75, objects: [
  { type: "textbox", objectId: "price", text: "{{name}}: €{{price}}", fontSize: 32, fill: "red" },
] }] });
let id = 0;
const create = () => createCampaignPages(source, table, "id", "spring", () => String(++id));
const textNode = (json: string) => JSON.parse(json).objects[1].objects[0];

test("linked pages keep source IDs and nested fields through JSON round trip", () => {
  const pages = JSON.parse(JSON.stringify(create()));
  assert.deepEqual(campaignGroups(pages), [{ group: "spring", keyColumn: "id" }]);
  assert.equal(textNode(pages[0].json).text, "Pizza: €8");
  assert.equal(textNode(source).text, "{{name}}: €{{price}}");
});

test("reordered rows and columns update by ID, not row position; layout stays intact", () => {
  const pages = create();
  const plan = planCampaignUpdate(pages, { headers: ["price", "id", "name"], rows: [["12", "B", "Pasta"], ["9", "A", "Pizza"]] }, "spring");
  assert.equal(textNode(plan.after[0].json).text, "Pizza: €9");
  assert.equal(textNode(plan.after[1].json).text, "Pasta: €12");
  assert.equal(JSON.parse(plan.after[0].json).objects[1].left, 75);
  assert.equal(textNode(plan.after[0].json).fill, "red");
  assert.equal(textNode(pages[0].json).text, "Pizza: €8");
});

test("manual content and deleted objects stay unchanged", () => {
  const pages = create();
  const edited = JSON.parse(pages[0].json);
  edited.objects[1].objects[0].text = "Special offer";
  pages[0].json = JSON.stringify(edited);
  const deleted = JSON.parse(pages[1].json);
  deleted.objects[1].objects = [];
  pages[1].json = JSON.stringify(deleted);
  const next = { ...table, rows: [["A", "Pizza", "9"], ["B", "Pasta", "12"]] };
  const plan = planCampaignUpdate(pages, next, "spring");
  assert.equal(plan.changes[0].state, "manual");
  assert.deepEqual(plan.after, pages);
});

test("missing products stay present, new IDs are reported, no guessed reassignment", () => {
  const pages = create();
  const plan = planCampaignUpdate(pages, { ...table, rows: [["A", "Pizza", "9"], ["C", "Soup", "7"]] }, "spring");
  assert.equal(plan.changes.find((c) => c.rowKey === "B")?.state, "missing");
  assert.equal(plan.after[1].json, pages[1].json);
  assert.deepEqual(plan.unmatched, ["C"]);
});

for (const rows of [ [["A", "Pizza", "9"], ["A", "Pasta", "8"]], [["", "Pizza", "9"]], [["A", "Pizza"]] ]) {
  test(`reject ambiguous or incomplete records ${JSON.stringify(rows)}`, () => {
    assert.throws(() => planCampaignUpdate(create(), { ...table, rows }, "spring"), /campaign.rows/);
  });
}

test("duplicate column aliases, missing columns and changed ID column fail before changes", () => {
  assert.throws(() => createCampaignPages(source, { headers: ["id", "Name", "na_me"], rows: [["a", "b", "c"]] }, "id", "s", () => "x"), /campaign.columns/);
  assert.throws(() => planCampaignUpdate(create(), { headers: ["name", "price"], rows: [["Pizza", "9"]] }, "spring"), /campaign.keyMissing/);
  assert.throws(() => planCampaignUpdate(create(), { headers: ["id", "name"], rows: [["A", "Pizza"]] }, "spring"), /campaign.columnsMissing/);
});

test("second update is idempotent; copied formats share the source without changing other campaigns", () => {
  const pages = create();
  pages.push({ ...pages[0], id: "other-format" });
  const next = { ...table, rows: [["A", "Pizza", "9"], ["B", "Pasta", "10"]] };
  const plan = planCampaignUpdate(pages, next, "spring");
  assert.equal(plan.changes.length, 2);
  assert.equal(planCampaignUpdate(plan.after, next, "spring").changes.length, 0);
});

test("inherited locks preserve generated content", () => {
  const pages = create();
  const tree = JSON.parse(pages[0].json);
  tree.objects[1].locked = true;
  pages[0].json = JSON.stringify(tree);
  const plan = planCampaignUpdate(pages, { ...table, rows: [["A", "Pizza", "9"], ["B", "Pasta", "10"]] }, "spring");
  assert.equal(plan.changes[0].state, "protected");
  assert.equal(plan.after[0].json, pages[0].json);
});

test("photo replacement links to HTTPS source; custom replacement is preserved", () => {
  const base = JSON.stringify({ objects: [{ type: "image", altText: "{{photo}}", src: "https://example.com/old.png", left: 42, width: 200 }] });
  const csv = { headers: ["id", "photo"], rows: [["A", "https://example.com/a.png"]] };
  const pages = createCampaignPages(base, csv, "id", "photo", () => "p");
  const next = { ...csv, rows: [["A", "https://example.com/b.png"]] };
  const plan = planCampaignUpdate(pages, next, "photo");
  assert.equal(JSON.parse(plan.after[0].json).objects[0].src, next.rows[0][1]);
  assert.equal(JSON.parse(plan.after[0].json).objects[0].left, 42);
  assert.throws(() => planCampaignUpdate(pages, { ...csv, rows: [["A", "javascript:alert(1)"]] }, "photo"), /campaign.imageUrl/);
});
