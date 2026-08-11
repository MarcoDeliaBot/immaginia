import { jsPDF } from "jspdf";

import {
  buildPlannerPageMap,
  getPlannerFormat,
  normalizePlannerSpec,
  plannerDateHelpers,
  type PlannerPage,
  type PlannerPageMap,
  type PlannerSpec,
} from "./planner-spec";
import {
  getPlannerLabels,
  PLANNER_PALETTES,
  systemModuleTitle,
  type PlannerLabels,
  type PlannerPalette,
} from "./planner-theme";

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

export interface PlannerBuildOptions {
  onProgress?: (progress: PlannerBuildProgress) => void;
  isCancelled?: () => boolean;
  yieldEvery?: number;
}

type Doc = jsPDF;
type Box = { x: number; y: number; w: number; h: number };

const { utcDate, isoDate, monthKey, addDays, addMonths } = plannerDateHelpers;

const setFill = (pdf: Doc, color: string) => pdf.setFillColor(color);
const setDraw = (pdf: Doc, color: string) => pdf.setDrawColor(color);
const setText = (pdf: Doc, color: string) => pdf.setTextColor(color);

const roundedBox = (pdf: Doc, box: Box, palette: PlannerPalette, radius = 8) => {
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.line);
  pdf.setLineWidth(0.5);
  pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "FD");
};

const safeText = (pdf: Doc, text: string, x: number, y: number, maxWidth: number, options?: { align?: "left" | "center" | "right" }) => {
  const lines = pdf.splitTextToSize(text, maxWidth);
  pdf.text(lines.slice(0, 2), x, y, options);
};

const destinationForDate = (map: PlannerPageMap, date: string) =>
  map.dayPageByDate.get(date) ?? map.weekPageByDate.get(date) ?? map.monthPageByMonth.get(date.slice(0, 7));

const linkToPage = (pdf: Doc, enabled: boolean, pageNumber: number | undefined, box: Box) => {
  if (enabled && pageNumber) pdf.link(box.x, box.y, box.w, box.h, { pageNumber, top: 0 });
};

const pageMargins = (spec: PlannerSpec, pageNumber: number, pageCount: number, width: number) => {
  if (spec.profile !== "kdp") return { left: Math.max(28, width * 0.055), right: Math.max(28, width * 0.055), top: 34, bottom: 34 };
  const gutterIn = pageCount <= 150 ? 0.375 : pageCount <= 300 ? 0.5 : pageCount <= 500 ? 0.625 : 0.75;
  const outsideIn = spec.bleed ? 0.375 : 0.25;
  const inside = gutterIn * 72;
  const outside = outsideIn * 72;
  const recto = pageNumber % 2 === 1;
  return { left: recto ? inside : outside, right: recto ? outside : inside, top: outside, bottom: outside };
};

const drawBackground = (pdf: Doc, width: number, height: number, palette: PlannerPalette) => {
  setFill(pdf, palette.page);
  pdf.rect(0, 0, width, height, "F");
};

