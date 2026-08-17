import type { PlannerCustomHolidayV1, PlannerHolidayV1 } from "./planner-spec";

export const OPEN_HOLIDAYS_SOURCE = "OpenHolidays API";
export const OPEN_HOLIDAYS_DATA_LICENSE = "ODbL-1.0";
export const OPEN_HOLIDAYS_SOURCE_VERSION = "api-v1";

export interface PlannerCountryOption {
  code: string;
  name: string;
}

export interface PlannerSubdivisionOption {
  code: string;
  name: string;
}

interface OpenSubdivisionRecord {
  code?: unknown;
  shortName?: unknown;
  name?: unknown;
}

/**
 * L'elenco delle suddivisioni di un paese, dall'endpoint Subdivisions del
 * provider. Il nome arriva nella lingua chiesta quando c'è, e altrimenti dal
 * nome corto del provider: un elenco senza nomi leggibili non è un elenco.
 * VOCE 123, 17/8: prima il selettore era spento con «non ancora disponibile».
 */
export function parseOpenHolidaysSubdivisions(
  value: unknown,
  locale: string,
): PlannerSubdivisionOption[] {
  if (!Array.isArray(value)) return [];
  const language = locale.toLowerCase().slice(0, 2);
  const result: PlannerSubdivisionOption[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, 200)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as OpenSubdivisionRecord;
    const code = typeof item.code === "string" ? item.code.toUpperCase() : "";
    if (!/^[A-Z]{2}-[A-Z0-9-]{1,20}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    const names = translations(item.name);
    const name =
      names.find((entry) => entry.language === language)?.text
      ?? names.find((entry) => entry.language === "en")?.text
      ?? (typeof item.shortName === "string" && item.shortName.trim() ? item.shortName.trim().slice(0, 120) : "");
    if (!name) continue;
    result.push({ code, name });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name, locale) || a.code.localeCompare(b.code));
}

interface OpenHolidayTranslation {
  language?: unknown;
  text?: unknown;
}

interface OpenHolidayRecord {
  id?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  type?: unknown;
  name?: unknown;
  nationwide?: unknown;
  regionalScope?: unknown;
  subdivisions?: unknown;
}

const subdivisionCodes = (value: unknown) => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry === "string") return [entry.toUpperCase()];
    if (!entry || typeof entry !== "object") return [];
    const code = (entry as { code?: unknown; shortName?: unknown }).code
      ?? (entry as { shortName?: unknown }).shortName;
    return typeof code === "string" ? [code.toUpperCase()] : [];
  }).filter((code) => /^[A-Z]{2}-[A-Z0-9-]{1,20}$/.test(code));
};

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function normalizePlannerDurationMonths(value: string | number, fallback = 12) {
  const parsed = typeof value === "number" ? value : Number(value);
  const fallbackValue = Number.isFinite(fallback) ? fallback : 12;
  const months = Number.isFinite(parsed) ? parsed : fallbackValue;
  return Math.max(1, Math.min(24, Math.round(months)));
}

export function plannerCalendarRange(startMonth: string, durationMonths: number) {
  const start = new Date(`${startMonth}-01T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) throw new Error("invalid-start-month");
  const months = normalizePlannerDurationMonths(durationMonths);
  const after = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
  const end = new Date(after.getTime() - 86_400_000);
  return { validFrom: start.toISOString().slice(0, 10), validTo: end.toISOString().slice(0, 10) };
}

export function suggestedPlannerWeekStart(countryCode?: string): 0 | 1 {
  // CLDR usa domenica soprattutto nelle Americhe e in una parte dell'Asia.
  // È soltanto un suggerimento iniziale: la UI deve sempre mostrare la scelta.
  const sunday = new Set(["AG", "AR", "AU", "BD", "BR", "BS", "BW", "BZ", "CA", "CN", "CO", "DM", "DO", "ET", "GT", "HK", "HN", "ID", "IL", "IN", "JM", "JP", "KE", "KH", "KR", "LA", "MH", "MM", "MO", "MT", "MX", "MZ", "NI", "NP", "PA", "PE", "PH", "PK", "PR", "PY", "SA", "SG", "SV", "TH", "TT", "TW", "UM", "US", "VE", "VI", "WS", "YE", "ZA", "ZW"]);
  return sunday.has(countryCode?.toUpperCase() ?? "") ? 0 : 1;
}

const translations = (value: unknown): Array<{ language: string; text: string }> => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as OpenHolidayTranslation;
    if (typeof item.text !== "string" || !item.text.trim()) return [];
    return [{
      language: typeof item.language === "string" ? item.language.toLowerCase() : "",
      text: item.text.trim().slice(0, 120),
    }];
  });
};

export function parseOpenHolidays(
  value: unknown,
  input: { countryCode: string; subdivisionCode?: string; locale: string },
): PlannerHolidayV1[] {
  if (!Array.isArray(value)) return [];
  const language = input.locale.toLowerCase().slice(0, 2);
  const result: PlannerHolidayV1[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, 2000)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as OpenHolidayRecord;
    if (typeof item.startDate !== "string" || !isoDate.test(item.startDate)) continue;
    const subdivisions = subdivisionCodes(item.subdivisions ?? item.regionalScope);
    const nationwide = item.nationwide === true;
    const requestedSubdivision = input.subdivisionCode?.toUpperCase();
    // Senza una regione scelta mostriamo soltanto ricorrenze esplicitamente
    // nazionali. Una festa comunale non deve diventare festa d'Italia solo
    // perché il fornitore l'ha restituita nello stesso elenco.
    if (!requestedSubdivision && !nationwide) continue;
    if (requestedSubdivision && !nationwide && !subdivisions.includes(requestedSubdivision)) continue;
    const names = translations(item.name);
    const localName = names.find((entry) => entry.language === language)?.text ?? names[0]?.text;
    if (!localName) continue;
    const id = typeof item.id === "string" && item.id.trim()
      ? item.id.trim().slice(0, 120)
      : `${input.countryCode}:${item.startDate}:${localName}`;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({
      id,
      date: item.startDate,
      name: names.find((entry) => entry.language === "en")?.text ?? localName,
      localName,
      type: "public",
      countryCode: input.countryCode.toUpperCase(),
      subdivisionCode: nationwide ? undefined : requestedSubdivision,
      source: OPEN_HOLIDAYS_SOURCE,
      sourceVersion: OPEN_HOLIDAYS_SOURCE_VERSION,
    });
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export function mergePlannerHolidays(
  official: readonly PlannerHolidayV1[],
  custom: readonly PlannerCustomHolidayV1[],
) {
  const result = new Map<string, PlannerHolidayV1>();
  for (const holiday of official) result.set(`${holiday.date}:${holiday.name.toLowerCase()}`, { ...holiday });
  for (const holiday of custom) {
    const normalized: PlannerHolidayV1 = {
      id: holiday.id,
      date: holiday.date,
      name: holiday.name,
      localName: holiday.name,
      type: "custom",
      countryCode: "ZZ",
      source: "user",
      sourceVersion: "1",
    };
    result.set(`${holiday.date}:${holiday.name.toLowerCase()}`, normalized);
  }
  return [...result.values()].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export function displayCountryName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}
