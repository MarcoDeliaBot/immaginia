import type { PlannerPdfFont } from "./planner-style";

export type PlannerEmbeddedFontId = Exclude<PlannerPdfFont, "helvetica" | "times" | "courier">;

export interface PlannerFontAsset {
  id: PlannerEmbeddedFontId;
  family: string;
  file: string;
  url: string;
  scripts: readonly string[];
  source: string;
  sourceCommit: string;
  license: "OFL-1.1";
  sha256: string;
  bytes: number;
}

const sourceCommit = "038b637da7b3fd956a4ed93ffc607c3d5e4ce172";
const asset = (
  id: PlannerEmbeddedFontId,
  family: string,
  file: string,
  scripts: readonly string[],
  sha256: string,
  bytes: number,
): PlannerFontAsset => Object.freeze({
  id,
  family,
  file,
  url: `/planner-fonts/${file}`,
  scripts,
  source: "Google Fonts / Noto",
  sourceCommit,
  license: "OFL-1.1",
  sha256,
  bytes,
});

export const PLANNER_FONT_ASSETS: Readonly<Record<PlannerEmbeddedFontId, PlannerFontAsset>> = Object.freeze({
  "noto-sans": asset("noto-sans", "NotoSansPlanner", "NotoSans-Variable.ttf", ["latin", "greek", "cyrillic"], "bfb7bb691513f12e734dc346c03a03f784912432d7e3fa8e56efcf906fe86b3d", 2_049_096),
  "noto-serif": asset("noto-serif", "NotoSerifPlanner", "NotoSerif-Variable.ttf", ["latin", "greek", "cyrillic"], "4d8e6761424656867019081a1a01336f3cb086982682698714054fc33f782713", 1_887_192),
  "noto-sans-arabic": asset("noto-sans-arabic", "NotoSansArabicPlanner", "NotoSansArabic-Variable.ttf", ["arabic"], "63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e", 844_676),
  "noto-sans-sc": asset("noto-sans-sc", "NotoSansSCPlanner", "NotoSansSC-Variable.ttf", ["han-simplified"], "a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da", 17_772_300),
  "noto-sans-tc": asset("noto-sans-tc", "NotoSansTCPlanner", "NotoSansTC-Variable.ttf", ["han-traditional"], "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f", 11_941_968),
  "noto-sans-jp": asset("noto-sans-jp", "NotoSansJPPlanner", "NotoSansJP-Variable.ttf", ["japanese"], "c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f", 9_589_900),
  "noto-sans-kr": asset("noto-sans-kr", "NotoSansKRPlanner", "NotoSansKR-Variable.ttf", ["korean"], "194018e6b2b293a7964f037b25c0249ce1418bc9ab3c971060a03aa57861e252", 10_414_588),
});

export const PLANNER_FONT_LICENSE_URL = "/planner-fonts/OFL-1.1.txt";
