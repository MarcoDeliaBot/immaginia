import { jsPDF } from "jspdf";

import {
  buildPlannerPageMap,
  getPlannerDurationCounts,
  getPlannerFormat,
  normalizePlannerSpec,
  plannerDateHelpers,
  type PlannerPage,
  type PlannerPageMap,
  type PlannerSpec,
} from "./planner-spec";
import {
  getPlannerLabels,
  systemModuleTitle,
  type PlannerLabels,
} from "./planner-theme";
import {
  resolvePlannerStyle,
  type PlannerPdfFont,
  type PlannerResolvedStyle,
} from "./planner-style";
import {
  PLANNER_FREE_POLICY,
  type PlannerRenderPolicy,
} from "./planner-render-policy";
import {
  registerPlannerDocumentFonts,
  resolvePlannerPdfFontStyle,
  resolvePlannerDocumentFonts,
  type PlannerFontBinaryLoader,
  type PlannerPdfFontStyle,
} from "./planner-font-loader";
import {
  plannerLiveAppearsOnPage,
  type PlannerLivePageReferenceV1,
} from "./planner-live";
import { renderPlannerQrVector } from "./planner-qr";
import {
  layoutPlannerCalendarRows,
  plannerCalendarEventDisplayTitle,
  plannerCalendarEventsForDate,
  plannerCalendarEventTime,
} from "./planner-calendar-sources";

export interface PlannerBuildProgress {
  completed: number;
  total: number;
  stage: "mapping" | "rendering" | "finalizing";
}

export interface PlannerPdfResult {
  buffer: ArrayBuffer;
  pageCount: number;
  widthPt: number;
  heightPt: number;
}

export interface PlannerPreviewPdfResult extends PlannerPdfResult {
  pageId: string;
  pageNumber: number;
}

export interface PlannerPreviewBatchPdfResult extends PlannerPdfResult {
  pageIds: string[];
  pageNumbers: number[];
}

export interface PlannerBuildOptions {
  onProgress?: (progress: PlannerBuildProgress) => void;
  isCancelled?: () => boolean;
  yieldEvery?: number;
  renderPolicy?: PlannerRenderPolicy;
  fontLoader?: PlannerFontBinaryLoader;
}

type Doc = jsPDF;
type Box = { x: number; y: number; w: number; h: number };

const { utcDate, isoDate, monthKey, addDays, addMonths } = plannerDateHelpers;

const setFill = (pdf: Doc, color: string) => pdf.setFillColor(color);
const setDraw = (pdf: Doc, color: string) => pdf.setDrawColor(color);
const setText = (pdf: Doc, color: string) => pdf.setTextColor(color);
const setPlannerFont = (
  pdf: Doc,
  font: PlannerPdfFont,
  style: PlannerPdfFontStyle,
) => pdf.setFont(font, resolvePlannerPdfFontStyle(font, style));
const printSafeLineWidth = (spec: PlannerSpec, width: number) => spec.profile === "kdp" ? Math.max(0.75, width) : width;

const roundedBox = (pdf: Doc, box: Box, style: PlannerResolvedStyle, radius = style.radius) => {
  const { palette } = style;
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.functionalGrid);
  pdf.setLineWidth(style.lineWidth);
  if (style.border === "none") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "F");
    return;
  }
  if (style.border === "double") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "FD");
    setDraw(pdf, palette.subtleRule);
    pdf.roundedRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6, Math.max(0, radius - 2), Math.max(0, radius - 2), "S");
    return;
  }
  if (style.border === "underline") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "F");
    pdf.line(box.x, box.y + box.h, box.x + box.w, box.y + box.h);
    return;
  }
  if (style.border === "shadow") {
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(box.x + 3, box.y + 4, box.w, box.h, radius, radius, "F");
    setFill(pdf, palette.surface);
  }
  pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "FD");
};

const safeText = (pdf: Doc, text: string, x: number, y: number, maxWidth: number, options?: { align?: "left" | "center" | "right" }) => {
  const lines = pdf.splitTextToSize(text, maxWidth);
  pdf.text(lines.slice(0, 2), x, y, options);
};

const destinationForDate = (map: PlannerPageMap, date: string) =>
  map.dayPageByDate.get(date) ?? map.weekPageByDate.get(date) ?? map.monthPageByMonth.get(date.slice(0, 7));

const plannerPageHeaderTitle = (
  page: PlannerPage,
  labels: PlannerLabels,
) => {
  if (page.kind !== "notes" && page.kind !== "paper") return page.title;
  const pageTitle = page.title.trim();
  // I Planner legacy salvano "Notes" come titolo tecnico della ricetta.
  // Non deve affiancarsi alla traduzione visibile ("Note Notes").
  if (
    page.kind === "notes"
    && (pageTitle.toLocaleLowerCase() === "notes" || pageTitle.toLocaleLowerCase() === labels.notes.toLocaleLowerCase())
  ) return labels.notes;
  return `${labels.notes} ${pageTitle}`.trim();
};

const holidayLabelForDate = (spec: PlannerSpec, date: string) => [
  ...(spec.holidays ?? []).filter((holiday) => holiday.date === date).map((holiday) => holiday.localName ?? holiday.name),
  ...(spec.customHolidays ?? []).filter((holiday) => holiday.date === date).map((holiday) => holiday.name),
].filter((label, index, labels) => labels.indexOf(label) === index).slice(0, 2).join(" · ");

const calendarLabelsForDate = (spec: PlannerSpec, date: string, limit: number) =>
  plannerCalendarEventsForDate(spec, date).slice(0, limit).map((event) => {
    const time = plannerCalendarEventTime(event, spec.calendarSources);
    const title = plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale);
    return `${time ? `${time} ` : ""}${title}`.trim();
  });

const linkToPage = (pdf: Doc, enabled: boolean, pageNumber: number | undefined, box: Box) => {
  if (enabled && pageNumber) pdf.link(box.x, box.y, box.w, box.h, { pageNumber, top: 0 });
};

const pageMargins = (spec: PlannerSpec, pageNumber: number, pageCount: number, width: number, style: PlannerResolvedStyle) => {
  const extra = style.extraSafeInsetPt;
  if (spec.profile !== "kdp") {
    const side = Math.max(28, width * 0.055) * style.marginScale + extra;
    return { left: side, right: side, top: 34 * style.marginScale + extra, bottom: 34 * style.marginScale + extra };
  }
  const gutterIn = pageCount <= 150 ? 0.375 : pageCount <= 300 ? 0.5 : pageCount <= 500 ? 0.625 : 0.75;
  const outsideIn = spec.bleed ? 0.375 : 0.25;
  const inside = gutterIn * 72;
  const outside = outsideIn * 72;
  const recto = pageNumber % 2 === 1;
  return {
    left: Math.max((recto ? inside : outside), (recto ? inside : outside) * style.marginScale) + extra,
    right: Math.max((recto ? outside : inside), (recto ? outside : inside) * style.marginScale) + extra,
    top: Math.max(outside, outside * style.marginScale) + extra,
    bottom: Math.max(outside, outside * style.marginScale) + extra,
  };
};

