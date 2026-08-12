import { plannerTextNeedsEmbeddedFont } from "./planner-font-loader";
import { buildPlannerPageMap, getPlannerFormat, normalizePlannerSpec, type PlannerSpec } from "./planner-spec";
import { resolvePlannerStyle } from "./planner-style";
import { getPlannerLabels } from "./planner-theme";
import {
  plannerCalendarEventDate,
  plannerCalendarEventDisplayTitle,
} from "./planner-calendar-sources";

export type PlannerPreflightLevel = "info" | "warning" | "error";

export interface PlannerPreflightIssue {
  code: string;
  level: PlannerPreflightLevel;
  message: string;
  pageId?: string;
}

export interface PlannerPreflightReport {
  ready: boolean;
  pageCount: number;
  widthPt: number;
  heightPt: number;
  issues: PlannerPreflightIssue[];
  needsEmbeddedFont: boolean;
}

export interface PlannerPdfBinaryPreflightReport {
  ready: boolean;
  detectedPages: number;
  hasEmbeddedTrueType: boolean;
  issues: PlannerPreflightIssue[];
}

const issue = (code: string, level: PlannerPreflightLevel, message: string, pageId?: string): PlannerPreflightIssue => ({ code, level, message, pageId });

export function preflightPlanner(raw: PlannerSpec): PlannerPreflightReport {
  const requestedKdpLinks = raw.profile === "kdp" && raw.hyperlinks;
  const spec = normalizePlannerSpec(raw);
  const map = buildPlannerPageMap(spec);
  const format = getPlannerFormat(spec);
  const style = resolvePlannerStyle(spec);
  const labels = getPlannerLabels(spec.locale);
  const samples = [
    spec.title,
    ...Object.values(labels),
    ...map.pages.map((page) => page.title),
    ...(spec.holidays ?? []).flatMap((holiday) => [holiday.name, holiday.localName ?? ""]),
    ...(spec.customHolidays ?? []).map((holiday) => holiday.name),
    ...(spec.calendarSources ?? []).map((source) => source.name),
    ...(spec.calendarEvents ?? []).map((event) => plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale)),
  ];
  // KDP richiede che i font siano incorporati anche quando il testo contiene
  // soltanto caratteri ASCII. I PDF digitali continuano a caricare Noto solo
  // quando serve, mentre la stampa KDP usa sempre un font verificabile.
  const needsEmbeddedFont = spec.profile === "kdp" || plannerTextNeedsEmbeddedFont(samples);
  const issues: PlannerPreflightIssue[] = [];

  if (map.pages.length > 500) issues.push(issue("too-many-pages", "error", "Il Planner supera il limite tecnico di 500 pagine."));
  if (map.pages.length > 350) issues.push(issue("large-planner", "info", "Il PDF e molto grande: la generazione puo richiedere piu tempo."));
  if (requestedKdpLinks) issues.push(issue("kdp-links", "error", "KDP non deve contenere collegamenti interattivi."));
  if (spec.profile === "kdp" && spec.orientation === "landscape") issues.push(issue("kdp-landscape", "warning", "Verifica che il formato orizzontale sia ammesso dal prodotto KDP scelto."));
  if (spec.profile === "kdp" && style.lineWidth < 0.75) issues.push(issue("kdp-line-width", "error", "Le linee di stampa devono essere almeno 0,75 pt."));
  if (needsEmbeddedFont) issues.push(issue(
    "embedded-font-required",
    "info",
    spec.profile === "kdp"
      ? "Il PDF KDP incorporera i font usati per una stampa affidabile."
      : "Il PDF incorporera un font Unicode per conservare tutti i caratteri.",
  ));

  const start = `${spec.startMonth}-01`;
  const startTime = Date.parse(`${start}T00:00:00.000Z`);
  const end = new Date(Date.UTC(new Date(startTime).getUTCFullYear(), new Date(startTime).getUTCMonth() + (spec.durationMonths ?? 12), 1));
  for (const holiday of [...(spec.holidays ?? []), ...(spec.customHolidays ?? [])]) {
    const time = Date.parse(`${holiday.date}T00:00:00.000Z`);
    if (time < startTime || time >= end.getTime()) issues.push(issue("holiday-outside-range", "warning", `La festivita ${holiday.name} e fuori dalla durata scelta.`));
  }
  for (const event of spec.calendarEvents ?? []) {
    const date = plannerCalendarEventDate(event, spec.calendarSources);
    const time = Date.parse(`${date}T00:00:00.000Z`);
    if (time < startTime || time >= end.getTime()) {
      const title = plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale);
      issues.push(issue("calendar-event-outside-range", "warning", `L'evento ${title} e fuori dalla durata scelta.`));
    }
  }

  if (spec.profile === "kdp") {
    const base = spec.format === "kdp-6x9" ? { width: 432, height: 648 } : { width: 612, height: 792 };
    const expected = spec.bleed ? { width: base.width + 9, height: base.height + 18 } : base;
    const portraitWidth = spec.orientation === "portrait" ? format.widthPt : format.heightPt;
    const portraitHeight = spec.orientation === "portrait" ? format.heightPt : format.widthPt;
    if (Math.abs(portraitWidth - expected.width) > 0.01 || Math.abs(portraitHeight - expected.height) > 0.01) {
      issues.push(issue("kdp-page-box", "error", "Le dimensioni PDF non coincidono con taglio e abbondanza KDP."));
    }
  }

  return {
    ready: !issues.some((item) => item.level === "error"),
    pageCount: map.pages.length,
    widthPt: format.widthPt,
    heightPt: format.heightPt,
    issues,
    needsEmbeddedFont,
  };
}

/** Controlla il file prodotto, non soltanto le impostazioni che lo generano. */
export function inspectPlannerPdfBinary(buffer: ArrayBuffer, rawSpec: PlannerSpec): PlannerPdfBinaryPreflightReport {
  const spec = normalizePlannerSpec(rawSpec);
  const expected = buildPlannerPageMap(spec).pages.length;
  const source = new TextDecoder("latin1").decode(buffer);
  const detectedPages = source.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
  const hasEmbeddedTrueType = /\/FontFile2\b/.test(source);
  const issues: PlannerPreflightIssue[] = [];
  if (!source.startsWith("%PDF-")) issues.push(issue("invalid-pdf-header", "error", "Il file non ha un'intestazione PDF valida."));
  if (!/%%EOF\s*$/.test(source)) issues.push(issue("invalid-pdf-eof", "error", "Il PDF non termina correttamente."));
  if (detectedPages !== expected) issues.push(issue("pdf-page-count", "error", `Il PDF contiene ${detectedPages} pagine invece di ${expected}.`));
  if (spec.profile === "kdp" && /\/Subtype\s*\/Link\b/.test(source)) {
    issues.push(issue("kdp-link-annotation", "error", "Il PDF KDP contiene ancora annotazioni di collegamento."));
  }
  const staticReport = preflightPlanner(spec);
  if (staticReport.needsEmbeddedFont && !hasEmbeddedTrueType) {
    issues.push(issue(
      spec.profile === "kdp" ? "kdp-font-not-embedded" : "unicode-font-not-embedded",
      "error",
      spec.profile === "kdp"
        ? "Il PDF KDP non contiene un font TrueType incorporato."
        : "Il font Unicode richiesto non risulta incorporato nel PDF.",
    ));
  }
  return {
    ready: !issues.some((item) => item.level === "error"),
    detectedPages,
    hasEmbeddedTrueType,
    issues,
  };
}
