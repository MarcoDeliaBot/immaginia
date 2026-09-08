import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { fitCampaignImage, prepareCampaignImages } from "../src/features/editor/utils/campaign-images";
import type { DesignNode } from "../src/features/editor/utils/product-workflows";

test("replacement photos cover the same visible box and retain transformed masks", () => {
  const node: DesignNode = { width: 400, height: 200, left: 90, top: 60, angle: 31, flipX: true, scaleX: .5, scaleY: .8, strokeWidth: 4, clipPath: { left: -200, top: -100, scaleX: 2, scaleY: 3 } };
  fitCampaignImage(node, 200, 600);
  assert.equal(Number(node.width) * Number(node.scaleX), 200);
  assert.equal(Number(node.height) * Number(node.scaleY), 160);
  assert.equal(node.cropX, 0); assert.equal(node.cropY, 250);
  assert.deepEqual(node.clipPath, { left: -100, top: -50, scaleX: 1, scaleY: 1.5 });
  assert.equal(node.strokeWidth, 2); assert.equal(node.angle, 31); assert.equal(node.flipX, true);
  const absolute = { ...node, clipPath: { absolutePositioned: true, left: 40, top: 50 } };
  fitCampaignImage(absolute, 600, 200);
  assert.deepEqual(absolute.clipPath, { absolutePositioned: true, left: 40, top: 50 });
  assert.throws(() => fitCampaignImage(node, 0, 600));
});

test("only changed bound URLs are loaded; a failed photo rejects without changing the source", async () => {
  const requested: string[] = [];
  class TestImage {
    crossOrigin = ""; naturalWidth = 600; naturalHeight = 200;
    onload?: () => void; onerror?: () => void;
    set src(value: string) { requested.push(value); queueMicrotask(() => value.includes("broken") ? this.onerror?.() : this.onload?.()); }
  }
  const saved = Object.getOwnPropertyDescriptor(globalThis, "Image");
  Object.defineProperty(globalThis, "Image", { configurable: true, value: TestImage });
  const page = (src: string) => ({ id: "p", name: "p", json: JSON.stringify({ objects: [{ type: "image", objectId: "photo", width: 400, height: 200, src, campaignBinding: { fields: { src: { value: src } } } }] }) });
  try {
    const old = page("https://example.invalid/old.png"), next = page("https://example.invalid/new.png");
    const before = next.json;
    assert.deepEqual(await prepareCampaignImages([old], [old]), [old]);
    assert.equal(requested.length, 0);
    const changed = await prepareCampaignImages([next], [old]);
    assert.equal(JSON.parse(changed[0].json).objects[0].cropX, 100);
    assert.equal(next.json, before);
    await assert.rejects(prepareCampaignImages([page("https://example.invalid/broken.png")], [old]), /previewFailed/);
    assert.equal(requested.length, 2);
  } finally { if (saved) Object.defineProperty(globalThis, "Image", saved); else Reflect.deleteProperty(globalThis, "Image"); mock.reset(); }
});