const drawBackground = (pdf: Doc, width: number, height: number, style: PlannerResolvedStyle, spec: PlannerSpec) => {
  const { palette } = style;
  const insetBackground = spec.profile === "kdp" && spec.bleed && !style.extendBackgroundIntoBleed;
  setFill(pdf, insetBackground ? "#FFFFFF" : palette.page);
  pdf.rect(0, 0, width, height, "F");
  if (insetBackground) {
    setFill(pdf, palette.page);
    pdf.rect(4.5, 9, width - 9, height - 18, "F");
  }
  setDraw(pdf, palette.subtleRule);
  pdf.setLineWidth(printSafeLineWidth(spec, Math.max(0.35, style.lineWidth * 0.5)));
  if (style.background === "pinstripe") {
    for (let x = 0; x < width; x += 24 * style.spacingScale) pdf.line(x, 0, x, height);
  }
  if (style.background === "grid" || style.background === "dark-grid") {
    const step = 30 * style.spacingScale;
    for (let x = 0; x < width; x += step) pdf.line(x, 0, x, height);
    for (let y = 0; y < height; y += step) pdf.line(0, y, width, y);
  }
  if (style.background === "dots") {
    setFill(pdf, palette.subtleRule);
    const step = 68 * style.spacingScale;
    for (let x = step; x < width; x += step) for (let y = step; y < height; y += step) pdf.circle(x, y, 0.8, "F");
  }
  if (style.background === "botanical") {
    setDraw(pdf, palette.accentSoft);
    for (let index = 0; index < 4; index += 1) {
      const x = index % 2 ? width - 22 : 22;
      const y = index < 2 ? 42 + index * 32 : height - 42 - (index - 2) * 32;
      pdf.ellipse(x, y, 7, 16, "S");
      pdf.line(x, y + 14, x + (index % 2 ? -12 : 12), y + 28);
    }
  }
  if (style.background === "collage") {
    setFill(pdf, palette.accentSoft);
    pdf.triangle(0, 0, width * 0.28, 0, 0, height * 0.2, "F");
    setFill(pdf, palette.surface);
    pdf.triangle(width, height, width * 0.72, height, width, height * 0.78, "F");
  }

};

const drawStudioPageCapsules = (
  pdf: Doc,
  width: number,
  height: number,
  style: PlannerResolvedStyle,
) => {
  if (style.family !== "studio") return;
  const { palette } = style;
  setFill(pdf, palette.accentSoft);
  pdf.roundedRect(width - 38, 54, 74, 26, 13, 13, "F");
  setFill(pdf, palette.accent);
  pdf.roundedRect(-28, height - 82, 62, 30, 15, 15, "F");
};

const drawTabs = (
  pdf: Doc,
  spec: PlannerSpec,
  map: PlannerPageMap,
  page: PlannerPage,
  style: PlannerResolvedStyle,
  width: number,
  height: number,
  linkAnnotations: boolean,
) => {
  if (style.family === "legacy" && !spec.hyperlinks) return;
  const { palette } = style;
  const months = [...map.monthPageByMonth.keys()];
  const tabHeight = Math.min(30, (height - 88) / (months.length + 1));
  const tabWidth = Math.min(style.tabs === "bubble" ? 40 : 34, width * 0.06);
  const x = width - tabWidth;
  const homeBox = { x, y: 24, w: tabWidth, h: tabHeight };
  const radius = style.tabs === "square" || style.tabs === "line" ? 0 : style.tabs === "bubble" ? tabHeight / 2 : Math.min(8, style.radius);
  const tab = (box: Box, active: boolean, odd = false) => {
    setFill(pdf, active ? palette.ink : odd ? palette.accentSoft : palette.accent);
    setDraw(pdf, active ? palette.ink : palette.accent);
    pdf.setLineWidth(active ? Math.max(1.5, style.lineWidth) : style.lineWidth);
    if (style.tabs === "line") {
      pdf.rect(box.x + box.w - 6, box.y, 6, box.h, "F");
    } else if (style.tabs === "tag") {
      pdf.triangle(box.x - 6, box.y, box.x, box.y + box.h / 2, box.x - 6, box.y + box.h, "F");
      pdf.roundedRect(box.x - 1, box.y, box.w + 1, box.h, radius, radius, "F");
    } else if (style.tabs === "leaf") {
      pdf.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2 + 3, box.h / 2, "F");
    } else if (style.tabs === "neon") {
      pdf.roundedRect(box.x - 3, box.y, box.w + 3, box.h, radius, radius, "S");
    } else {
      pdf.roundedRect(box.x - 3, box.y, box.w + 3, box.h, radius, radius, "F");
    }
  };
  tab(homeBox, page.kind === "year");
  setText(pdf, page.kind === "year" ? palette.page : palette.onAccent);
  pdf.setFontSize(8);
  pdf.text("H", x + tabWidth / 2, homeBox.y + tabHeight / 2 + 2, { align: "center" });
  linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), homeBox);
  months.forEach((month, index) => {
    const date = utcDate(`${month}-01`);
    const label = new Intl.DateTimeFormat(spec.locale, { month: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", "")
      .slice(0, 3)
      .toUpperCase();
    const box = { x, y: 24 + (index + 1) * tabHeight, w: tabWidth, h: tabHeight - 2 };
    const active = page.month === month;
    tab(box, active, index % 2 === 1);
    setText(pdf, active ? palette.page : index % 2 ? palette.accentInk : palette.onAccent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(6.5);
    pdf.text(label, x + tabWidth / 2, box.y + box.h / 2 + 2, { align: "center" });
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.monthPageByMonth.get(month), box);
  });
};

const drawHeader = (
  pdf: Doc,
  page: PlannerPage,
  style: PlannerResolvedStyle,
  box: Box,
  subtitle?: string,
) => {
  const { palette } = style;
  if (style.header === "band" || style.header === "banner") {
    setFill(pdf, style.header === "banner" ? palette.accentSoft : palette.accent);
    pdf.roundedRect(box.x - 8, box.y - 6, box.w + 16, 58, style.header === "banner" ? style.radius : 0, style.header === "banner" ? style.radius : 0, "F");
  }
  setText(pdf, palette.ink);
  if (style.header === "band") setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(Math.min(31, (box.w / 17) * style.titleScale));
  const centered = style.header === "centered";
  const titleX = centered ? box.x + box.w / 2 : box.x + (style.header === "number" ? 72 : 0);
  safeText(pdf, page.title, titleX, box.y + 24, style.header === "number" ? box.w - 72 : box.w, { align: centered ? "center" : "left" });
  if (style.header === "number") {
    setFill(pdf, palette.accent);
    pdf.roundedRect(box.x, box.y + 2, 48, 34, style.radius, style.radius, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.displayFont, "bold");
    pdf.setFontSize(15);
    const sectionNumber = ({ year: "01", month: "02", week: "03", day: "04", module: "05", notes: "06", paper: "07", cover: "00" } as const)[page.kind];
    pdf.text(sectionNumber, box.x + 24, box.y + 24, { align: "center" });
  }
  if (style.header === "breadcrumb") {
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(7);
    pdf.text(`IMM/${page.kind.toUpperCase()}/${page.id.replaceAll(":", "-").toUpperCase()}`, box.x, box.y - 3);
  }
  if (subtitle) {
    setText(pdf, palette.muted);
    if (style.header === "band") setText(pdf, palette.onAccent);
  setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.setFontSize(9 * style.bodyScale);
    pdf.text(subtitle, centered ? box.x + box.w / 2 : titleX, box.y + 42, { align: centered ? "center" : "left" });
  }
  if (style.header !== "quiet" && style.header !== "band" && style.header !== "banner") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(style.header === "sprig" ? 1 : 2);
    const lineW = centered ? Math.min(108, box.w / 3) : Math.min(style.header === "offset" ? 150 : 72, box.w / 3);
    const lineX = centered ? box.x + (box.w - lineW) / 2 : box.x;
    pdf.line(lineX, box.y + 52, lineX + lineW, box.y + 52);
    if (style.header === "sprig") {
      setDraw(pdf, palette.accentAlt);
      pdf.ellipse(lineX + lineW + 10, box.y + 49, 8, 3, "S");
      pdf.ellipse(lineX + lineW + 18, box.y + 55, 8, 3, "S");
    }
  }
};

