import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { buildPlannerPreviewPdf } from "../src/features/planner/planner-pdf";
import { PLANNER_FREE_POLICY } from "../src/features/planner/planner-render-policy";
import { defaultPlannerSpec } from "../src/features/planner/planner-spec";
import type { PlannerFontBinaryLoader } from "../src/features/planner/planner-font-loader";

const loadFontFromPublic: PlannerFontBinaryLoader = async (asset) => {
  const path = fileURLToPath(new URL(`../public${asset.url}`, import.meta.url));
  const bytes = await readFile(path);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};

const extractText = async (buffer: ArrayBuffer) => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = `${fileURLToPath(new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url)).replaceAll("\\", "/").replace(/\/+$/, "")}/`;
  const document = await pdfjs.getDocument({ data: new Uint8Array(buffer), standardFontDataUrl }).promise;
  try {
    const page = await document.getPage(1);
    const content = await page.getTextContent();
    return content.items.map((item) => "str" in item ? item.str : "").join(" ");
  } finally {
    await document.destroy();
  }
};

for (const sample of [
  { locale: "el-GR", countryCode: "GR", title: "Ημερολόγιο 2027", exactOrder: true },
  { locale: "ar-SA", countryCode: "SA", title: "مخطط 2027", exactOrder: false },
  { locale: "ja-JP", countryCode: "JP", title: "プランナー 2027", exactOrder: true },
  { locale: "ru-RU", countryCode: "RU", title: "Планировщик 2027", exactOrder: true },
  { locale: "zh-CN", countryCode: "CN", title: "计划 2027", exactOrder: true },
  { locale: "zh-TW", countryCode: "TW", title: "計劃 2027", exactOrder: true },
  { locale: "ko-KR", countryCode: "KR", title: "플래너 2027", exactOrder: true },
  { locale: "zh-CN", countryCode: "CN", title: "Planner План 计划 2027", exactOrder: true },
] as const) {
  test(`incorpora ed estrae il font Unicode per ${sample.locale}`, async () => {
    const spec = {
      ...defaultPlannerSpec(sample.locale),
      title: sample.title,
      countryCode: sample.countryCode,
      includeWeeks: false,
      includeTrackers: false,
      notesPages: 0,
    };
    const result = await buildPlannerPreviewPdf(spec, "cover", PLANNER_FREE_POLICY, loadFontFromPublic);
    const source = Buffer.from(result.buffer).toString("latin1");
    const text = await extractText(result.buffer);
    const compactText = text.replace(/\s+/g, "");
    const compactTitle = sample.title.replace(/\s+/g, "");

    assert.match(source, /\/FontFile2/);
    assert.ok(compactText.length >= compactTitle.length);
    if (sample.exactOrder) assert.ok(compactText.includes(compactTitle), `${sample.locale}: ${text}`);
    assert.match(text, /2027/);
  });
}

test("elegante e creativo non chiedono corsivi Noto inesistenti", async () => {
  const messages: string[] = [];
  const previousWarn = console.warn;
  const previousError = console.error;
  console.warn = (...args: unknown[]) => messages.push(args.map(String).join(" "));
  console.error = (...args: unknown[]) => messages.push(args.map(String).join(" "));

  try {
    const base = {
      ...defaultPlannerSpec("ru-RU"),
      startMonth: "2027-01",
      title: "Планировщик 2027",
      countryCode: "RU",
      includeWeeks: false,
      includeTrackers: false,
      notesPages: 1,
    };
    const elegant = await buildPlannerPreviewPdf(
      { ...base, family: "elegant" as const, theme: "elegant" as const },
      "cover",
      PLANNER_FREE_POLICY,
      loadFontFromPublic,
    );
    const creative = await buildPlannerPreviewPdf(
      { ...base, family: "creative" as const, theme: "creative" as const },
      "month:2027-01",
      PLANNER_FREE_POLICY,
      loadFontFromPublic,
    );

    for (const result of [elegant, creative]) {
      const source = Buffer.from(result.buffer).toString("latin1");
      const text = await extractText(result.buffer);
      assert.match(source, /\/FontFile2/);
      assert.match(text, /2027/);
      assert.match(text, /[А-Яа-яЁё]/u);
    }
  } finally {
    console.warn = previousWarn;
    console.error = previousError;
  }

  assert.equal(
    messages.some((message) => /unable to look up font label|font.*italic/i.test(message)),
    false,
    messages.join("\n"),
  );
});
