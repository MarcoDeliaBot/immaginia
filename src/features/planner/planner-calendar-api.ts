import {
  plannerCalendarRange,
  type PlannerCountryOption,
  type PlannerSubdivisionOption,
} from "./planner-calendar";
import type { PlannerHolidayV1 } from "./planner-spec";

const json = async <T>(response: Response): Promise<T> => {
  const body = await response.json().catch(() => null) as { error?: string } | T | null;
  if (!response.ok) throw new Error(body && typeof body === "object" && "error" in body && body.error ? body.error : `calendar-${response.status}`);
  return body as T;
};

export async function fetchPlannerCountries(locale: string, signal?: AbortSignal) {
  const response = await fetch(`/api/planner-calendar/countries?locale=${encodeURIComponent(locale)}`, { signal });
  return json<{ data: PlannerCountryOption[]; source: string; license: string }>(response);
}

export async function fetchPlannerHolidays(input: {
  countryCode: string;
  subdivisionCode?: string;
  locale: string;
  startMonth: string;
  durationMonths: number;
  signal?: AbortSignal;
}) {
  const range = plannerCalendarRange(input.startMonth, input.durationMonths);
  const query = new URLSearchParams({
    country: input.countryCode,
    locale: input.locale,
    from: range.validFrom,
    to: range.validTo,
  });
  if (input.subdivisionCode) query.set("subdivision", input.subdivisionCode);
  const response = await fetch(`/api/planner-calendar/holidays?${query}`, { signal: input.signal });
  return json<{ data: PlannerHolidayV1[]; source: string; license: string }>(response);
}

export async function fetchPlannerSubdivisions(input: {
  countryCode: string;
  locale: string;
  signal?: AbortSignal;
}) {
  const query = new URLSearchParams({
    country: input.countryCode,
    locale: input.locale,
  });
  const response = await fetch(`/api/planner-calendar/subdivisions?${query}`, { signal: input.signal });
  return json<{ data: PlannerSubdivisionOption[]; source: string; license: string }>(response);
}