const drawFooter = (
  pdf: Doc,
  page: PlannerPage,
  pageNumber: number,
  pageCount: number,
  style: PlannerResolvedStyle,
  box: Box,
) => {
  if (style.footer === "none") return;
  const { palette } = style;
  const y = box.y + box.h + 20;
  setText(pdf, palette.muted);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7.5 * style.bodyScale);
  if (style.footer === "progress") {
    setDraw(pdf, palette.subtleRule);
    pdf.setLineWidth(3);
    pdf.line(box.x, y, box.x + box.w, y);
    setDraw(pdf, palette.accent);
    pdf.line(box.x, y, box.x + box.w * (pageNumber / pageCount), y);
  } else if (style.footer === "coordinates") {
    setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.text(`${String(pageNumber).padStart(3, "0")} / ${String(pageCount).padStart(3, "0")}  ·  ${page.kind.toUpperCase()}`, box.x, y);
  } else if (style.footer === "centered") {
    pdf.text(`—  ${pageNumber}  —`, box.x + box.w / 2, y, { align: "center" });
  } else if (style.footer === "signature") {
    setPlannerFont(pdf, style.displayFont, "italic");
    pdf.text(`${page.kind.toUpperCase()}  ·  ${pageNumber}`, box.x + box.w, y, { align: "right" });
  } else if (style.footer === "dots") {
    setFill(pdf, palette.accent);
    for (let dot = 0; dot < 5; dot += 1) pdf.circle(box.x + box.w / 2 + (dot - 2) * 9, y - 2, dot === pageNumber % 5 ? 2.5 : 1.2, "F");
  } else {
    pdf.text(style.footer === "brand" ? `PLANNER  ·  ${page.kind.toUpperCase()}` : `${page.kind.toUpperCase()}  ·  ${pageNumber}`, box.x, y);
    pdf.text(`${pageNumber} / ${pageCount}`, box.x + box.w, y, { align: "right" });
  }
};

const drawAttribution = (
  pdf: Doc,
  pageNumber: number,
  pageCount: number,
  style: PlannerResolvedStyle,
  area: Box,
  spec: PlannerSpec,
  policy: PlannerRenderPolicy,
) => {
  if (
    policy.attribution !== "made-with-immaginia"
    || (pageNumber !== 1 && pageNumber !== pageCount)
  ) return;

  const label = "Made with Immaginia";
  const { palette } = style;
  pdf.setLineDashPattern([], 0);
  pdf.setCharSpace(0);
  setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize(7);
  const width = Math.max(92, pdf.getTextWidth(label) + 14);
  const height = 17;
  const x = area.x + area.w - width;
  const y = area.y + area.h - height;
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.accentSoft);
  pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
  pdf.roundedRect(x, y, width, height, 5, 5, "FD");
  setText(pdf, palette.ink);
  pdf.text(label, x + width / 2, y + 11.5, { align: "center" });
};

const PLANNER_LIVE_BAND_HEIGHT = 84;

const drawPlannerLivePage = (
  pdf: Doc,
  reference: PlannerLivePageReferenceV1,
  style: PlannerResolvedStyle,
  area: Box,
  spec: PlannerSpec,
  linkAnnotations: boolean,
) => {
  const { palette } = style;
  const inset = 5;
  const card = {
    x: area.x,
    y: area.y + inset,
    w: area.w,
    h: Math.max(64, area.h - inset * 2),
  };
  const qrSize = Math.min(60, card.h - 8);
  const qr = {
    x: card.x + card.w - qrSize - 6,
    y: card.y + (card.h - qrSize) / 2,
    size: qrSize,
  };
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.accentSoft);
  pdf.setLineWidth(printSafeLineWidth(spec, Math.max(0.5, style.lineWidth)));
  pdf.roundedRect(card.x, card.y, card.w, card.h, Math.min(10, style.radius), Math.min(10, style.radius), "FD");

  const italian = spec.locale.toLowerCase().startsWith("it");
  const eyebrow = reference.label || (italian ? "PAGINA VIVA" : "LIVE PAGE");
  const help = italian
    ? "Inquadra il QR per vedere gli aggiornamenti di questo Planner."
    : "Scan the QR code to see this Planner's latest updates.";
  setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize(8 * style.bodyScale);
  pdf.text(eyebrow.toUpperCase(), card.x + 12, card.y + 20);
  setText(pdf, palette.ink);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7.5 * style.bodyScale);
  safeText(pdf, help, card.x + 12, card.y + 37, Math.max(40, card.w - qrSize - 36));
  setText(pdf, palette.muted);
  pdf.setFontSize(6.5);
  const urlLabel = reference.publicUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  safeText(pdf, urlLabel, card.x + 12, card.y + card.h - 9, Math.max(40, card.w - qrSize - 36));

  renderPlannerQrVector(pdf, reference.publicUrl, qr);
  if (linkAnnotations && spec.profile === "digital") {
    pdf.link(card.x, card.y, card.w, card.h, { url: reference.publicUrl });
  }
};

