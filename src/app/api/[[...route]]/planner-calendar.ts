import { Hono, type Context } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  OPEN_HOLIDAYS_DATA_LICENSE,
  OPEN_HOLIDAYS_SOURCE,
  displayCountryName,
  parseOpenHolidays,
  parseOpenHolidaysSubdivisions,
} from "@/features/planner/planner-calendar";

const calendar = new Hono();
const API = "https://openholidaysapi.org";

const locale = z.string().trim().min(2).max(35).default("en");
const invalid = (result: { success: boolean }, c: Context) => result.success
  ? undefined
  : c.json({ error: "invalid-request" }, 400);

calendar.get(
  "/countries",
  zValidator("query", z.object({ locale }), invalid),
  async (c) => {
    const { locale: requestedLocale } = c.req.valid("query");
    const response = await fetch(`${API}/Countries`, {
      headers: { accept: "text/json" }, cache: "force-cache", signal: AbortSignal.timeout(8_000),
    }).catch(() => null);
    if (!response?.ok) return c.json({ error: "holiday-provider-unavailable" }, 503);
    const body = await response.json() as unknown;
    if (!Array.isArray(body)) return c.json({ error: "holiday-provider-invalid" }, 503);
    const data = body.flatMap((raw) => {
      if (!raw || typeof raw !== "object") return [];
      const code = (raw as { isoCode?: unknown }).isoCode;
      if (typeof code !== "string" || !/^[A-Za-z]{2}$/.test(code)) return [];
      return [{ code: code.toUpperCase(), name: displayCountryName(code, requestedLocale) }];
    }).sort((a, b) => a.name.localeCompare(b.name, requestedLocale));
    return c.json({ data, source: OPEN_HOLIDAYS_SOURCE, license: OPEN_HOLIDAYS_DATA_LICENSE });
  },
);

calendar.get(
  "/subdivisions",
  zValidator("query", z.object({
    country: z.string().regex(/^[A-Za-z]{2}$/),
    locale,
  }), invalid),
  async (c) => {
    const query = c.req.valid("query");
    const upstream = new URL(`${API}/Subdivisions`);
    upstream.searchParams.set("countryIsoCode", query.country.toUpperCase());
    const response = await fetch(upstream, {
      headers: { accept: "text/json" }, cache: "force-cache", signal: AbortSignal.timeout(8_000),
    }).catch(() => null);
    if (!response?.ok) return c.json({ error: response?.status === 400 ? "subdivisions-not-supported" : "holiday-provider-unavailable" }, response?.status === 400 ? 400 : 503);
    const body = await response.json() as unknown;
    const data = parseOpenHolidaysSubdivisions(body, query.locale);
    return c.json({ data, source: OPEN_HOLIDAYS_SOURCE, license: OPEN_HOLIDAYS_DATA_LICENSE });
  },
);

calendar.get(
  "/holidays",
  zValidator("query", z.object({
    country: z.string().regex(/^[A-Za-z]{2}$/),
    subdivision: z.string().regex(/^[A-Za-z]{2}-[A-Za-z0-9-]{1,12}$/).optional(),
    locale,
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }), invalid),
  async (c) => {
    const query = c.req.valid("query");
    const from = Date.parse(`${query.from}T00:00:00.000Z`);
    const to = Date.parse(`${query.to}T00:00:00.000Z`);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || to - from > 1_095 * 86_400_000) {
      return c.json({ error: "invalid-calendar-range" }, 400);
    }
    const upstream = new URL(`${API}/PublicHolidays`);
    upstream.searchParams.set("countryIsoCode", query.country.toUpperCase());
    upstream.searchParams.set("languageIsoCode", query.locale.slice(0, 2).toUpperCase());
    upstream.searchParams.set("validFrom", query.from);
    upstream.searchParams.set("validTo", query.to);
    if (query.subdivision) upstream.searchParams.set("subdivisionCode", query.subdivision.toUpperCase());
    const response = await fetch(upstream, {
      headers: { accept: "text/json" }, cache: "force-cache", signal: AbortSignal.timeout(8_000),
    }).catch(() => null);
    if (!response?.ok) return c.json({ error: response?.status === 400 ? "holidays-not-supported" : "holiday-provider-unavailable" }, response?.status === 400 ? 400 : 503);
    const body = await response.json() as unknown;
    const data = parseOpenHolidays(body, {
      countryCode: query.country,
      subdivisionCode: query.subdivision,
      locale: query.locale,
    });
    return c.json({ data, source: OPEN_HOLIDAYS_SOURCE, license: OPEN_HOLIDAYS_DATA_LICENSE });
  },
);

export default calendar;
