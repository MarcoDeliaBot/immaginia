"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  LockKeyhole,
  RadioTower,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { PlannerEntitlements } from "./planner-entitlements";
import {
  attachPlannerLivePage,
  createPlannerLivePage,
  listPlannerLivePages,
  PlannerLiveApiError,
  retirePlannerLivePage,
  updatePlannerLivePage,
} from "./planner-live-api";
import { resolvePlannerLivePanelState } from "./planner-live-panel-state";
import type { PlannerLiveContentV1, PlannerLivePrivatePage } from "./planner-live";
import { buildPlannerQrVector } from "./planner-qr";
import { normalizePlannerSpec, type PlannerSpec } from "./planner-spec";
import type { PlannerOpenDocument } from "./use-planner-documents";

interface PlannerLivePanelProps {
  lang: string;
  entitlements: PlannerEntitlements;
  activeDocument: PlannerOpenDocument | null;
  spec: PlannerSpec;
  disabled?: boolean;
  onPersist: (spec: PlannerSpec) => Promise<{ ok: boolean; error?: string }>;
  onUpgrade: (plan: "ultra") => void;
}

const PlannerQrPreview = ({ value, label }: { value: string; label: string }) => {
  const vector = useMemo(() => buildPlannerQrVector(value, { x: 0, y: 0, size: 112 }), [value]);
  return (
    <svg
      viewBox="0 0 112 112"
      role="img"
      aria-label={label}
      className="size-28 rounded-xl border bg-white p-1 shadow-sm"
      shapeRendering="crispEdges"
    >
      <rect width="112" height="112" fill="#FFFFFF" />
      {vector.darkRects.map((rect, index) => (
        <rect
          key={`${index}:${rect.x}:${rect.y}`}
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          fill="#111827"
        />
      ))}
    </svg>
  );
};

const errorCopy = (italian: boolean, error: unknown) => {
  const code = error instanceof PlannerLiveApiError ? error.code : "unavailable";
  if (code === "premium-required") return italian ? "Pagina viva richiede Ultra." : "Live Page requires Ultra.";
  if (code === "revision-conflict") return italian ? "La pagina è cambiata altrove. Ricarica e riprova." : "The page changed elsewhere. Reload and retry.";
  if (code === "retired") return italian ? "Questa pagina è già stata ritirata." : "This page has already been retired.";
  if (code === "not-found") return italian ? "Pagina o Planner non trovato." : "Page or Planner not found.";
  return italian ? "Pagina viva non disponibile. Il Planner resta intatto." : "Live Page is unavailable. Your Planner is unchanged.";
};

