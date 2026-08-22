"use client";

import {
  CalendarClock,
  ChevronDown,
  ExternalLink,
  FileUp,
  Link2,
  Loader2,
  LockKeyhole,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { plannerCalendarRange } from "./planner-calendar";
import {
  PlannerCalendarSourcesApiError,
  plannerCalendarSourcesApi,
  type PlannerCalendarSourcesStatus,
  type PlannerGoogleCalendarPublic,
} from "./planner-calendar-sources-api";
import {
  fitPlannerCalendarSnapshot,
  type PlannerCalendarPrivacy,
} from "./planner-calendar-sources";
import type { PlannerEntitlements } from "./planner-entitlements";
import { normalizePlannerSpec, type PlannerSpec } from "./planner-spec";

interface PlannerCalendarSourcesPanelProps {
  value: PlannerSpec;
  entitlements: PlannerEntitlements;
  onChange: (next: PlannerSpec) => void;
  onUpgrade: () => void;
}

const EMPTY_STATUS: PlannerCalendarSourcesStatus = {
  capability: {
    allowed: false,
    currentPlan: "gratis",
    requiredPlan: "pro",
    sourceLimit: 0,
    googleConfigured: false,
    icsUpload: true,
    icsFeed: true,
  },
  connections: [],
  sources: [],
};

const errorMessage = (error: unknown, it: boolean) => {
  const code = error instanceof PlannerCalendarSourcesApiError ? error.code : "unknown";
  if (code === "planner-plan-required") return it ? "Le fonti calendario richiedono Pro." : "Calendar sources require Pro.";
  if (code === "source-limit" || code === "calendar-source-limit") return it ? "Hai raggiunto il limite di fonti del tuo piano." : "You reached your plan source limit.";
  if (code.includes("not-configured") || code.includes("unavailable")) return it ? "Questa fonte non e disponibile in questo momento." : "This source is unavailable right now.";
  if (code.includes("invalid-ics")) return it ? "Il file non contiene un calendario ICS valido." : "The file is not a valid ICS calendar.";
  if (code === "calendar-too-large") return it ? "Il calendario contiene troppi dati per essere importato." : "The calendar contains too much data to import.";
  if (code === "calendar-upload-range-mismatch") return it ? "Questo file era stato preparato per un altro intervallo: caricalo di nuovo." : "This file was prepared for a different date range: upload it again.";
  if (code.includes("feed-blocked")) return it ? "Questo indirizzo non puo essere letto in sicurezza." : "This address cannot be fetched safely.";
  if (code.includes("rate-limit")) return it ? "Troppe richieste: attendi un momento e riprova." : "Too many requests: wait a moment and retry.";
  if (code === "unauthorized" || code === "http-401") return it ? "Accedi di nuovo per collegare il calendario." : "Sign in again to connect the calendar.";
  return it ? "Non sono riuscito a completare l'operazione." : "The operation could not be completed.";
};

const PrivacyChoice = ({ value, onChange, it, id }: {
  value: PlannerCalendarPrivacy;
  onChange: (value: PlannerCalendarPrivacy) => void;
  it: boolean;
  id: string;
}) => (
  <fieldset className="space-y-2">
    <legend className="text-sm font-bold">{it ? "Privacy nel PDF" : "Privacy in the PDF"}</legend>
    <div id={id} className="grid grid-cols-2 gap-2">
      {(["details", "busy"] as const).map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={value === choice}
          onClick={() => onChange(choice)}
          className={`min-h-11 rounded-xl border px-3 text-sm font-bold ${value === choice ? "border-primary bg-primary/10 text-marchio-testo" : "bg-background"}`}
        >
          {choice === "details" ? (it ? "Titoli" : "Titles") : (it ? "Solo occupato" : "Busy only")}
        </button>
      ))}
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">
      {it ? "Con Solo occupato, i titoli vengono nascosti dal server prima di entrare nel Planner." : "With Busy only, titles are hidden by the server before entering the planner."}
    </p>
  </fieldset>
);

const pause = (milliseconds: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = window.setTimeout(resolve, milliseconds);
  signal?.addEventListener("abort", () => {
    window.clearTimeout(timer);
    reject(new DOMException("Aborted", "AbortError"));
  }, { once: true });
});