const drawTabs = (
  pdf: Doc,
  spec: PlannerSpec,
  map: PlannerPageMap,
  palette: PlannerPalette,
  width: number,
  height: number,
  linkAnnotations: boolean,
) => {
  if (!spec.hyperlinks) return;
  const months = [...map.monthPageByMonth.keys()];
  const tabHeight = Math.min(30, (height - 88) / (months.length + 1));
  const tabWidth = Math.min(34, width * 0.055);
  const x = width - tabWidth;
  const homeBox = { x, y: 24, w: tabWidth, h: tabHeight };
  setFill(pdf, palette.ink);
  pdf.roundedRect(x - 3, homeBox.y, tabWidth + 3, tabHeight - 2, 4, 4, "F");
  setText(pdf, palette.page);
  pdf.setFontSize(8);
  pdf.text("H", x + tabWidth / 2, homeBox.y + tabHeight / 2 + 2, { align: "center" });
  linkToPage(pdf, linkAnnotations, map.pageNumberById.get("year"), homeBox);
  months.forEach((month, index) => {
    const date = utcDate(`${month}-01`);
    const label = new Intl.DateTimeFormat(spec.locale, { month: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", "")
      .slice(0, 3)
      .toUpperCase();
    const box = { x, y: 24 + (index + 1) * tabHeight, w: tabWidth, h: tabHeight - 2 };
    setFill(pdf, index % 2 ? palette.accentSoft : palette.accent);
    pdf.roundedRect(x - 3, box.y, tabWidth + 3, box.h, 4, 4, "F");
    setText(pdf, index % 2 ? palette.accentInk : palette.page);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.5);
    pdf.text(label, x + tabWidth / 2, box.y + box.h / 2 + 2, { align: "center" });
    linkToPage(pdf, linkAnnotations, map.monthPageByMonth.get(month), box);
  });
};

const drawHeader = (
  pdf: Doc,
  page: PlannerPage,
  palette: PlannerPalette,
  box: Box,
  subtitle?: string,
) => {
  setText(pdf, palette.ink);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(Math.min(27, box.w / 17));
  safeText(pdf, page.title, box.x, box.y + 24, box.w, { align: "left" });
  if (subtitle) {
    setText(pdf, palette.muted);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(subtitle, box.x, box.y + 42);
  }
  setDraw(pdf, palette.accent);
  pdf.setLineWidth(2);
  pdf.line(box.x, box.y + 52, box.x + Math.min(72, box.w / 4), box.y + 52);
};

const drawCover = (pdf: Doc, page: PlannerPage, map: PlannerPageMap, spec: PlannerSpec, palette: PlannerPalette, area: Box, linkAnnotations: boolean) => {
  setFill(pdf, palette.accentSoft);
  pdf.circle(area.x + area.w * 0.78, area.y + area.h * 0.2, area.w * 0.27, "F");
  setFill(pdf, palette.accent);
  pdf.circle(area.x + area.w * 0.12, area.y + area.h * 0.78, area.w * 0.16, "F");
  setText(pdf, palette.ink);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(Math.min(44, area.w / 9));
  safeText(pdf, page.title, area.x + area.w / 2, area.y + area.h * 0.43, area.w * 0.76, { align: "center" });
  const startBox = { x: area.x + area.w * 0.29, y: area.y + area.h * 0.61, w: area.w * 0.42, h: 42 };
  setFill(pdf, palette.ink);
  pdf.roundedRect(startBox.x, startBox.y, startBox.w, startBox.h, 16, 16, "F");
  setText(pdf, palette.page);
  pdf.setFontSize(10);
  pdf.text("START  >", startBox.x + startBox.w / 2, startBox.y + 26, { align: "center" });
  linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), startBox);
};

const drawYear = (pdf: Doc, map: PlannerPageMap, spec: PlannerSpec, palette: PlannerPalette, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  const months = [...map.monthPageByMonth.keys()];
  const gap = 10;
  const top = area.y + 70;
  const cardW = (area.w - gap * 2) / 3;
  const cardH = (area.h - 85 - gap * 3) / 4;
  months.forEach((month, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const box = { x: area.x + col * (cardW + gap), y: top + row * (cardH + gap), w: cardW, h: cardH };
    roundedBox(pdf, box, palette, 10);
    const date = utcDate(`${month}-01`);
    setText(pdf, palette.accentInk);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    safeText(pdf, new Intl.DateTimeFormat(spec.locale, { month: "long", timeZone: "UTC" }).format(date), box.x + 10, box.y + 20, box.w - 20);
    setDraw(pdf, palette.line);
    pdf.setLineWidth(0.5);
    for (let line = 0; line < 3; line += 1) pdf.line(box.x + 10, box.y + 35 + line * 14, box.x + box.w - 10, box.y + 35 + line * 14);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.monthPageByMonth.get(month), box);
  });
  setText(pdf, palette.muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(labels.months, area.x + area.w, area.y + 22, { align: "right" });
};

