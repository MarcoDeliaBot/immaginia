import assert from "node:assert/strict";
import { test } from "node:test";
import { advertisingResults, advertisingVariants, commercialPhoto, readVariants, timedPresentation, slideText } from "../src/features/editor/utils/product-workflows";
const clip = { name: "clip", type: "rect", width: 900, height: 900, fill: "white" };
const page = (id: string, text: string) => ({ id, name: id, json: JSON.stringify({ objects: [clip, { objectId: "headline", type: "textbox", text, left: 40, width: 800, fontSize: 40 }] }) });

test("speaker copy excludes the contents of hidden groups", () => {
  assert.equal(slideText({ id: "p", name: "p", json: JSON.stringify({ objects: [clip, { type: "group", visible: false, objects: [{ text: "Private draft" }] }, { text: "Visible" }] }) }), "Visible");
  assert.throws(() => timedPresentation([page("p", "Hello")], 3, ["p"], 0));
});

test("commercial photo keeps product pixels, mask and placement, and leaves original intact", () => {
  const photo = { type: "image", objectId: "photo", src: "https://example.invalid/product.png", left: 100, top: 50, width: 500, height: 400, scaleX: .8, scaleY: .8, cropX: 12, clipPath: { type: "circle", radius: 50 } };
  const source = { id: "p", name: "Product", json: JSON.stringify({ objects: [clip, photo] }) };
  const original = source.json;
  const copy = commercialPhoto(source, "photo", "warm", { left: 100, top: 50, width: 400, height: 320 }, "copy");
  const result = JSON.parse(copy.json);
  assert.deepEqual(result.objects.find((o: { type: string }) => o.type === "image"), photo);
  assert.equal(result.objects[0].fill, "#f3e8d8");
  assert.equal(result.objects[1].type, "ellipse");
  assert.equal(source.json, original);
  assert.throws(() => commercialPhoto({ ...source, json: JSON.stringify({ objects: [clip, { ...photo, locked: true }] }) }, "photo", "white", { left: 0, top: 0, width: 1, height: 1 }, "copy"));
});

test("ad copies change only supplied headline, retain hypotheses and reject protected nested text", () => {
  const source = page("source", "Original");
  let i = 0;
  const variants = advertisingVariants(source, "headline", [{ headline: "A", hypothesis: "Benefit first" }, { headline: "B", hypothesis: "Question first" }], "exp", () => `v${++i}`);
  assert.equal(JSON.parse(source.json).objects[1].text, "Original");
  assert.equal(JSON.parse(variants[0].json).objects[1].left, 40);
  assert.deepEqual(readVariants(variants).map((v) => v.hypothesis), ["Benefit first", "Question first"]);
  for (const variantId of ["../outside", "=FORMULA()", "", "a/b"]) {
    const forged = JSON.parse(variants[0].json); forged.objects[0].workflowData.variantId = variantId;
    assert.throws(() => readVariants([{ ...variants[0], json: JSON.stringify(forged) }]), /manifestInvalid/);
  }
  const nested = { ...source, json: JSON.stringify({ objects: [clip, { type: "group", locked: true, objects: JSON.parse(source.json).objects.slice(1) }] }) };
  assert.throws(() => advertisingVariants(nested, "headline", [{ headline: "A", hypothesis: "A" }, { headline: "B", hypothesis: "B" }], "exp", () => "v"));
});

test("actual ad results do not invent denominators, combine currencies or accept ambiguous rows", () => {
  const variants = ["v1", "v2"].map((variantId) => ({ variantId, experimentId: "exp", headline: "A", hypothesis: "B", sourcePageId: "p" }));
  const headers = ["variant_id", "impressions", "clicks", "conversions", "spend", "currency", "period_start", "period_end"];
  const rows = [["v1", "1000", "20", "2", "10", "EUR", "2026-09-01", "2026-09-05"], ["v2", "0", "0", "0", "0", "EUR", "2026-09-01", "2026-09-05"]];
  const result = advertisingResults({ headers, rows }, variants);
  assert.equal(result.rows[0].ctr, 2); assert.equal(result.rows[0].cpa, 5);
  assert.equal(result.rows[1].ctr, null); assert.equal(result.rows[1].cpa, null);
  assert.equal(result.comparable, true);
  assert.equal(advertisingResults({ headers, rows: [rows[0], rows[1].map((v, i) => i === 5 ? "USD" : v)] }, variants).comparable, false);
  for (const [index, value] of [[0, "unknown"], [1, "-1"], [2, "1001"], [3, "21"], [4, "NaN"], [6, "2026-02-30"]] as const) {
    assert.throws(() => advertisingResults({ headers, rows: [rows[0].map((v, i) => i === index ? value : v)] }, variants));
  }
  assert.throws(() => advertisingResults({ headers, rows: [rows[0], rows[0]] }, variants));
});

test("timed copies keep all essential pages and source links, even beyond the requested duration", () => {
  const pages = [page("intro", "Hello"), page("optional", "optional ".repeat(700)), page("source", "https://example.invalid/paper"), page("conclusion", "essential ".repeat(450))];
  const before = JSON.stringify(pages);
  const short = timedPresentation(pages, 3, ["intro", "conclusion"]);
  assert.deepEqual(short.slides.map((s) => s.page.id), ["intro", "source", "conclusion"]);
  assert.equal(short.overBudget, true);
  assert.match(short.slides[1].text, /https:\/\//);
  assert.equal(short.slides[2].text, "essential ".repeat(450).trim());
  assert.equal(JSON.stringify(pages), before);
  assert.equal(timedPresentation(pages, 10, ["intro", "conclusion"]).omitted.length, 0);
});