const drawCover = (
  pdf: Doc,
  page: PlannerPage,
  map: PlannerPageMap,
  spec: PlannerSpec,
  style: PlannerResolvedStyle,
  labels: PlannerLabels,
  area: Box,
  linkAnnotations: boolean,
) => {
  const { palette } = style;
  const cx = area.x + area.w / 2;
  const duration = getPlannerDurationCounts(spec);
  const durationOrdinal = String(duration.months).padStart(2, "0");
  const durationSummary = `${duration.months} / ${duration.weeks} / ${duration.days}`;
  const title = (x: number, y: number, width: number, align: "left" | "center" = "center", scale = 1) => {
    setText(pdf, palette.ink);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.min(50, (area.w / 9) * style.titleScale * scale));
    safeText(pdf, page.title, x, y, width, { align });
  };

  if (style.cover === "studio-orbs") {
    // Screenshot-faithful cover: both shapes are elongated pills clipped by
    // the physical page edge. They intentionally are not circles.
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(
      area.x + area.w * 0.77,
      area.y + area.h * 0.08,
      area.w * 0.42,
      area.h * 0.35,
      area.w * 0.2,
      area.w * 0.2,
      "F",
    );
    setFill(pdf, palette.accent);
    pdf.roundedRect(
      area.x - area.w * 0.145,
      area.y + area.h * 0.675,
      area.w * 0.2,
      area.h * 0.255,
      area.w * 0.1,
      area.w * 0.1,
      "F",
    );
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(3);
    pdf.setLineCap("round");
    pdf.line(cx - 27, area.y + area.h * 0.34, cx + 27, area.y + area.h * 0.34);
    pdf.setLineCap("butt");
    title(cx, area.y + area.h * 0.42, area.w * 0.74);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8);
    pdf.text("IMMAGINIA PLANNER STUDIO", cx, area.y + area.h * 0.47, { align: "center", charSpace: 1.5 });
    const months = [...map.monthPageByMonth.keys()];
    const coverTabs = [
      map.pageNumberById.get("year"),
      ...[0, 3, 6, 9].map((index) => map.monthPageByMonth.get(months[index] ?? "")),
    ];
    coverTabs.forEach((destination, index) => {
      const tab = {
        x: area.x + area.w - 12,
        y: area.y + area.h * (0.18 + index * 0.062),
        w: 54,
        h: 18,
      };
      setFill(pdf, index % 2 ? palette.accentAlt : palette.accent);
      pdf.roundedRect(tab.x, tab.y, tab.w, tab.h, 9, 9, "F");
      linkToPage(pdf, spec.hyperlinks && linkAnnotations, destination, tab);
    });
  } else if (style.cover === "legacy-orbs") {
    setFill(pdf, palette.accentSoft);
    pdf.circle(
      area.x + area.w * (style.cover === "legacy-orbs" ? 0.78 : 0.82),
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.2 : 0.18),
      area.w * (style.cover === "legacy-orbs" ? 0.27 : 0.29),
      "F",
    );
    setFill(pdf, palette.accent);
    pdf.circle(
      area.x + area.w * (style.cover === "legacy-orbs" ? 0.12 : 0.08),
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.78 : 0.82),
      area.w * (style.cover === "legacy-orbs" ? 0.16 : 0.17),
      "F",
    );
    title(
      cx,
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.43 : 0.45),
      area.w * (style.cover === "legacy-orbs" ? 0.76 : 0.78),
    );
  } else if (style.cover === "minimal-type") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(7);
    pdf.line(area.x, area.y + 18, area.x + area.w * 0.22, area.y + 18);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(10);
    pdf.text(`01 / ${durationOrdinal}`, area.x, area.y + 64);
    title(area.x, area.y + area.h * 0.42, area.w * 0.78, "left", 1.18);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(1);
    pdf.line(area.x, area.y + area.h * 0.5, area.x + area.w, area.y + area.h * 0.5);
    pdf.line(area.x + area.w * 0.72, area.y + area.h * 0.5, area.x + area.w * 0.72, area.y + area.h * 0.88);
  } else if (style.cover === "elegant-frame") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1.2);
    pdf.rect(area.x + 10, area.y + 10, area.w - 20, area.h - 20, "S");
    setDraw(pdf, palette.accentAlt);
    pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
    pdf.rect(area.x + 18, area.y + 18, area.w - 36, area.h - 36, "S");
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.displayFont, "italic");
    pdf.setFontSize(16);
    pdf.text(`—   01 / ${durationOrdinal}   —`, cx, area.y + area.h * 0.32, { align: "center" });
    title(cx, area.y + area.h * 0.47, area.w * 0.7, "center", 1.02);
    setDraw(pdf, palette.accent);
    pdf.line(cx - 50, area.y + area.h * 0.54, cx + 50, area.y + area.h * 0.54);
  } else if (style.cover === "botanical-leaves") {
    setFill(pdf, palette.accentSoft);
    pdf.circle(area.x + area.w * 0.16, area.y + area.h * 0.18, area.w * 0.2, "F");
    pdf.circle(area.x + area.w * 0.84, area.y + area.h * 0.82, area.w * 0.22, "F");
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1.2);
    for (let leaf = 0; leaf < 6; leaf += 1) {
      pdf.ellipse(area.x + 24 + leaf * 10, area.y + 42 + leaf * 13, 7, 16, "S");
      pdf.ellipse(area.x + area.w - 24 - leaf * 10, area.y + area.h - 42 - leaf * 13, 7, 16, "S");
    }
    title(cx, area.y + area.h * 0.46, area.w * 0.72);
    setText(pdf, palette.muted);
  setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.setFontSize(10);
    pdf.text(durationSummary, cx, area.y + area.h * 0.53, { align: "center" });
  } else if (style.cover === "professional-rail") {
    setFill(pdf, palette.accent);
    pdf.rect(area.x, area.y, area.w * 0.18, area.h, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(10);
    pdf.text(durationSummary, area.x + area.w * 0.09, area.y + 28, { align: "center", angle: 90 });
    setText(pdf, palette.muted);
    pdf.setFontSize(8);
    pdf.text(`01  /  ${durationOrdinal}`, area.x + area.w * 0.25, area.y + area.h * 0.28);
    title(area.x + area.w * 0.25, area.y + area.h * 0.42, area.w * 0.68, "left", 1.05);
    setDraw(pdf, palette.functionalGrid);
    for (let row = 0; row < 4; row += 1) pdf.line(area.x + area.w * 0.25, area.y + area.h * (0.58 + row * 0.06), area.x + area.w * 0.92, area.y + area.h * (0.58 + row * 0.06));
  } else if (style.cover === "modern-bento") {
    const gap = 12;
    const top = { x: area.x, y: area.y, w: area.w * 0.62, h: area.h * 0.28 };
    roundedBox(pdf, top, style, style.radius);
    setFill(pdf, palette.accent);
    pdf.roundedRect(area.x + top.w + gap, area.y, area.w - top.w - gap, top.h, style.radius, style.radius, "F");
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(area.x, area.y + top.h + gap, area.w, area.h * 0.22, style.radius, style.radius, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.displayFont, "bold");
    pdf.setFontSize(48);
    pdf.text(String(duration.months), area.x + area.w - 20, area.y + top.h - 22, { align: "right" });
    title(area.x + 22, area.y + top.h + gap + area.h * 0.13, area.w - 44, "left", 1.12);
  } else if (style.cover === "creative-collage") {
    setFill(pdf, palette.accentSoft);
    pdf.rect(area.x + area.w * 0.08, area.y + area.h * 0.12, area.w * 0.72, area.h * 0.3, "F");
    setFill(pdf, palette.accentAlt);
    pdf.triangle(area.x + area.w * 0.62, area.y + area.h * 0.08, area.x + area.w * 0.94, area.y + area.h * 0.3, area.x + area.w * 0.72, area.y + area.h * 0.48, "F");
    setDraw(pdf, palette.ink);
    pdf.setLineWidth(2);
    pdf.rect(area.x + area.w * 0.14, area.y + area.h * 0.3, area.w * 0.72, area.h * 0.32, "S");
    title(area.x + area.w * 0.2, area.y + area.h * 0.48, area.w * 0.58, "left", 1.1);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(9);
    pdf.text(durationSummary, area.x + area.w * 0.2, area.y + area.h * 0.58);
  } else if (style.cover === "playful-arches") {
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(area.x + area.w * 0.08, area.y + area.h * 0.1, area.w * 0.36, area.h * 0.42, area.w * 0.18, area.w * 0.18, "F");
    setFill(pdf, palette.accentAlt);
    pdf.roundedRect(area.x + area.w * 0.55, area.y + area.h * 0.47, area.w * 0.34, area.h * 0.35, area.w * 0.17, area.w * 0.17, "F");
    setFill(pdf, palette.accent);
    for (let dot = 0; dot < 12; dot += 1) pdf.circle(area.x + 16 + (dot * 41) % area.w, area.y + 26 + (dot * 67) % area.h, 3 + (dot % 3), "F");
    setFill(pdf, palette.surface);
    pdf.roundedRect(area.x + area.w * 0.15, area.y + area.h * 0.32, area.w * 0.7, area.h * 0.27, 24, 24, "F");
    title(cx, area.y + area.h * 0.46, area.w * 0.62, "center", 1.08);
  } else {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1);
    for (let ring = 0; ring < 5; ring += 1) pdf.circle(cx, area.y + area.h * 0.42, 52 + ring * 24, "S");
    setFill(pdf, palette.surface);
    pdf.roundedRect(area.x + area.w * 0.12, area.y + area.h * 0.32, area.w * 0.76, area.h * 0.22, 12, 12, "F");
    title(cx, area.y + area.h * 0.44, area.w * 0.66, "center", 0.98);
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8);
    pdf.text(`${durationOrdinal} M  ·  ${duration.weeks} W  ·  ${duration.days} D`, cx, area.y + area.h * 0.59, { align: "center" });
  }

  const legacyCover = style.cover === "legacy-orbs";
  const originalStudioCover = style.cover === "studio-orbs";
  if (originalStudioCover) {
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), {
      x: area.x + area.w * 0.28,
      y: area.y + area.h * 0.32,
      w: area.w * 0.44,
      h: area.h * 0.2,
    });
    return;
  }
  const startBox = {
    x: area.x + area.w * (legacyCover ? 0.29 : 0.31),
    y: area.y + area.h * (legacyCover ? 0.61 : 0.68),
    w: area.w * (legacyCover ? 0.42 : 0.38),
    h: 42,
  };
  setFill(pdf, palette.ink);
  const startRadius = legacyCover ? 16 : Math.min(16, style.radius);
  pdf.roundedRect(startBox.x, startBox.y, startBox.w, startBox.h, startRadius, startRadius, "F");
  setText(pdf, palette.page);
    setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize((legacyCover ? 10 : 9) * style.bodyScale);
  pdf.text(legacyCover ? "START  >" : `${labels.openPlanner.toUpperCase()}  ›`, startBox.x + startBox.w / 2, startBox.y + 26, { align: "center" });
  linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), startBox);
};