const drawMonth = (pdf: Doc, page: PlannerPage, map: PlannerPageMap, spec: PlannerSpec, palette: PlannerPalette, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const first = utcDate(page.date);
  const gridStart = (() => {
    const offset = (first.getUTCDay() - spec.weekStartsOn + 7) % 7;
    return addDays(first, -offset);
  })();
  const gridY = area.y + 93;
  const sideW = Math.max(100, area.w * 0.22);
  const calendarW = area.w - sideW - 13;
  const cellW = calendarW / 7;
  const cellH = (area.h - 110) / 6;
  for (let day = 0; day < 7; day += 1) {
    const labelDate = addDays(gridStart, day);
    setText(pdf, palette.muted);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.text(new Intl.DateTimeFormat(spec.locale, { weekday: "short", timeZone: "UTC" }).format(labelDate).slice(0, 3).toUpperCase(), area.x + day * cellW + 5, gridY - 7);
  }
  for (let index = 0; index < 42; index += 1) {
    const date = addDays(gridStart, index);
    const row = Math.floor(index / 7);
    const col = index % 7;
    const box = { x: area.x + col * cellW, y: gridY + row * cellH, w: cellW, h: cellH };
    setFill(pdf, monthKey(date) === page.month ? palette.surface : palette.page);
    setDraw(pdf, palette.line);
    pdf.rect(box.x, box.y, box.w, box.h, "FD");
    setText(pdf, monthKey(date) === page.month ? palette.ink : palette.muted);
    pdf.setFont("helvetica", date.getUTCDate() === 1 ? "bold" : "normal");
    pdf.setFontSize(8);
    pdf.text(String(date.getUTCDate()), box.x + 5, box.y + 12);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, destinationForDate(map, isoDate(date)), box);
  }
  const sideX = area.x + calendarW + 13;
  const available = area.h - 73;
  const boxH = (available - 10) / 2;
  [labels.priorities, labels.notes].forEach((title, index) => {
    const box = { x: sideX, y: area.y + 73 + index * (boxH + 10), w: sideW, h: boxH };
    roundedBox(pdf, box, palette);
    setText(pdf, palette.accentInk);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(title.toUpperCase(), box.x + 10, box.y + 18);
    setDraw(pdf, palette.line);
    for (let line = 0; line < 6; line += 1) pdf.line(box.x + 10, box.y + 36 + line * 18, box.x + box.w - 10, box.y + 36 + line * 18);
  });
};

const drawWeek = (pdf: Doc, page: PlannerPage, map: PlannerPageMap, spec: PlannerSpec, palette: PlannerPalette, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const start = utcDate(page.date);
  const top = area.y + 72;
  const gap = 8;
  const cellW = (area.w - gap) / 2;
  const cellH = (area.h - 92 - gap * 3) / 4;
  for (let day = 0; day < 7; day += 1) {
    const date = addDays(start, day);
    const col = day % 2;
    const row = Math.floor(day / 2);
    const box = { x: area.x + col * (cellW + gap), y: top + row * (cellH + gap), w: cellW, h: cellH };
    roundedBox(pdf, box, palette);
    setText(pdf, palette.accentInk);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(new Intl.DateTimeFormat(spec.locale, { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).format(date), box.x + 10, box.y + 18);
    setDraw(pdf, palette.line);
    for (let line = 0; line < 3; line += 1) pdf.line(box.x + 10, box.y + 35 + line * 16, box.x + box.w - 10, box.y + 35 + line * 16);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.dayPageByDate.get(isoDate(date)), box);
  }
  const lastBox = { x: area.x + cellW + gap, y: top + 3 * (cellH + gap), w: cellW, h: cellH };
  roundedBox(pdf, lastBox, palette);
  setText(pdf, palette.muted);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.text(labels.notes.toUpperCase(), lastBox.x + 10, lastBox.y + 18);
  setDraw(pdf, palette.line);
  for (let line = 0; line < 3; line += 1) pdf.line(lastBox.x + 10, lastBox.y + 35 + line * 16, lastBox.x + lastBox.w - 10, lastBox.y + 35 + line * 16);
};

