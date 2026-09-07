"use client";

import { CalendarDays, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { fetchPlannerCountries, fetchPlannerHolidays, fetchPlannerSubdivisions } from "./planner-calendar-api";
import { normalizePlannerDurationMonths, suggestedPlannerWeekStart, type PlannerCountryOption, type PlannerSubdivisionOption } from "./planner-calendar";
import { useI18n } from "@/lib/i18n";
// Le chiavi «planner.calendario» vivono nel pezzo en-editor del dizionario
// (scripts/check-quality-budgets lo esige scritto qui): senza questo import
// t() non trova la voce e a schermo resta la chiave grezza.
import "@/lib/i18n/en-editor";
import { PlannerCalendarSourcesPanel } from "./planner-calendar-sources-panel";
import type { PlannerEntitlements } from "./planner-entitlements";
import { buildPlannerPageMap, normalizePlannerSpec, type PlannerCustomHolidayV1, type PlannerSpec } from "./planner-spec";

interface PlannerCalendarSettingsProps {
  value: PlannerSpec;
  onChange: (next: PlannerSpec) => void;
  entitlements: PlannerEntitlements;
  onUpgrade: () => void;
}

const holidayQueryKey = (value: Pick<PlannerSpec, "countryCode" | "subdivisionCode" | "locale" | "startMonth" | "durationMonths">) => [
  value.countryCode ?? "",
  value.subdivisionCode ?? "",
  value.locale,
  value.startMonth,
  value.durationMonths ?? 12,
].join(":");

export function PlannerCalendarSettings({ value, onChange, entitlements, onUpgrade }: PlannerCalendarSettingsProps) {
  // VOCE 123: le etichette parlano il dizionario delle 36 lingue, non un
  // binomio it/en. `value.locale` resta un DATO (guida la ricerca festività).
  const { t } = useI18n();
  const [countries, setCountries] = useState<PlannerCountryOption[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  // VOCE 123: le suddivisioni del paese scelto, per le feste regionali
  const [subdivisions, setSubdivisions] = useState<PlannerSubdivisionOption[]>([]);
  const [loadingSubdivisions, setLoadingSubdivisions] = useState(false);
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDate, setCustomDate] = useState(`${value.startMonth}-01`);
  const durationMonths = value.durationMonths ?? 12;
  const countryCode = value.countryCode;
  const subdivisionCode = value.subdivisionCode;
  const plannerLocale = value.locale;
  const startMonth = value.startMonth;
  const currentHolidayQueryKey = holidayQueryKey(value);
  const [durationDraft, setDurationDraft] = useState(() => String(durationMonths));
  const pageCount = useMemo(() => buildPlannerPageMap(value).pages.length, [value]);
  const latestValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const officialSnapshotLoadedRef = useRef((value.holidays?.length ?? 0) > 0);
  const previousHolidayQueryRef = useRef(currentHolidayQueryKey);

  useEffect(() => {
    latestValueRef.current = value;
    onChangeRef.current = onChange;
    if ((value.holidays?.length ?? 0) > 0) officialSnapshotLoadedRef.current = true;
  }, [onChange, value]);

  useEffect(() => {
    setDurationDraft(String(durationMonths));
  }, [durationMonths]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingCountries(true);
    void fetchPlannerCountries(value.locale, controller.signal).then(
      (result) => setCountries(result.data),
      () => setCountries([]),
    ).finally(() => setLoadingCountries(false));
    return () => controller.abort();
  }, [value.locale]);

  useEffect(() => {
    const controller = new AbortController();
    if (!countryCode) {
      setSubdivisions([]);
      return () => controller.abort();
    }
    setLoadingSubdivisions(true);
    void fetchPlannerSubdivisions({ countryCode, locale: plannerLocale, signal: controller.signal }).then(
      (result) => setSubdivisions(result.data),
      () => setSubdivisions([]),
    ).finally(() => setLoadingSubdivisions(false));
    return () => controller.abort();
  }, [countryCode, plannerLocale]);

  useEffect(() => {
    const nextQueryKey = currentHolidayQueryKey;
    if (previousHolidayQueryRef.current === nextQueryKey) return;
    previousHolidayQueryRef.current = nextQueryKey;
    if (!officialSnapshotLoadedRef.current) return;

    const controller = new AbortController();
    const cleared = normalizePlannerSpec({ ...latestValueRef.current, holidays: [] });
    latestValueRef.current = cleared;
    onChangeRef.current(cleared);
    if (!countryCode) return () => controller.abort();

    setLoadingHolidays(true);
    void fetchPlannerHolidays({
      countryCode,
      subdivisionCode,
      locale: plannerLocale,
      startMonth,
      durationMonths,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted) return;
      const latest = latestValueRef.current;
      if (holidayQueryKey(latest) !== nextQueryKey) return;
      const refreshed = normalizePlannerSpec({ ...latest, holidays: result.data });
      latestValueRef.current = refreshed;
      onChangeRef.current(refreshed);
    }).catch(() => {
      // Lo snapshot vecchio resta invalidato: non reintroduciamo festivita
      // appartenenti a un intervallo diverso quando il provider non risponde.
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingHolidays(false);
    });
    return () => controller.abort();
  }, [countryCode, currentHolidayQueryKey, durationMonths, plannerLocale, startMonth, subdivisionCode]);

  const update = <K extends keyof PlannerSpec>(key: K, next: PlannerSpec[K]) => onChange(normalizePlannerSpec({ ...value, [key]: next }));

  const commitDuration = () => {
    const next = normalizePlannerDurationMonths(durationDraft, durationMonths);
    setDurationDraft(String(next));
    if (next !== durationMonths) update("durationMonths", next);
  };

  const chooseCountry = (countryCode: string) => {
    onChange(normalizePlannerSpec({
      ...value,
      countryCode: countryCode || undefined,
      subdivisionCode: undefined,
      holidays: [],
      weekStartsOn: countryCode ? suggestedPlannerWeekStart(countryCode) : value.weekStartsOn,
    }));
  };

  const loadHolidays = async () => {
    if (!value.countryCode || loadingHolidays) return;
    setLoadingHolidays(true);
    try {
      const result = await fetchPlannerHolidays({
        countryCode: value.countryCode,
        subdivisionCode: value.subdivisionCode,
        locale: value.locale,
        startMonth: value.startMonth,
        durationMonths: value.durationMonths ?? 12,
      });
      officialSnapshotLoadedRef.current = true;
      update("holidays", result.data);
      toast.success(t("planner.calendario.festivitaAggiunte", { n: result.data.length }));
    } catch {
      toast.error(t("planner.calendario.festivitaNonDisponibili"));
    } finally {
      setLoadingHolidays(false);
    }
  };

  const addCustom = () => {
    const name = customName.trim();
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(customDate)) return;
    const holiday: PlannerCustomHolidayV1 = { id: `custom-${crypto.randomUUID()}`, date: customDate, name: name.slice(0, 120) };
    update("customHolidays", [...(value.customHolidays ?? []), holiday]);
    setCustomName("");
  };

  return (
    <section data-testid="planner-calendar-settings" className="space-y-4 rounded-[24px] border bg-muted/20 p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-marchio-testo"><CalendarDays className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-black">{t("planner.calendario.titolo")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("planner.calendario.desc")}</p>
        </div>
        <span className="rounded-full bg-background px-2.5 py-1 text-xs font-black text-marchio-testo shadow-sm">{pageCount}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="planner-country">{t("planner.calendario.paese")}</Label>
          <select id="planner-country" data-testid="planner-country" value={value.countryCode ?? ""} onChange={(event) => chooseCountry(event.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 text-sm">
            <option value="">{loadingCountries ? t("planner.calendario.caricamento") : t("planner.calendario.nessunPaese")}</option>
            {countries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="planner-duration">{t("planner.calendario.durata")}</Label>
          <div className="relative">
            <Input
              id="planner-duration"
              data-testid="planner-duration"
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              step={1}
              value={durationDraft}
              aria-describedby="planner-duration-help"
              onChange={(event) => setDurationDraft(event.target.value)}
              onBlur={commitDuration}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitDuration();
                  event.currentTarget.blur();
                }
              }}
              className="h-11 rounded-xl pr-16"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-9 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
              {t("planner.calendario.mesi")}
            </span>
          </div>
          <p id="planner-duration-help" className="text-xs leading-relaxed text-muted-foreground">
            {t("planner.calendario.durataHint")}
          </p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="planner-subdivision">{t("planner.calendario.regione")}</Label>
          <select
            id="planner-subdivision"
            data-testid="planner-subdivision"
            value={value.subdivisionCode ?? ""}
            disabled={!countryCode || loadingSubdivisions || subdivisions.length === 0}
            aria-describedby="planner-subdivision-help"
            onChange={(event) => update("subdivisionCode", event.target.value || undefined)}
            className="h-11 w-full rounded-xl border bg-background px-3 text-sm disabled:text-muted-foreground"
          >
            <option value="">
              {!countryCode
                ? t("planner.calendario.primoScegliPaese")
                : loadingSubdivisions
                  ? t("planner.calendario.caricamento")
                  : subdivisions.length === 0
                    ? t("planner.calendario.nessunaSuddivisione")
                    : t("planner.calendario.tuttoIlPaese")}
            </option>
            {subdivisions.map((subdivision) => (
              <option key={subdivision.code} value={subdivision.code}>{subdivision.name}</option>
            ))}
          </select>
          <p id="planner-subdivision-help" className="text-xs leading-relaxed text-muted-foreground">
            {t("planner.calendario.aiutoRegione")}
          </p>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("planner.calendario.primoGiorno")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([1, 0] as const).map((day) => <button key={day} type="button" aria-pressed={value.weekStartsOn === day} onClick={() => update("weekStartsOn", day)} className={`min-h-11 rounded-xl border px-3 text-sm font-bold ${value.weekStartsOn === day ? "border-primary bg-primary/10 text-marchio-testo" : "bg-background"}`}>{day === 1 ? t("planner.calendario.lunedi") : t("planner.calendario.domenica")}</button>)}
          </div>
        </fieldset>
        <div className="flex items-end">
          <Button type="button" variant="outline" disabled={!value.countryCode || loadingHolidays} className="min-h-11 w-full rounded-xl" onClick={() => void loadHolidays()}>
            {loadingHolidays ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RefreshCw className="mr-2 size-4" />}
            {t("planner.calendario.caricaFestivita")}
          </Button>
        </div>
      </div>

      {(value.holidays?.length ?? 0) > 0 && <div className="rounded-xl border bg-background p-3 text-xs leading-relaxed text-muted-foreground"><strong className="text-foreground">{value.holidays?.length}</strong> {t("planner.calendario.festivitaIncluse")} · OpenHolidays API · ODbL-1.0</div>}

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("planner.calendario.aggiungiData")}</p>
        <div className="grid gap-2 sm:grid-cols-[150px_1fr_auto]">
          <div>
            <Label className="sr-only" htmlFor="planner-custom-holiday-date">{t("planner.calendario.dataPersonale")}</Label>
            <Input id="planner-custom-holiday-date" type="date" value={customDate} onChange={(event) => setCustomDate(event.target.value)} className="h-11 rounded-xl" />
          </div>
          <div>
            <Label className="sr-only" htmlFor="planner-custom-holiday-name">{t("planner.calendario.nomeRicorrenza")}</Label>
            <Input id="planner-custom-holiday-name" value={customName} onChange={(event) => setCustomName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom(); } }} placeholder={t("planner.calendario.segnapostoRicorrenza")} className="h-11 rounded-xl" />
          </div>
          <Button type="button" variant="outline" className="min-h-11 rounded-xl" onClick={addCustom}><Plus className="mr-2 size-4" /> {t("planner.calendario.aggiungi")}</Button>
        </div>
      </div>
      {(value.customHolidays?.length ?? 0) > 0 && <ul className="grid gap-2 sm:grid-cols-2">{value.customHolidays?.map((holiday) => <li key={holiday.id} className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm"><span className="font-bold">{holiday.date}</span><span className="min-w-0 flex-1 truncate">{holiday.name}</span><button type="button" aria-label={t("planner.calendario.eliminaData")} onClick={() => update("customHolidays", value.customHolidays?.filter((item) => item.id !== holiday.id) ?? [])} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><Trash2 className="size-4" /></button></li>)}</ul>}

      <div className="rounded-xl border border-dashed bg-background p-3 text-xs leading-relaxed text-muted-foreground">
        <strong className="text-foreground">{t("planner.calendario.linkEvento")}</strong>{" "}
        {t("planner.calendario.linkEventoDesc")}
      </div>

      <PlannerCalendarSourcesPanel
        value={value}
        entitlements={entitlements}
        onChange={onChange}
        onUpgrade={onUpgrade}
      />
    </section>
  );
}