const drawYear = (pdf: Doc, map: PlannerPageMap, spec: PlannerSpec, style: PlannerResolvedStyle, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  const { palette } = style;
  const months = [...map.monthPageByMonth.keys()];
  const dense = months.length > 12;
  const gap = (dense ? 5 : 10) * style.spacingScale;
  const headerHeight = dense ? 54 : 70;
  const top = area.y + headerHeight;
  let columns = Math.min(months.length, Math.max(style.yearColumns, months.length > 18 ? 4 : months.length > 12 ? 3 : style.yearColumns));
  const maximumColumns = Math.min(6, Math.max(1, months.length));
  const availableHeight = area.h - headerHeight - 15;
  while (columns < maximumColumns) {
    const candidateRows = Math.ceil(months.length / columns);
    const candidateHeight = (availableHeight - gap * (candidateRows - 1)) / candidateRows;
    if (candidateHeight >= 48) break;
    columns += 1;
  }
  const rows = Math.ceil(months.length / columns);
  const cardW = (area.w - gap * (columns - 1)) / columns;
  const cardH = (availableHeight - gap * (rows - 1)) / rows;
  months.forEach((month, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const box = { x: area.x + col * (cardW + gap), y: top + row * (cardH + gap), w: cardW, h: cardH };
    roundedBox(pdf, box, style);
    const date = utcDate(`${month}-01`);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.max(7, (dense ? 9 : 12) * style.bodyScale));
    safeText(pdf, new Intl.DateTimeFormat(spec.locale, { month: dense || cardW < 105 ? "short" : "long", year: dense ? "2-digit" : undefined, timeZone: "UTC" }).format(date), box.x + 8, box.y + (dense ? 16 : 20), box.w - 16);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(style.lineWidth);
    if (style.family === "modern" && !dense) {
      setFill(pdf, index % 2 ? palette.accentSoft : palette.accent);
      pdf.roundedRect(box.x + box.w - 34, box.y + 8, 24, 24, style.radius, style.radius, "F");
      setText(pdf, index % 2 ? palette.accentInk : palette.onAccent);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(11);
      pdf.text(String(index + 1).padStart(2, "0"), box.x + box.w - 22, box.y + 24, { align: "center" });
    }
    const lineTop = dense ? 27 : 35;
    const lineGap = dense ? 10 : 14;
    const lineCount = Math.max(1, Math.min(4, Math.floor((cardH - lineTop - 5) / lineGap) + 1));
    for (let line = 0; line < lineCount; line += 1) pdf.line(box.x + 8, box.y + lineTop + line * lineGap, box.x + box.w - 8, box.y + lineTop + line * lineGap);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.monthPageByMonth.get(month), box);
  });
  setText(pdf, palette.muted);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(8);
  pdf.text(labels.months, area.x + area.w, area.y + 22, { align: "right" });
};

const drawMonth = (pdf: Doc, page: PlannerPage, map: PlannerPageMap, spec: PlannerSpec, style: PlannerResolvedStyle, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const { palette } = style;
  const first = utcDate(page.date);
  const gridStart = (() => {
    const offset = (first.getUTCDay() - spec.weekStartsOn + 7) % 7;
    return addDays(first, -offset);
  })();
  const gridY = area.y + 93;
  const bottom = style.monthLayout === "bottom";
  const sideW = bottom ? area.w : Math.max(100, area.w * 0.22);
  const sideGap = 13 * style.spacingScale;
  const calendarW = bottom ? area.w : area.w - sideW - sideGap;
  const calendarX = style.monthLayout === "sidebar-left" ? area.x + sideW + sideGap : area.x;
  const bottomPanelsH = bottom ? Math.max(82, area.h * 0.18) : 0;
  const cellW = calendarW / 7;
  const cellH = (area.h - 110 - bottomPanelsH) / 6;
  for (let day = 0; day < 7; day += 1) {
    const labelDate = addDays(gridStart, day);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(7 * style.bodyScale);
    pdf.text(new Intl.DateTimeFormat(spec.locale, { weekday: "short", timeZone: "UTC" }).format(labelDate).slice(0, 3).toUpperCase(), calendarX + day * cellW + 5, gridY - 7);
  }
  for (let index = 0; index < 42; index += 1) {
    const date = addDays(gridStart, index);
    const row = Math.floor(index / 7);
    const col = index % 7;
    const box = { x: calendarX + col * cellW, y: gridY + row * cellH, w: cellW, h: cellH };
    setFill(pdf, monthKey(date) === page.month ? palette.surface : palette.page);
    if (style.family === "playful" && (col === 0 || col === 6)) setFill(pdf, palette.accentSoft);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(style.lineWidth);
    if (style.family === "elegant") pdf.roundedRect(box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3, 2, 2, "FD");
    else pdf.rect(box.x, box.y, box.w, box.h, "FD");
    setText(pdf, monthKey(date) === page.month ? palette.ink : palette.muted);
    setPlannerFont(pdf, style.bodyFont, date.getUTCDate() === 1 ? "bold" : "normal");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(String(date.getUTCDate()), box.x + 5, box.y + 12);
    const holiday = holidayLabelForDate(spec, isoDate(date));
    if (holiday && monthKey(date) === page.month) {
      setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(4.5, 5.5 * style.bodyScale));
      safeText(pdf, holiday, box.x + 5, box.y + 23, box.w - 9);
    }
    if (monthKey(date) === page.month) {
      const calendarLabels = calendarLabelsForDate(spec, isoDate(date), cellH < 48 ? 1 : 2);
      if (calendarLabels.length > 0) {
        setFill(pdf, palette.accent);
        pdf.roundedRect(box.x + 5, box.y + (holiday ? 30 : 19), 3, Math.max(8, calendarLabels.length * 8), 1.5, 1.5, "F");
        setText(pdf, palette.ink);
        setPlannerFont(pdf, style.bodyFont, "normal");
        pdf.setFontSize(Math.max(4.2, 5 * style.bodyScale));
        calendarLabels.forEach((label, labelIndex) => {
          safeText(pdf, label, box.x + 11, box.y + (holiday ? 36 : 25) + labelIndex * 9, box.w - 15);
        });
      }
    }
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, destinationForDate(map, isoDate(date)), box);
  }
  const sideX = bottom ? area.x : style.monthLayout === "sidebar-left" ? area.x : area.x + calendarW + sideGap;
  const sideY = bottom ? gridY + cellH * 6 + sideGap : area.y + 73;
  const available = bottom ? bottomPanelsH - sideGap : area.h - 73;
  const boxH = bottom ? available : (available - sideGap) / 2;
  const boxW = bottom ? (sideW - sideGap) / 2 : sideW;
  [labels.priorities, labels.notes].forEach((title, index) => {
    const box = bottom
      ? { x: sideX + index * (boxW + sideGap), y: sideY, w: boxW, h: boxH }
      : { x: sideX, y: sideY + index * (boxH + sideGap), w: sideW, h: boxH };
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(9 * style.bodyScale);
    pdf.text(title.toUpperCase(), box.x + 10, box.y + 18);
    setDraw(pdf, palette.functionalGrid);
    const lineCount = Math.max(2, Math.min(6, Math.floor((box.h - 40) / 18)));
    for (let line = 0; line < lineCount; line += 1) pdf.line(box.x + 10, box.y + 36 + line * 18, box.x + box.w - 10, box.y + 36 + line * 18);
  });
};