const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export function PlannerCalendarSourcesPanel({ value, entitlements, onChange, onUpgrade }: PlannerCalendarSourcesPanelProps) {
  const it = value.locale.toLowerCase().startsWith("it");
  const paid = entitlements.paidPlan === "pro" || entitlements.paidPlan === "ultra";
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<PlannerCalendarSourcesStatus>(EMPTY_STATUS);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [googleCalendars, setGoogleCalendars] = useState<PlannerGoogleCalendarPublic[]>([]);
  const [googleConnectionId, setGoogleConnectionId] = useState("");
  const [googleCalendarRef, setGoogleCalendarRef] = useState("");
  const [privacy, setPrivacy] = useState<PlannerCalendarPrivacy>("details");
  const [icsMode, setIcsMode] = useState<"upload" | "feed">("upload");
  const [icsName, setIcsName] = useState("");
  const [icsContent, setIcsContent] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [syncNotice, setSyncNotice] = useState("");
  const popupRef = useRef<Window | null>(null);
  const popupPollingRef = useRef<AbortController | null>(null);
  const currentSources = value.calendarSources?.length ?? 0;
  const currentEvents = value.calendarEvents?.length ?? 0;
  const range = useMemo(() => plannerCalendarRange(value.startMonth, value.durationMonths ?? 12), [value.durationMonths, value.startMonth]);

  const refreshStatus = useCallback(async (signal?: AbortSignal) => {
    const next = await plannerCalendarSourcesApi.status(signal);
    setStatus(next);
    return next;
  }, []);

  useEffect(() => {
    if (!open || !paid) return;
    const controller = new AbortController();
    setLoading(true);
    void refreshStatus(controller.signal)
      .catch((error) => toast.error(errorMessage(error, it)))
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [it, open, paid, refreshStatus]);

  useEffect(() => () => {
    popupPollingRef.current?.abort();
    popupPollingRef.current = null;
    try { popupRef.current?.close(); } catch { /* closing a cross-origin popup is best effort */ }
    popupRef.current = null;
  }, []);

  useEffect(() => {
    if (!open || !paid || status.connections.length === 0) return;
    const matched = status.connections.some((connection) => connection.id === googleConnectionId)
      ? googleConnectionId
      : status.connections[0].id;
    setGoogleConnectionId(matched);
  }, [googleConnectionId, open, paid, status.connections]);

  useEffect(() => {
    if (!googleConnectionId || !open || !paid) {
      setGoogleCalendars([]);
      return;
    }
    const controller = new AbortController();
    void plannerCalendarSourcesApi.googleCalendars(googleConnectionId, controller.signal)
      .then((calendars) => {
        setGoogleCalendars(calendars);
        setGoogleCalendarRef((current) => calendars.some((calendar) => calendar.calendarRef === current)
          ? current
          : calendars[0]?.calendarRef ?? "");
      })
      .catch(() => setGoogleCalendars([]));
    return () => controller.abort();
  }, [googleConnectionId, open, paid]);

  const connectGoogle = async () => {
    setLoading(true);
    try {
      const before = new Set(status.connections.map((connection) => connection.id));
      const started = await plannerCalendarSourcesApi.beginGoogleConnection(window.location.href);
      const popup = window.open(started.authorizationUrl, "immaginia-google-calendar", "popup,width=620,height=760");
      popupRef.current = popup;
      if (!popup) {
        toast.info(it ? "Il browser ha bloccato la finestra. Apri l'autorizzazione nella nuova scheda." : "The browser blocked the popup. Open authorization in a new tab.", {
          action: { label: it ? "Apri" : "Open", onClick: () => window.open(started.authorizationUrl, "_blank", "noopener,noreferrer") },
        });
        return;
      }
      popupPollingRef.current?.abort();
      const controller = new AbortController();
      popupPollingRef.current = controller;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        await pause(1_500, controller.signal);
        const next = await refreshStatus(controller.signal);
        const connection = next.connections.find((item) => !before.has(item.id));
        if (connection) {
          setGoogleConnectionId(connection.id);
          try { popup.close(); } catch { /* cross-origin popup: closing is best effort */ }
          popupRef.current = null;
          popupPollingRef.current = null;
          toast.success(it ? "Google Calendar collegato" : "Google Calendar connected");
          return;
        }
        if (popup.closed) break;
      }
      toast.info(it ? "Autorizzazione non ancora completata. Puoi riprovare senza perdere il Planner." : "Authorization is not complete yet. You can retry without losing the planner.");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error(errorMessage(error, it));
    } finally {
      popupPollingRef.current = null;
      setLoading(false);
    }
  };

  const addGoogle = async () => {
    const calendar = googleCalendars.find((item) => item.calendarRef === googleCalendarRef);
    if (!googleConnectionId || !calendar) return;
    setLoading(true);
    try {
      await plannerCalendarSourcesApi.createGoogleSource({
        connectionId: googleConnectionId,
        calendarRef: calendar.calendarRef,
        name: calendar.name,
        privacy,
      });
      await refreshStatus();
      toast.success(it ? "Calendario aggiunto. Ora sincronizzalo nel Planner." : "Calendar added. Now sync it into the planner.");
    } catch (error) {
      toast.error(errorMessage(error, it));
    } finally {
      setLoading(false);
    }
  };

  const readIcs = async (file?: File) => {
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast.error(it ? "Il file supera 1,5 MB." : "The file is larger than 1.5 MB.");
      return;
    }
    setIcsName((current) => current || file.name.replace(/\.ics$/i, ""));
    setIcsContent(await file.text());
  };

  const addIcs = async () => {
    const name = icsName.trim();
    if (!name || (icsMode === "upload" ? !icsContent : !/^https:\/\//i.test(feedUrl.trim()))) return;
    setLoading(true);
    try {
      if (icsMode === "upload") {
        await plannerCalendarSourcesApi.createIcsUploadSource({
          name,
          ics: icsContent,
          range: { from: range.validFrom, to: range.validTo },
          privacy,
          timeZone: browserTimeZone(),
        });
      } else {
        await plannerCalendarSourcesApi.createIcsFeedSource({
          name,
          url: feedUrl.trim(),
          range: { from: range.validFrom, to: range.validTo },
          privacy,
          timeZone: browserTimeZone(),
        });
      }
      setIcsName("");
      setIcsContent("");
      setFeedUrl("");
      await refreshStatus();
      toast.success(it ? "Fonte ICS aggiunta" : "ICS source added");
    } catch (error) {
      toast.error(errorMessage(error, it));
    } finally {
      setLoading(false);
    }
  };

  const syncSources = async () => {
    const sourceIds = status.sources.filter((source) => source.enabled !== false).map((source) => source.id);
    if (sourceIds.length === 0) return;
    setSyncing(true);
    setSyncNotice("");
    try {
      const result = await plannerCalendarSourcesApi.sync({ sourceIds, from: range.validFrom, to: range.validTo });
      const fitted = fitPlannerCalendarSnapshot(result.sources, result.events);
      onChange(normalizePlannerSpec({ ...value, calendarSources: fitted.sources, calendarEvents: fitted.events }));
      const failures = result.failures ?? [];
      if (result.truncated || fitted.truncated || failures.length > 0) {
        const parts = [
          result.truncated || fitted.truncated ? (it ? "Alcuni eventi oltre il limite non sono entrati." : "Some events over the limit were omitted.") : "",
          failures.length ? (it ? `${failures.length} fonti non sincronizzate.` : `${failures.length} sources failed to sync.`) : "",
        ].filter(Boolean);
        setSyncNotice(parts.join(" "));
        toast.warning(it ? "Sincronizzazione completata in parte" : "Sync partially completed");
      } else {
        toast.success(it ? `${fitted.events.length} eventi inseriti davvero nel Planner` : `${fitted.events.length} events added to the planner`);
      }
    } catch (error) {
      toast.error(errorMessage(error, it));
    } finally {
      setSyncing(false);
    }
  };

  const removeSource = async (id: string) => {
    setLoading(true);
    try {
      await plannerCalendarSourcesApi.deleteSource(id);
      const nextStatus = await refreshStatus();
      if (!nextStatus.sources.some((source) => source.id === id)) {
        onChange(normalizePlannerSpec({
          ...value,
          calendarSources: (value.calendarSources ?? []).filter((source) => source.id !== id),
          calendarEvents: (value.calendarEvents ?? []).filter((event) => event.sourceId !== id),
        }));
      }
    } catch (error) {
      toast.error(errorMessage(error, it));
    } finally {
      setLoading(false);
    }
  };

  const disconnectGoogle = async (id: string) => {
    if (!window.confirm(it ? "Scollegare questo account Google? I Planner gia salvati conservano soltanto lo snapshot, mai l'accesso all'account." : "Disconnect this Google account? Saved planners keep only their snapshot, never account access.")) return;
    setLoading(true);
    try {
      await plannerCalendarSourcesApi.deleteConnection(id);
      const nextStatus = await refreshStatus();
      const activeIds = new Set(nextStatus.sources.map((source) => source.id));
      onChange(normalizePlannerSpec({
        ...value,
        calendarSources: (value.calendarSources ?? []).filter((source) => activeIds.has(source.id)),
        calendarEvents: (value.calendarEvents ?? []).filter((event) => activeIds.has(event.sourceId)),
      }));
      toast.success(it ? "Account Google scollegato" : "Google account disconnected");
    } catch (error) {
      toast.error(errorMessage(error, it));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section data-testid="planner-calendar-sources" className="rounded-[24px] border border-violet-200 bg-gradient-to-br from-violet-50 via-background to-fuchsia-50 p-4">
      <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="flex min-h-12 w-full items-center gap-3 text-left">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><CalendarClock className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 font-black"><span>{it ? "Fonti calendario Pro" : "Pro calendar sources"}</span><span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-black text-primary-foreground">PRO</span></span>
          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{it ? "Google e calendari ICS entrano davvero nelle pagine e nel PDF." : "Google and ICS calendars really appear on pages and in the PDF."}</span>
        </span>
        <span className="rounded-full bg-background px-2.5 py-1 text-xs font-black text-violet-700 shadow-sm">{currentSources} · {currentEvents}</span>
        <ChevronDown className={`size-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div className="mt-4 space-y-4 border-t border-violet-200 pt-4">
          {!paid ? (
            <div className="rounded-2xl border border-violet-200 bg-background p-4">
              <div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 size-5 shrink-0 text-violet-700" /><div><p className="font-black">{it ? "Gratis conserva il Planner semplice" : "Free keeps the planner simple"}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it ? "Festivita ufficiali, date personali e il link singolo Aggiungi evento restano Gratis. Pro importa interi calendari Google o ICS." : "Official holidays, personal dates and the single Add event link stay Free. Pro imports complete Google or ICS calendars."}</p></div></div>
              <Button type="button" className="mt-4 min-h-11 w-full rounded-xl" onClick={onUpgrade}>{it ? "Scopri Pro" : "Discover Pro"}</Button>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="font-black">Google Calendar</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{it ? "Scegli fra i calendari che Google rende visibili: anche sport, fasi lunari o feste locali, se compaiono davvero nell'elenco." : "Choose among calendars Google exposes: sports, moon phases or local holidays only when they really appear in the list."}</p></div>
                  <Button type="button" variant="outline" disabled={loading || !status.capability.googleConfigured} onClick={() => void connectGoogle()} className="min-h-11 rounded-xl"><ExternalLink className="mr-2 size-4" />{status.connections.length ? (it ? "Collega altro account" : "Connect another account") : (it ? "Collega Google" : "Connect Google")}</Button>
                </div>
                {!status.capability.googleConfigured ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{it ? "Google Calendar non e ancora configurato dall'amministratore. Le fonti ICS sono disponibili." : "Google Calendar is not configured by the administrator yet. ICS sources are available."}</p> : null}
                {status.connections.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="planner-google-account">{it ? "Account Google" : "Google account"}</Label><div className="flex gap-2"><select id="planner-google-account" value={googleConnectionId} onChange={(event) => setGoogleConnectionId(event.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm">{status.connections.map((connection) => <option key={connection.id} value={connection.id}>{connection.label}</option>)}</select><button type="button" onClick={() => void disconnectGoogle(googleConnectionId)} aria-label={it ? "Scollega account Google" : "Disconnect Google account"} className="flex size-11 shrink-0 items-center justify-center rounded-xl border text-muted-foreground hover:bg-muted"><Trash2 className="size-4" /></button></div></div>
                    <div className="space-y-2"><Label htmlFor="planner-google-calendar">{it ? "Calendario visibile" : "Visible calendar"}</Label><select id="planner-google-calendar" data-testid="planner-google-calendar" value={googleCalendarRef} onChange={(event) => setGoogleCalendarRef(event.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 text-sm">{googleCalendars.length ? googleCalendars.map((calendar) => <option key={calendar.calendarRef} value={calendar.calendarRef}>{calendar.name}{calendar.primary ? (it ? " · principale" : " · primary") : ""}</option>) : <option value="">{it ? "Nessun calendario disponibile" : "No calendar available"}</option>}</select></div>
                    <div className="sm:col-span-2"><PrivacyChoice id="planner-google-privacy" value={privacy} onChange={setPrivacy} it={it} /></div>
                    <Button type="button" disabled={loading || !googleCalendarRef} onClick={() => void addGoogle()} className="min-h-11 rounded-xl sm:col-span-2"><Plus className="mr-2 size-4" />{it ? "Aggiungi questo calendario" : "Add this calendar"}</Button>
                  </div>
                ) : null}
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{it ? "Nota onesta: un calendario lunare mostrato soltanto come impostazione visiva di Google potrebbe non essere importabile. Se Google lo espone come calendario, apparira qui; altrimenti usa un feed ICS affidabile." : "Honest note: a lunar calendar shown only as a Google display setting might not be importable. If Google exposes it as a calendar it appears here; otherwise use a trusted ICS feed."}</p>
              </div>

              <div className="rounded-2xl border bg-background p-4">
                <div className="flex items-start gap-3"><Link2 className="mt-0.5 size-5 shrink-0 text-violet-700" /><div><p className="font-black">{it ? "Calendario ICS" : "ICS calendar"}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it ? "Ideale per partite, feste di paese e calendari pubblici." : "Ideal for sports fixtures, local festivals and public calendars."}</p></div></div>
                <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" aria-pressed={icsMode === "upload"} onClick={() => setIcsMode("upload")} className={`min-h-11 rounded-xl border text-sm font-bold ${icsMode === "upload" ? "border-primary bg-primary/10 text-marchio-testo" : ""}`}><FileUp className="mr-2 inline size-4" />{it ? "Carica file" : "Upload file"}</button><button type="button" aria-pressed={icsMode === "feed"} onClick={() => setIcsMode("feed")} className={`min-h-11 rounded-xl border text-sm font-bold ${icsMode === "feed" ? "border-primary bg-primary/10 text-marchio-testo" : ""}`}><Link2 className="mr-2 inline size-4" />{it ? "Indirizzo feed" : "Feed address"}</button></div>
                <div className="mt-4 space-y-3">
                  <div className="space-y-2"><Label htmlFor="planner-ics-name">{it ? "Nome della fonte" : "Source name"}</Label><Input id="planner-ics-name" value={icsName} onChange={(event) => setIcsName(event.target.value)} maxLength={120} placeholder={it ? "Partite della squadra" : "Team fixtures"} className="h-11 rounded-xl" /></div>
                  {icsMode === "upload" ? <div className="space-y-2"><Label htmlFor="planner-ics-file">{it ? "File .ics (massimo 1,5 MB)" : ".ics file (maximum 1.5 MB)"}</Label><Input id="planner-ics-file" data-testid="planner-ics-file" type="file" accept=".ics,text/calendar" onChange={(event) => void readIcs(event.target.files?.[0])} className="h-11 rounded-xl" /><p className="text-xs leading-relaxed text-muted-foreground">{it ? "Il file viene importato per la durata scelta. Se cambi mese iniziale o durata, caricalo di nuovo; un feed ICS invece puo essere risincronizzato." : "The file is imported for the selected range. Upload it again after changing start month or duration; an ICS feed can be synced again."}</p></div> : <div className="space-y-2"><Label htmlFor="planner-ics-feed">{it ? "Indirizzo HTTPS del calendario" : "Calendar HTTPS address"}</Label><Input id="planner-ics-feed" data-testid="planner-ics-feed" type="url" inputMode="url" value={feedUrl} onChange={(event) => setFeedUrl(event.target.value)} placeholder="https://example.org/calendar.ics" className="h-11 rounded-xl" /></div>}
                  <PrivacyChoice id="planner-ics-privacy" value={privacy} onChange={setPrivacy} it={it} />
                  <Button type="button" variant="outline" disabled={loading || !icsName.trim() || (icsMode === "upload" ? !icsContent : !/^https:\/\//i.test(feedUrl.trim()))} onClick={() => void addIcs()} className="min-h-11 w-full rounded-xl"><Plus className="mr-2 size-4" />{it ? "Aggiungi fonte ICS" : "Add ICS source"}</Button>
                </div>
              </div>

              {status.sources.length > 0 ? (
                <div className="rounded-2xl border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-black">{it ? "Fonti collegate" : "Connected sources"}</p><p className="text-xs text-muted-foreground">{status.sources.length}/{status.capability.sourceLimit}</p></div><Button type="button" disabled={syncing || loading} onClick={() => void syncSources()} className="min-h-11 rounded-xl">{syncing ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RefreshCw className="mr-2 size-4" />}{it ? "Sincronizza nel Planner" : "Sync into planner"}</Button></div>
                  <ul className="mt-3 space-y-2">{status.sources.map((source) => <li key={source.id} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 ${source.enabled === false ? "opacity-60" : ""}`}><span aria-hidden="true" className="size-3 shrink-0 rounded-full border" style={{ backgroundColor: source.color ?? "#7C3AED" }} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{source.name}</span><span className="block text-xs text-muted-foreground">{source.kind === "google" ? "Google" : "ICS"} · {source.privacy === "busy" ? (it ? "Solo occupato" : "Busy only") : (it ? "Titoli" : "Titles")}{source.enabled === false ? (it ? " · in pausa" : " · paused") : ""}</span></span><button type="button" aria-label={it ? `Elimina ${source.name}` : `Delete ${source.name}`} onClick={() => void removeSource(source.id)} className="flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"><Trash2 className="size-4" /></button></li>)}</ul>
                  {syncNotice ? <p role="status" data-testid="planner-calendar-sync-warning" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">{syncNotice}</p> : null}
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