export function PlannerLivePanel({
  lang,
  entitlements,
  activeDocument,
  spec,
  disabled = false,
  onPersist,
  onUpgrade,
}: PlannerLivePanelProps) {
  const italian = lang === "it";
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState<PlannerLivePrivatePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<"create" | "update" | "retire" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState(spec.title);
  const [intro, setIntro] = useState(italian
    ? "Qui trovi aggiornamenti e risorse collegate al tuo Planner."
    : "Find updates and resources connected to your Planner here.");
  const [sectionTitle, setSectionTitle] = useState(italian ? "Ultimo aggiornamento" : "Latest update");
  const [sectionBody, setSectionBody] = useState("");
  const [accentColor, setAccentColor] = useState("#6D28D9");

  const usableDocument = activeDocument?.deletedAt === null ? activeDocument : null;
  const reference = page ? attachPlannerLivePage(page) : spec.livePage;
  const status = page?.status ?? (reference ? "active" : undefined);
  const panelState = resolvePlannerLivePanelState(entitlements, {
    documentSource: usableDocument?.source ?? null,
    hasReference: !!reference,
    status,
  });
  const publicUrl = page?.publicUrl ?? reference?.publicUrl ?? null;
  const busy = disabled || loading || pending !== null;

  useEffect(() => {
    setPage(null);
    setError(null);
    setNotice(null);
  }, [usableDocument?.id]);

  useEffect(() => {
    if (!expanded || !panelState.allowed || usableDocument?.source !== "cloud") return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void listPlannerLivePages()
      .then((pages) => {
        if (cancelled) return;
        setPage(pages.find((candidate) => candidate.plannerDocumentId === usableDocument.id) ?? null);
      })
      .catch((caught) => {
        if (!cancelled) setError(errorCopy(italian, caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [expanded, italian, panelState.allowed, usableDocument?.id, usableDocument?.source]);

  useEffect(() => {
    if (!page) {
      setTitle(spec.title);
      return;
    }
    const content = page.snapshot.content;
    const first = content.sections[0];
    setTitle(content.title);
    setIntro(content.intro ?? "");
    setAccentColor(content.accentColor);
    setSectionTitle(first?.title ?? (italian ? "Ultimo aggiornamento" : "Latest update"));
    setSectionBody(first?.body ?? "");
  }, [italian, page, spec.title]);

  const content = (): PlannerLiveContentV1 => {
    const remaining = page?.snapshot.content.sections.slice(1) ?? [];
    const primary = sectionTitle.trim() || sectionBody.trim()
      ? [{ id: page?.snapshot.content.sections[0]?.id ?? "latest", title: sectionTitle, body: sectionBody }]
      : [];
    return {
      title: title.trim(),
      intro: intro.trim() || undefined,
      accentColor,
      sections: [...primary, ...remaining].slice(0, 8),
    };
  };

  const persistReference = async (nextPage: PlannerLivePrivatePage) => {
    const saved = await onPersist(normalizePlannerSpec({
      ...spec,
      livePage: attachPlannerLivePage(nextPage, "last"),
    }));
    if (!saved.ok) {
      setError(italian
        ? "La pagina è online, ma il collegamento nel Planner non è stato salvato. Non esportare finché non riprovi."
        : "The page is online, but its Planner link was not saved. Do not export until you retry.");
      return false;
    }
    return true;
  };

  const create = async () => {
    if (!usableDocument || usableDocument.source !== "cloud" || !title.trim()) return;
    setPending("create");
    setError(null);
    setNotice(null);
    try {
      const created = await createPlannerLivePage(usableDocument.id, content());
      setPage(created);
      if (created.status === "retired") throw new PlannerLiveApiError(409, "retired");
      if (await persistReference(created)) {
        setNotice(italian ? "Pagina viva creata e collegata al PDF." : "Live Page created and linked to the PDF.");
      }
    } catch (caught) {
      setError(errorCopy(italian, caught));
    } finally {
      setPending(null);
    }
  };

  const update = async () => {
    if (!page || page.status !== "active" || !title.trim()) return;
    setPending("update");
    setError(null);
    setNotice(null);
    try {
      const updated = await updatePlannerLivePage(page.id, page.currentRevision, content());
      setPage(updated);
      if (await persistReference(updated)) {
        setNotice(italian ? "Aggiornamento pubblicato. Il QR non cambia." : "Update published. The QR stays the same.");
      }
    } catch (caught) {
      setError(errorCopy(italian, caught));
    } finally {
      setPending(null);
    }
  };

  const retire = async () => {
    const id = page?.id ?? reference?.livePageId;
    const revision = page?.currentRevision ?? reference?.revision;
    if (!id || !revision) return;
    if (!window.confirm(italian
      ? "Ritirare definitivamente questa Pagina viva? Il QR resterà stabile ma mostrerà che la pagina non è più attiva."
      : "Retire this Live Page permanently? The QR will remain stable but show that the page is no longer active.")) return;
    setPending("retire");
    setError(null);
    setNotice(null);
    try {
      const retired = await retirePlannerLivePage(id, revision);
      setPage(retired);
      const saved = await onPersist(normalizePlannerSpec({ ...spec, livePage: undefined }));
      if (!saved.ok) throw new Error("planner-document-save-failed");
      setNotice(italian ? "Pagina ritirata e QR rimosso dai prossimi PDF." : "Page retired and QR removed from future PDFs.");
    } catch (caught) {
      if (caught instanceof PlannerLiveApiError && caught.code === "retired") {
        const saved = await onPersist(normalizePlannerSpec({ ...spec, livePage: undefined }));
        if (saved.ok) {
          setNotice(italian ? "Il QR è stato rimosso dai prossimi PDF." : "The QR was removed from future PDFs.");
          setPending(null);
          return;
        }
      }
      setError(errorCopy(italian, caught));
    } finally {
      setPending(null);
    }
  };

  const detachRetiredReference = async () => {
    setPending("retire");
    setError(null);
    setNotice(null);
    const saved = await onPersist(normalizePlannerSpec({ ...spec, livePage: undefined }));
    if (saved.ok) {
      setNotice(italian ? "QR rimosso dai prossimi PDF." : "QR removed from future PDFs.");
    } else {
      setError(italian
        ? "Non è stato possibile salvare la rimozione del QR. Riprova prima di esportare."
        : "The QR removal could not be saved. Retry before exporting.");
    }
    setPending(null);
  };

  const copyUrl = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice(italian ? "Indirizzo copiato." : "Address copied.");
    } catch {
      setError(italian ? "Copia non disponibile: seleziona l’indirizzo manualmente." : "Copy unavailable: select the address manually.");
    }
  };

  const previewValue = publicUrl ?? "Immaginia Planner Live Ultra";
  const activeLabel = status === "retired"
    ? (italian ? "Ritirata" : "Retired")
    : reference
      ? (italian ? "Attiva" : "Active")
      : (italian ? "Anteprima" : "Preview");

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-violet-200 bg-[linear-gradient(135deg,hsl(var(--background)),hsl(var(--primary)/.06))]" data-testid="planner-live-panel">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((current) => !current)}
        className="flex w-full items-center gap-3 p-3 text-left sm:p-4"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-700 text-primary-foreground shadow-sm">
          <RadioTower className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-black">{italian ? "Pagina viva + QR" : "Live Page + QR"}</span>
            <span className="rounded-full bg-violet-700 px-2 py-0.5 text-[9px] font-black tracking-[0.12em] text-primary-foreground">ULTRA</span>
            {reference ? (
              <span className={cn(
                "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em]",
                status === "retired" ? "bg-muted text-muted-foreground" : "bg-emerald-100 text-emerald-800",
              )}>{activeLabel}</span>
            ) : null}
            {reference ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em] text-muted-foreground">
                Rev. {page?.currentRevision ?? reference.revision}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {italian ? "Aggiorna risorse e avvisi senza ristampare il Planner." : "Update resources and notices without reprinting the Planner."}
          </span>
        </span>
        {loading ? <Loader2 className="size-4 animate-spin text-violet-700" /> : <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", expanded && "rotate-180")} />}
      </button>

      {expanded ? (
        <div className="border-t border-violet-100 p-4 sm:p-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_150px]">
            <div className="min-w-0">
              <p className="text-sm leading-6 text-muted-foreground">
                {italian
                  ? "Il PDF contiene un QR vettoriale. La pagina collegata può cambiare, mentre indirizzo e QR restano uguali."
                  : "The PDF contains a vector QR. Its linked page can change while the address and QR stay the same."}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-violet-900">
                <span className="rounded-full bg-violet-100 px-2.5 py-1">1 {italian ? "pagina per Planner" : "page per Planner"}</span>
                <span className="rounded-full bg-violet-100 px-2.5 py-1">8 {italian ? "sezioni" : "sections"}</span>
                <span className="rounded-full bg-violet-100 px-2.5 py-1">URL {italian ? "stabile" : "stable"}</span>
                <span className="rounded-full bg-violet-100 px-2.5 py-1">{italian ? "Ritiro definitivo" : "Permanent retirement"}</span>
              </div>

              {!panelState.allowed ? (
                <div className="mt-4 rounded-2xl border border-violet-200 bg-violet-50/80 p-4" data-testid="planner-live-locked">
                  <div className="flex items-start gap-3">
                    <LockKeyhole className="mt-0.5 size-5 shrink-0 text-violet-700" />
                    <div>
                      <p className="font-black">{italian ? "Funzione Ultra" : "Ultra feature"}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {italian ? "Puoi vedere come funziona. Per creare o modificare una Pagina viva serve Ultra." : "You can preview how it works. Ultra is required to create or edit a Live Page."}
                      </p>
                      <Button type="button" variant="outline" className="mt-3" onClick={() => onUpgrade("ultra")}>
                        {italian ? "Ultra in arrivo" : "Ultra coming soon"}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : panelState.mode === "save-required" ? (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" data-testid="planner-live-save-required">
                  <p className="font-black">{italian ? "Salva prima il Planner nell’account" : "Save the Planner to your account first"}</p>
                  <p className="mt-1">{italian ? "La Pagina viva deve appartenere a un Planner cloud preciso. Usa il pulsante Salva qui sopra, poi riapri questo riquadro." : "A Live Page must belong to a specific cloud Planner. Use Save above, then reopen this panel."}</p>
                </div>
              ) : status === "retired" ? (
                <div className="mt-4 rounded-2xl border bg-muted/50 p-4 text-sm" data-testid="planner-live-retired">
                  <p className="font-black">{italian ? "Pagina ritirata" : "Page retired"}</p>
                  <p className="mt-1 text-muted-foreground">{italian ? "L’indirizzo non viene riciclato. Nei nuovi PDF il QR non sarà più inserito." : "The address is never recycled. New PDFs will no longer contain its QR."}</p>
                  {spec.livePage ? (
                    <Button type="button" variant="outline" className="mt-3" onClick={() => void detachRetiredReference()} disabled={busy}>
                      {pending === "retire" ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                      {italian ? "Rimuovi il QR dal Planner" : "Remove QR from Planner"}
                    </Button>
                  ) : null}
                </div>
              ) : (
                <div className="mt-4 space-y-3" data-testid="planner-live-editor">
                  <label className="block text-xs font-black uppercase tracking-[0.1em] text-muted-foreground">
                    {italian ? "Titolo pubblico" : "Public title"}
                    <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} disabled={busy} className="mt-1.5 h-10 w-full rounded-xl border bg-background px-3 text-sm font-semibold normal-case tracking-normal text-foreground" />
                  </label>
                  <label className="block text-xs font-black uppercase tracking-[0.1em] text-muted-foreground">
                    {italian ? "Introduzione" : "Introduction"}
                    <textarea value={intro} onChange={(event) => setIntro(event.target.value)} maxLength={600} disabled={busy} className="mt-1.5 min-h-20 w-full resize-y rounded-xl border bg-background p-3 text-sm font-normal normal-case tracking-normal text-foreground" />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_92px]">
                    <label className="block text-xs font-black uppercase tracking-[0.1em] text-muted-foreground">
                      {italian ? "Titolo aggiornamento" : "Update title"}
                      <input value={sectionTitle} onChange={(event) => setSectionTitle(event.target.value)} maxLength={80} disabled={busy} className="mt-1.5 h-10 w-full rounded-xl border bg-background px-3 text-sm font-semibold normal-case tracking-normal text-foreground" />
                    </label>
                    <label className="block text-xs font-black uppercase tracking-[0.1em] text-muted-foreground">
                      {italian ? "Colore" : "Color"}
                      <input aria-label={italian ? "Colore Pagina viva" : "Live Page color"} type="color" value={accentColor} onChange={(event) => setAccentColor(event.target.value.toUpperCase())} disabled={busy} className="mt-1.5 h-10 w-full rounded-xl border bg-background p-1" />
                    </label>
                  </div>
                  <label className="block text-xs font-black uppercase tracking-[0.1em] text-muted-foreground">
                    {italian ? "Testo aggiornamento" : "Update text"}
                    <textarea value={sectionBody} onChange={(event) => setSectionBody(event.target.value)} maxLength={1_200} disabled={busy} className="mt-1.5 min-h-24 w-full resize-y rounded-xl border bg-background p-3 text-sm font-normal normal-case tracking-normal text-foreground" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {page?.status === "active" ? (
                      <Button type="button" onClick={() => void update()} disabled={busy || !title.trim()}>
                        {pending === "update" ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
                        {italian ? "Pubblica aggiornamento" : "Publish update"}
                      </Button>
                    ) : (
                      <Button type="button" onClick={() => void create()} disabled={busy || !title.trim()}>
                        {pending === "create" ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RadioTower className="mr-2 size-4" />}
                        {italian ? "Crea e collega al PDF" : "Create and link to PDF"}
                      </Button>
                    )}
                    {panelState.canRetire ? (
                      <Button type="button" variant="outline" className="text-destructive hover:text-destructive" onClick={() => void retire()} disabled={busy}>
                        {pending === "retire" ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                        {italian ? "Ritira" : "Retire"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}

              {!panelState.allowed && panelState.canRetire ? (
                <Button type="button" variant="outline" className="mt-3 text-destructive hover:text-destructive" onClick={() => void retire()} disabled={busy}>
                  {pending === "retire" ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                  {italian ? "Ritira la pagina già attiva" : "Retire the existing page"}
                </Button>
              ) : null}

              {publicUrl ? (
                <div className="mt-4 rounded-xl border bg-background/80 p-3" data-testid="planner-live-url">
                  <p className="text-[10px] font-black uppercase tracking-[0.12em] text-muted-foreground">URL {italian ? "stabile" : "stable"}</p>
                  <p className="mt-1 break-all font-mono text-xs">{publicUrl}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => void copyUrl()}><Copy className="mr-1.5 size-3.5" />{italian ? "Copia" : "Copy"}</Button>
                    <Button type="button" size="sm" variant="ghost" asChild><a href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink className="mr-1.5 size-3.5" />{italian ? "Apri" : "Open"}</a></Button>
                  </div>
                </div>
              ) : null}

              {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p> : null}
              {notice ? <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{notice}</p> : null}
            </div>

            <div className="flex flex-col items-center gap-2 rounded-2xl border bg-background/80 p-3 text-center">
              <PlannerQrPreview value={previewValue} label={publicUrl ? (italian ? "QR della Pagina viva" : "Live Page QR") : (italian ? "Anteprima QR" : "QR preview")} />
              <span className="text-[10px] font-black uppercase tracking-[0.12em] text-violet-700">{activeLabel}</span>
              <span className="text-[10px] leading-4 text-muted-foreground">{italian ? "Vettoriale nel PDF" : "Vector inside the PDF"}</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