const drawWeek = (pdf: Doc, page: PlannerPage, map: PlannerPageMap, spec: PlannerSpec, style: PlannerResolvedStyle, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const { palette } = style;
  const start = utcDate(page.date);
  const top = area.y + 72;
  const gap = 8 * style.spacingScale;
  const cardBox = (day: number): Box => {
    if (style.weekLayout === "bands") {
      const cellH = (area.h - 92 - gap * 6) / 7;
      return { x: area.x, y: top + day * (cellH + gap), w: area.w, h: cellH };
    }
    if (style.weekLayout === "columns") {
      const cellW = (area.w - gap * 6) / 7;
      return { x: area.x + day * (cellW + gap), y: top, w: cellW, h: area.h - 92 };
    }
    const cellW = (area.w - gap) / 2;
    const cellH = (area.h - 92 - gap * 3) / 4;
    return { x: area.x + (day % 2) * (cellW + gap), y: top + Math.floor(day / 2) * (cellH + gap), w: cellW, h: cellH };
  };
  for (let day = 0; day < 7; day += 1) {
    const date = addDays(start, day);
    const box = cardBox(day);
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.max(7, 9 * style.bodyScale));
    const dayLabel = new Intl.DateTimeFormat(spec.locale, { weekday: style.weekLayout === "columns" ? "short" : "long", day: "numeric", month: "short", timeZone: "UTC" }).format(date);
    safeText(pdf, dayLabel, box.x + 10, box.y + 18, box.w - 20);
    const holiday = holidayLabelForDate(spec, isoDate(date));
    if (holiday && style.weekLayout !== "columns") {
      setText(pdf, palette.accent);
    setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(5, 6 * style.bodyScale));
      if (style.weekLayout === "bands") {
        const labelX = box.x + Math.min(130, box.w * 0.23);
        safeText(pdf, holiday, labelX, box.y + 18, Math.max(50, box.w * 0.2));
      } else {
        safeText(pdf, holiday, box.x + 10, box.y + 30, box.w - 20);
      }
    }
    const calendarLabels = calendarLabelsForDate(spec, isoDate(date), style.weekLayout === "bands" ? 2 : 3);
    if (calendarLabels.length > 0) {
      const eventTop = style.weekLayout === "bands" ? box.y + 18 : box.y + (holiday ? 43 : 31);
      const eventX = style.weekLayout === "bands" ? box.x + Math.min(255, box.w * 0.46) : box.x + 10;
      setText(pdf, palette.ink);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(4.7, 5.8 * style.bodyScale));
      calendarLabels.forEach((label, labelIndex) => safeText(pdf, `• ${label}`, eventX, eventTop + labelIndex * 10, box.x + box.w - eventX - 10));
    }
    setDraw(pdf, palette.functionalGrid);
    const lineStart = style.weekLayout === "bands"
      ? box.x + (holiday ? Math.min(255, box.w * 0.46) : Math.min(130, box.w * 0.23))
      : box.x + 10;
    const lineTop = style.weekLayout === "bands" ? box.y + 16 : box.y + (holiday ? 45 : 35);
    const lineCount = style.weekLayout === "columns" ? Math.max(5, Math.floor((box.h - 44) / 24)) : style.weekLayout === "bands" ? 1 : 3;
    for (let line = 0; line < lineCount; line += 1) pdf.line(lineStart, lineTop + line * 18, box.x + box.w - 10, lineTop + line * 18);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.dayPageByDate.get(isoDate(date)), box);
  }
  if (style.weekLayout === "cards") {
    const lastBox = cardBox(7);
    roundedBox(pdf, lastBox, style);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(labels.notes.toUpperCase(), lastBox.x + 10, lastBox.y + 18);
    setDraw(pdf, palette.functionalGrid);
    for (let line = 0; line < 3; line += 1) pdf.line(lastBox.x + 10, lastBox.y + 35 + line * 16, lastBox.x + lastBox.w - 10, lastBox.y + 35 + line * 16);
  }
};