const drawDay = (pdf: Doc, page: PlannerPage, spec: PlannerSpec, palette: PlannerPalette, labels: PlannerLabels, area: Box, linkAnnotations: boolean) => {
  if (!page.date) return;
  const top = area.y + 74;
  const gap = 12;
  const leftW = area.w * 0.62;
  const rightW = area.w - leftW - gap;
  const schedule = { x: area.x, y: top, w: leftW, h: area.h - 92 };
  const tasks = { x: area.x + leftW + gap, y: top, w: rightW, h: (area.h - 104) * 0.6 };
  const notes = { x: tasks.x, y: tasks.y + tasks.h + gap, w: rightW, h: area.h - 104 - tasks.h };
  [schedule, tasks, notes].forEach((box) => roundedBox(pdf, box, palette));
  setText(pdf, palette.accentInk);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text(labels.schedule.toUpperCase(), schedule.x + 12, schedule.y + 20);
  pdf.text(labels.tasks.toUpperCase(), tasks.x + 12, tasks.y + 20);
  pdf.text(labels.notes.toUpperCase(), notes.x + 12, notes.y + 20);
  setDraw(pdf, palette.line);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  for (let hour = 6; hour <= 22; hour += 1) {
    const y = schedule.y + 38 + (hour - 6) * ((schedule.h - 50) / 17);
    setText(pdf, palette.muted);
    pdf.text(`${String(hour).padStart(2, "0")}:00`, schedule.x + 10, y + 2);
    pdf.line(schedule.x + 42, y, schedule.x + schedule.w - 10, y);
  }
  for (let line = 0; line < 9; line += 1) {
    const y = tasks.y + 40 + line * 19;
    pdf.circle(tasks.x + 13, y - 3, 3);
    pdf.line(tasks.x + 24, y, tasks.x + tasks.w - 10, y);
  }
  if (spec.calendarLinks) {
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&dates=${page.date.replaceAll("-", "")}/${isoDate(addDays(utcDate(page.date), 1)).replaceAll("-", "")}`;
    const linkBox = { x: area.x + area.w - 145, y: area.y + 8, w: 145, h: 24 };
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(linkBox.x, linkBox.y, linkBox.w, linkBox.h, 8, 8, "F");
    setText(pdf, palette.accentInk);
    pdf.setFontSize(7.5);
    pdf.text(labels.addCalendar, linkBox.x + linkBox.w / 2, linkBox.y + 15, { align: "center" });
    if (linkAnnotations) pdf.link(linkBox.x, linkBox.y, linkBox.w, linkBox.h, { url });
  }
};

const drawModule = (pdf: Doc, page: PlannerPage, spec: PlannerSpec, palette: PlannerPalette, labels: PlannerLabels, area: Box) => {
  const title = systemModuleTitle(page.module ?? spec.system, labels);
  const top = area.y + 74;
  const gap = 10;
  const large = { x: area.x, y: top, w: area.w, h: (area.h - 94) * 0.38 };
  roundedBox(pdf, large, palette);
  setText(pdf, palette.accentInk);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text(title.toUpperCase(), large.x + 12, large.y + 22);
  setDraw(pdf, palette.line);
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
  }[page.module ?? spec.system];
  const cardW = (area.w - gap * 2) / 3;
  labelsBySystem.forEach((label, index) => {
    const box = { x: area.x + index * (cardW + gap), y: large.y + large.h + gap, w: cardW, h: area.h - large.h - 104 };
    roundedBox(pdf, box, palette);
    setText(pdf, palette.accentInk);
    pdf.setFontSize(8);
    pdf.text(label.toUpperCase(), box.x + 10, box.y + 19);
    setDraw(pdf, palette.line);
    for (let line = 0; line < 8; line += 1) pdf.line(box.x + 10, box.y + 42 + line * 20, box.x + box.w - 10, box.y + 42 + line * 20);
  });
};

const drawNotes = (pdf: Doc, palette: PlannerPalette, area: Box) => {
  const top = area.y + 70;
  setDraw(pdf, palette.line);
  pdf.setLineWidth(0.5);
  for (let y = top; y < area.y + area.h; y += 22) pdf.line(area.x, y, area.x + area.w, y);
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

const renderPlannerPage = ({
  pdf,
  page,
  pageNumber,
  spec,
  map,
  palette,
  labels,
  widthPt,
  heightPt,
  linkAnnotations,
}: {
  pdf: Doc;
  page: PlannerPage;
  pageNumber: number;
  spec: PlannerSpec;
  map: PlannerPageMap;
  palette: PlannerPalette;
  labels: PlannerLabels;
  widthPt: number;
  heightPt: number;
  linkAnnotations: boolean;
}) => {
  drawBackground(pdf, widthPt, heightPt, palette);
  const margins = pageMargins(spec, pageNumber, map.pages.length, widthPt);
  const tabRoom = spec.hyperlinks ? Math.min(38, widthPt * 0.065) : 0;
  const area = {
    x: margins.left,
    y: margins.top,
    w: widthPt - margins.left - margins.right - tabRoom,
    h: heightPt - margins.top - margins.bottom,
  };

  if (page.kind !== "cover") {
    const headerPage = page.kind === "notes"
      ? { ...page, title: `${labels.notes} ${page.title}` }
      : page;
    const subtitle = page.kind === "week" && page.date
      ? `${labels.week} · ${new Intl.DateTimeFormat(spec.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utcDate(page.date))}`
      : undefined;
    drawHeader(pdf, headerPage, palette, area, subtitle);
    drawTabs(pdf, spec, map, palette, widthPt, heightPt, linkAnnotations);
  }

  // Every page starts from an explicit hairline. Individual accents may change
  // it temporarily, but no layout can inherit a stroke from the previous page.
  pdf.setLineWidth(0.5);
  if (page.kind === "cover") drawCover(pdf, page, map, spec, palette, area, linkAnnotations);
  if (page.kind === "year") drawYear(pdf, map, spec, palette, labels, area, linkAnnotations);
  if (page.kind === "month") drawMonth(pdf, page, map, spec, palette, labels, area, linkAnnotations);
  if (page.kind === "week") drawWeek(pdf, page, map, spec, palette, labels, area, linkAnnotations);
  if (page.kind === "day") drawDay(pdf, page, spec, palette, labels, area, linkAnnotations);
  if (page.kind === "module") drawModule(pdf, page, spec, palette, labels, area);
  if (page.kind === "notes") drawNotes(pdf, palette, area);
};

export async function buildPlannerPdf(rawSpec: PlannerSpec, options: PlannerBuildOptions = {}): Promise<PlannerPdfResult> {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const palette = PLANNER_PALETTES[spec.theme];
  const labels = getPlannerLabels(spec.locale);
  options.onProgress?.({ completed: 0, total: map.pages.length, stage: "mapping" });

  const pdf = createPlannerDocument(spec, widthPt, heightPt);

  const monthOutlines = new Map<string, ReturnType<typeof pdf.outline.add>>();
  for (let index = 0; index < map.pages.length; index += 1) {
    if (options.isCancelled?.()) throw new DOMException("Planner generation cancelled", "AbortError");
    if (index > 0) pdf.addPage([widthPt, heightPt], widthPt >= heightPt ? "landscape" : "portrait");
    const page = map.pages[index];
    const pageNumber = index + 1;
    renderPlannerPage({ pdf, page, pageNumber, spec, map, palette, labels, widthPt, heightPt, linkAnnotations: true });

    if (spec.bookmarks) {
      if (page.kind === "year") pdf.outline.add(null, labels.year, { pageNumber });
      if (page.kind === "month" && page.month) {
        monthOutlines.set(page.month, pdf.outline.add(null, page.title, { pageNumber }));
      }
      if (page.kind === "module" && page.month) {
        pdf.outline.add(monthOutlines.get(page.month) ?? null, systemModuleTitle(spec.system, labels), { pageNumber });
      }
    }

    options.onProgress?.({ completed: pageNumber, total: map.pages.length, stage: "rendering" });
    if (pageNumber % (options.yieldEvery ?? 12) === 0) await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  options.onProgress?.({ completed: map.pages.length, total: map.pages.length, stage: "finalizing" });
  return { buffer: pdf.output("arraybuffer"), pageCount: map.pages.length, widthPt, heightPt };
}

export async function buildPlannerPreviewPdf(rawSpec: PlannerSpec, requestedPageId: string): Promise<PlannerPreviewPdfResult> {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const palette = PLANNER_PALETTES[spec.theme];
  const labels = getPlannerLabels(spec.locale);
  const pageNumber = map.pageNumberById.get(requestedPageId) ?? 1;
  const page = map.pages[pageNumber - 1] ?? map.pages[0];
  const pdf = createPlannerDocument(spec, widthPt, heightPt);

  renderPlannerPage({
    pdf,
    page,
    pageNumber,
    spec,
    map,
    palette,
    labels,
    widthPt,
    heightPt,
    linkAnnotations: false,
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