const drawDay = (pdf: Doc, page: PlannerPage, spec: PlannerSpec, style: PlannerResolvedStyle, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const { palette } = style;
  const top = area.y + 74;
  const gap = 12 * style.spacingScale;
  const leftW = area.w * 0.62;
  const rightW = area.w - leftW - gap;
  let schedule: Box;
  let tasks: Box;
  let notes: Box;
  if (style.dayLayout === "bento") {
    const topH = (area.h - 104) * 0.3;
    tasks = { x: area.x, y: top, w: (area.w - gap) * 0.58, h: topH };
    notes = { x: tasks.x + tasks.w + gap, y: top, w: area.w - tasks.w - gap, h: topH };
    schedule = { x: area.x, y: top + topH + gap, w: area.w, h: area.h - 92 - topH - gap };
  } else if (style.dayLayout === "schedule-right") {
    tasks = { x: area.x, y: top, w: rightW, h: (area.h - 104) * 0.6 };
    notes = { x: area.x, y: tasks.y + tasks.h + gap, w: rightW, h: area.h - 104 - tasks.h };
    schedule = { x: area.x + rightW + gap, y: top, w: leftW, h: area.h - 92 };
  } else {
    schedule = { x: area.x, y: top, w: leftW, h: area.h - 92 };
    tasks = { x: area.x + leftW + gap, y: top, w: rightW, h: (area.h - 104) * 0.6 };
    notes = { x: tasks.x, y: tasks.y + tasks.h + gap, w: rightW, h: area.h - 104 - tasks.h };
  }
  [schedule, tasks, notes].forEach((box) => roundedBox(pdf, box, style));
  setText(pdf, palette.accentInk);
  setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(9 * style.bodyScale);
  pdf.text(labels.schedule.toUpperCase(), schedule.x + 12, schedule.y + 20);
  pdf.text(labels.tasks.toUpperCase(), tasks.x + 12, tasks.y + 20);
  pdf.text(labels.notes.toUpperCase(), notes.x + 12, notes.y + 20);
  setDraw(pdf, palette.functionalGrid);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7 * style.bodyScale);
  const calendarEvents = plannerCalendarEventsForDate(spec, page.date).slice(0, 12);
  for (let hour = 6; hour <= 22; hour += 1) {
    const y = schedule.y + 38 + (hour - 6) * ((schedule.h - 50) / 17);
    setText(pdf, palette.muted);
    pdf.text(`${String(hour).padStart(2, "0")}:00`, schedule.x + 10, y + 2);
    pdf.line(schedule.x + 42, y, schedule.x + schedule.w - 10, y);
  }
  const positionedEvents = calendarEvents.map((event, index) => {
    const time = plannerCalendarEventTime(event, spec.calendarSources);
    const parsedHour = time ? Number(time.slice(0, 2)) + Number(time.slice(3, 5)) / 60 : NaN;
    const preferredTop = Number.isFinite(parsedHour) && parsedHour >= 6 && parsedHour <= 22
      ? schedule.y + 30 + (parsedHour - 6) * ((schedule.h - 50) / 17)
      : schedule.y + 30 + index * 14;
    return { event, time, preferredTop, index };
  }).sort((a, b) => a.preferredTop - b.preferredTop || a.index - b.index);
  const rows = layoutPlannerCalendarRows(
    positionedEvents.map((item) => item.preferredTop),
    schedule.y + 30,
    schedule.y + schedule.h - 6,
  );
  positionedEvents.forEach(({ event, time }, index) => {
    const row = rows[index];
    if (!row) return;
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(schedule.x + 46, row.top, Math.max(40, schedule.w - 60), row.height, Math.min(4, style.radius), Math.min(4, style.radius), "F");
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(Math.max(5, 6 * style.bodyScale));
    const title = plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale);
    const [line] = pdf.splitTextToSize(`${time ? `${time} ` : ""}${title}`, schedule.w - 68);
    pdf.text(String(line ?? ""), schedule.x + 50, row.top + Math.min(8, row.height - 1));
  });
  for (let line = 0; line < 9; line += 1) {
    const y = tasks.y + 40 + line * Math.max(12, Math.min(19, (tasks.h - 44) / 9));
    if (y > tasks.y + tasks.h - 8) break;
    pdf.circle(tasks.x + 13, y - 3, 3);
    pdf.line(tasks.x + 24, y, tasks.x + tasks.w - 10, y);
  }
  if (spec.calendarLinks) {
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&dates=${page.date.replaceAll("-", "")}/${isoDate(addDays(utcDate(page.date), 1)).replaceAll("-", "")}`;
    const linkBox = { x: area.x + area.w - 145, y: area.y + 8, w: 145, h: 24 };
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(linkBox.x, linkBox.y, linkBox.w, linkBox.h, Math.min(8, style.radius), Math.min(8, style.radius), "F");
    setText(pdf, palette.accentInk);
    pdf.setFontSize(7.5);
    pdf.text(labels.addCalendar, linkBox.x + linkBox.w / 2, linkBox.y + 15, { align: "center" });
    if (linkAnnotations) pdf.link(linkBox.x, linkBox.y, linkBox.w, linkBox.h, { url });
  }
};

const drawModule = (pdf: Doc, page: PlannerPage, spec: PlannerSpec, style: PlannerResolvedStyle, labels: PlannerLabels, area: Box) => {
  const { palette } = style;
  const title = systemModuleTitle(page.module ?? spec.system, labels);
  const top = area.y + 74;
  const gap = 10 * style.spacingScale;
  const large = style.moduleLayout === "dashboard"
    ? { x: area.x, y: top, w: area.w * 0.6, h: area.h - 94 }
    : { x: area.x, y: top, w: area.w, h: (area.h - 94) * (style.moduleLayout === "grid" ? 0.28 : 0.38) };
  roundedBox(pdf, large, style);
  setText(pdf, palette.accentInk);
  setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(10 * style.bodyScale);
  pdf.text(title.toUpperCase(), large.x + 12, large.y + 22);
  setDraw(pdf, palette.functionalGrid);
  for (let row = 0; row < 4; row += 1) {
    const y = large.y + 48 + row * ((large.h - 60) / 4);
    pdf.circle(large.x + 17, y - 3, 4);
    pdf.line(large.x + 32, y, large.x + large.w - 14, y);
  }
  const labelsBySystem = {
    focus: [labels.priorities, labels.projects, labels.reflection],
    wellness: [labels.habits, labels.wellbeing, labels.reflection],
    academic: [labels.study, labels.projects, labels.reflection],
    creator: [labels.content, labels.ideas, labels.reflection],
    finance: [labels.goals, labels.finance, labels.reflection],
    meals: [labels.meals, labels.habits, labels.notes],
    mood: [labels.mood, labels.wellbeing, labels.reflection],
    goals: [labels.goals, labels.priorities, labels.reflection],
    reflection: [labels.reflection, labels.notes, labels.goals],
    routine: [labels.routine, labels.habits, labels.reflection],
  }[page.module ?? spec.system];
  const cardW = style.moduleLayout === "dashboard" ? area.w - large.w - gap : (area.w - gap * 2) / 3;
  const cardH = style.moduleLayout === "dashboard" ? (large.h - gap * 2) / 3 : area.h - large.h - 104;
  labelsBySystem.forEach((label, index) => {
    const box = style.moduleLayout === "dashboard"
      ? { x: area.x + large.w + gap, y: top + index * (cardH + gap), w: cardW, h: cardH }
      : { x: area.x + index * (cardW + gap), y: large.y + large.h + gap, w: cardW, h: cardH };
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(label.toUpperCase(), box.x + 10, box.y + 19);
    setDraw(pdf, palette.functionalGrid);
    const count = Math.max(2, Math.min(8, Math.floor((box.h - 42) / 20)));
    for (let line = 0; line < count; line += 1) pdf.line(box.x + 10, box.y + 42 + line * 20, box.x + box.w - 10, box.y + 42 + line * 20);
  });
};

const drawNotes = (pdf: Doc, style: PlannerResolvedStyle, area: Box) => {
  const { palette } = style;
  const top = area.y + 70;
  setDraw(pdf, palette.functionalGrid);
  pdf.setLineWidth(style.lineWidth);
  if (style.notesPattern === "blank") return;
  const step = 22 * style.spacingScale;
  if (style.notesPattern === "dots") {
    setFill(pdf, palette.functionalGrid);
    for (let x = area.x; x < area.x + area.w; x += step) for (let y = top; y < area.y + area.h; y += step) pdf.circle(x, y, 0.85, "F");
    return;
  }
  if (style.notesPattern === "grid") {
    for (let x = area.x; x < area.x + area.w; x += step) pdf.line(x, top, x, area.y + area.h);
  }
  if (style.notesPattern === "cornell") {
    pdf.setLineWidth(Math.max(1, style.lineWidth));
    pdf.line(area.x + area.w * 0.28, top, area.x + area.w * 0.28, area.y + area.h);
    pdf.line(area.x, top + 42, area.x + area.w, top + 42);
  }
  for (let y = top; y < area.y + area.h; y += step) pdf.line(area.x, y, area.x + area.w, y);
};

const createPlannerDocument = (spec: PlannerSpec, widthPt: number, heightPt: number) => {
  const pdf = new jsPDF({
    orientation: widthPt >= heightPt ? "landscape" : "portrait",
    unit: "pt",
    format: [widthPt, heightPt],
    compress: true,
    putOnlyUsedFonts: true,
    precision: 2,
  });
  pdf.setProperties({ title: spec.title, subject: "Interactive planner created with Immaginia", creator: "Immaginia" });
  pdf.viewerPreferences({ DisplayDocTitle: true });
  return pdf;
};

const plannerTextSamples = (spec: PlannerSpec, map: PlannerPageMap, labels: PlannerLabels) => [
  spec.title,
  ...Object.values(labels),
  ...map.pages.map((page) => page.title),
  ...(spec.holidays ?? []).flatMap((holiday) => [holiday.name, holiday.localName ?? ""]),
  ...(spec.customHolidays ?? []).map((holiday) => holiday.name),
  ...(spec.calendarSources ?? []).map((source) => source.name),
  ...(spec.calendarEvents ?? []).map((event) => plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale)),
];

const renderPlannerPage = ({
  pdf,
  page,
  pageNumber,
  spec,
  map,
  style,
  labels,
  widthPt,
  heightPt,
  linkAnnotations,
  renderPolicy,
}: {
  pdf: Doc;
  page: PlannerPage;
  pageNumber: number;
  spec: PlannerSpec;
  map: PlannerPageMap;
  style: PlannerResolvedStyle;
  labels: PlannerLabels;
  widthPt: number;
  heightPt: number;
  linkAnnotations: boolean;
  renderPolicy: PlannerRenderPolicy;
}) => {
  const { palette } = style;
  drawBackground(pdf, widthPt, heightPt, style, spec);
  if (page.kind !== "cover") drawStudioPageCapsules(pdf, widthPt, heightPt, style);
  const margins = pageMargins(spec, pageNumber, map.pages.length, widthPt, style);
  const tabRoom = page.kind === "cover" || (style.family === "legacy" && !spec.hyperlinks)
    ? 0
    : Math.min(style.tabs === "bubble" ? 44 : 38, widthPt * 0.07);
  const area = {
    x: margins.left,
    y: margins.top,
    w: widthPt - margins.left - margins.right - tabRoom,
    h: heightPt - margins.top - margins.bottom,
  };
  const attributionBand = renderPolicy.attribution === "made-with-immaginia"
    && (pageNumber === 1 || pageNumber === map.pages.length)
    ? 22
    : 0;
  const showLivePage = plannerLiveAppearsOnPage(spec.livePage, pageNumber, map.pages.length);
  const livePageBand = showLivePage ? PLANNER_LIVE_BAND_HEIGHT : 0;
  // La firma Gratis non deve coprire righe, tracker o decorazioni. Prima e
  // ultima pagina le riservano una fascia reale; il footer resta nel margine
  // esterno e la cornice dell'area sicura continua a descrivere il foglio.
  const contentArea = attributionBand > 0 || livePageBand > 0
    ? { ...area, h: Math.max(1, area.h - attributionBand - livePageBand) }
    : area;

  if (page.kind !== "cover") {
    const headerPage = { ...page, title: plannerPageHeaderTitle(page, labels) };
    const holiday = page.date ? holidayLabelForDate(spec, page.date) : "";
    const subtitle = page.kind === "week" && page.date
      ? `${labels.week} · ${new Intl.DateTimeFormat(spec.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utcDate(page.date))}${holiday ? ` · ${holiday}` : ""}`
      : page.kind === "day" && holiday ? holiday : undefined;
    drawHeader(pdf, headerPage, style, contentArea, subtitle);
    drawTabs(pdf, spec, map, page, style, widthPt, heightPt, linkAnnotations);
    drawFooter(pdf, page, pageNumber, map.pages.length, style, area);
  }

  // Every page starts from an explicit hairline. Individual accents may change
  // it temporarily, but no layout can inherit a stroke from the previous page.
  pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
  if (page.kind === "cover") drawCover(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "year") drawYear(pdf, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "month") drawMonth(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "week") drawWeek(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "day") drawDay(pdf, page, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "module") drawModule(pdf, page, spec, style, labels, contentArea);
  if (page.kind === "notes") drawNotes(pdf, style, contentArea);
  if (page.kind === "paper") drawNotes(pdf, { ...style, notesPattern: page.paper ?? "lines" }, contentArea);
  if (showLivePage && spec.livePage) {
    drawPlannerLivePage(
      pdf,
      spec.livePage,
      style,
      {
        x: area.x,
        y: contentArea.y + contentArea.h,
        w: area.w,
        h: livePageBand,
      },
      spec,
      linkAnnotations,
    );
  }

  if (style.showSafeArea && !linkAnnotations) {
    setDraw(pdf, palette.accentAlt);
    pdf.setLineWidth(0.75);
    pdf.setLineDashPattern([5, 4], 0);
    pdf.rect(area.x, area.y, area.w, area.h, "S");
    pdf.setLineDashPattern([], 0);
  }
  if (style.showBleedArea && !linkAnnotations && spec.profile === "kdp" && spec.bleed) {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(0.75);
    pdf.setLineDashPattern([2, 3], 0);
    pdf.rect(4.5, 9, widthPt - 9, heightPt - 18, "S");
    pdf.setLineDashPattern([], 0);
  }
  drawAttribution(pdf, pageNumber, map.pages.length, style, area, spec, renderPolicy);
};

export async function buildPlannerPdf(rawSpec: PlannerSpec, options: PlannerBuildOptions = {}): Promise<PlannerPdfResult> {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const style = resolvePlannerDocumentFonts(
    resolvePlannerStyle(spec),
    spec.locale,
    spec.countryCode,
    plannerTextSamples(spec, map, getPlannerLabels(spec.locale)),
    spec.profile === "kdp",
  );
  const labels = getPlannerLabels(spec.locale);
  options.onProgress?.({ completed: 0, total: map.pages.length, stage: "mapping" });

  const pdf = createPlannerDocument(spec, widthPt, heightPt);
  await registerPlannerDocumentFonts(pdf, style, options.fontLoader);

  const monthOutlines = new Map<string, ReturnType<typeof pdf.outline.add>>();
  for (let index = 0; index < map.pages.length; index += 1) {
    if (options.isCancelled?.()) throw new DOMException("Planner generation cancelled", "AbortError");
    if (index > 0) pdf.addPage([widthPt, heightPt], widthPt >= heightPt ? "landscape" : "portrait");
    const page = map.pages[index];
    const pageNumber = index + 1;
    renderPlannerPage({
      pdf,
      page,
      pageNumber,
      spec,
      map,
      style,
      labels,
      widthPt,
      heightPt,
      // L'anteprima e il PDF digitale possono avere link cliccabili. KDP no:
      // la pagina viva conserva il QR stampabile, ma non l'annotazione /Link.
      linkAnnotations: spec.profile !== "kdp" && spec.hyperlinks,
      renderPolicy: options.renderPolicy ?? PLANNER_FREE_POLICY,
    });

    if (spec.bookmarks) {
      if (page.kind === "year") pdf.outline.add(null, labels.year, { pageNumber });
      if (page.kind === "month" && page.month) {
        monthOutlines.set(page.month, pdf.outline.add(null, page.title, { pageNumber }));
      }
      if (page.kind === "module" && page.month) {
        pdf.outline.add(monthOutlines.get(page.month) ?? null, systemModuleTitle(page.module ?? spec.system, labels), { pageNumber });
      }
    }

    options.onProgress?.({ completed: pageNumber, total: map.pages.length, stage: "rendering" });
    if (pageNumber % (options.yieldEvery ?? 12) === 0) await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  options.onProgress?.({ completed: map.pages.length, total: map.pages.length, stage: "finalizing" });
  return { buffer: pdf.output("arraybuffer"), pageCount: map.pages.length, widthPt, heightPt };
}

export async function buildPlannerPreviewPdf(
  rawSpec: PlannerSpec,
  requestedPageId: string,
  renderPolicy: PlannerRenderPolicy = PLANNER_FREE_POLICY,
  fontLoader?: PlannerFontBinaryLoader,
): Promise<PlannerPreviewPdfResult> {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const labels = getPlannerLabels(spec.locale);
  const style = resolvePlannerDocumentFonts(
    resolvePlannerStyle(spec),
    spec.locale,
    spec.countryCode,
    plannerTextSamples(spec, map, labels),
    spec.profile === "kdp",
  );
  const pageNumber = map.pageNumberById.get(requestedPageId) ?? 1;
  const page = map.pages[pageNumber - 1] ?? map.pages[0];
  const pdf = createPlannerDocument(spec, widthPt, heightPt);
  await registerPlannerDocumentFonts(pdf, style, fontLoader);

  renderPlannerPage({
    pdf,
    page,
    pageNumber,
    spec,
    map,
    style,
    labels,
    widthPt,
    heightPt,
    linkAnnotations: false,
    renderPolicy,
  });

  return {
    buffer: pdf.output("arraybuffer"),
    pageCount: map.pages.length,
    pageId: page.id,
    pageNumber,
    widthPt,
    heightPt,
  };
}

export async function buildPlannerPreviewBatchPdf(
  rawSpec: PlannerSpec,
  requestedPageIds: string[],
  renderPolicy: PlannerRenderPolicy = PLANNER_FREE_POLICY,
  fontLoader?: PlannerFontBinaryLoader,
): Promise<PlannerPreviewBatchPdfResult> {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const labels = getPlannerLabels(spec.locale);
  const style = resolvePlannerDocumentFonts(
    resolvePlannerStyle(spec),
    spec.locale,
    spec.countryCode,
    plannerTextSamples(spec, map, labels),
    spec.profile === "kdp",
  );
  const unique = [...new Set(requestedPageIds)].slice(0, 24);
  const pages = (unique.length ? unique : ["cover"]).map((requestedId) => {
    const pageNumber = map.pageNumberById.get(requestedId) ?? 1;
    return { pageNumber, page: map.pages[pageNumber - 1] ?? map.pages[0] };
  });
  const pdf = createPlannerDocument(spec, widthPt, heightPt);
  await registerPlannerDocumentFonts(pdf, style, fontLoader);
  pages.forEach(({ page, pageNumber }, index) => {
    if (index > 0) pdf.addPage([widthPt, heightPt], widthPt >= heightPt ? "landscape" : "portrait");
    renderPlannerPage({
      pdf,
      page,
      pageNumber,
      spec,
      map,
      style,
      labels,
      widthPt,
      heightPt,
      linkAnnotations: false,
      renderPolicy,
    });
  });
  return {
    buffer: pdf.output("arraybuffer"),
    pageCount: map.pages.length,
    pageIds: pages.map(({ page }) => page.id),
    pageNumbers: pages.map(({ pageNumber }) => pageNumber),
    widthPt,
    heightPt,
  };
}
