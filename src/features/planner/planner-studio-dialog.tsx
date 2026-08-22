"use client";

import Image from "next/image";
// voce 32: le chiavi del Planner stanno in un file loro
import { enPlanner } from "@/lib/i18n/en-planner";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enPlanner);
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  Loader2,
  MonitorSmartphone,
  Pencil,
  Printer,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { generatePlannerExportPdf, PlannerExportRequestError } from "./planner-client";
import { getPlannerCopy } from "./planner-copy";
// L'effetto collaterale sta in un modulo suo, dichiarato nel nome: questa
// e' la RADICE della superficie, e importarlo qui e' cio che porta le 48
// stringhe dentro il chunk che il cockpit carica con `dynamic()`.
import "./planner-community-dictionary";
import {
  PLANNER_COMMUNITY_REPORT_REASONS,
  type PlannerCommunityLicense,
  type PlannerCommunityReportReason,
} from "./planner-community-terms";
import {
  CommunityAuthorLine,
  CommunityFavoriteButton,
  CommunityLicenseBadge,
  CommunityPublishFields,
  type PlannerCommunityTesto,
} from "./planner-community-parts";
import {
  plannerCommunityHasMore,
  plannerPublicationFormErrors,
  plannerPublicationFormValues,
  plannerPublicationLicense,
  type PlannerPublicationFormValues,
} from "./planner-community-state";
import { PlannerDocumentToolbar } from "./planner-document-toolbar";
import { PlannerAiPanel } from "./planner-ai-panel";
import { PlannerCommercePanel } from "./planner-commerce-panel";
import { PlannerPreviewNavigator } from "./planner-preview";
import { inspectPlannerPdfBinary } from "./planner-preflight";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import type { PlannerEntitlements } from "./planner-entitlements";
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  getPlannerFormat,
  normalizePlannerSpec,
  PLANNER_FORMATS,
  validatePlannerSpec,
  type PlannerProfile,
  type PlannerFamily,
  type PlannerSpec,
  type PlannerSystem,
} from "./planner-spec";
import { createPlannerCustomStyle, PLANNER_FAMILIES, PLANNER_FAMILY_ORDER, type PlannerCustomStyle } from "./planner-style";
import { PlannerStyleEditor } from "./planner-style-editor";
import { getPlannerThemeName, PlannerStyleGallery } from "./planner-style-gallery";
import type { PlannerCloudStyle, PlannerStylePublication } from "./planner-style-api";
import { usePlannerFamilyPreviews } from "./use-planner-family-previews";
import type { PlannerThemeConflictChoice } from "./planner-theme-reconcile";
import { PlannerThemeTransferPanel } from "./planner-theme-transfer-panel";
import { isPlannerStyleDraftDirty, usePlannerStyles } from "./use-planner-styles";
import { usePlannerThemePreview } from "./use-planner-theme-preview";
import { PlannerCalendarSettings } from "./planner-calendar-settings";
import { PlannerComposer } from "./planner-composer";
import { PlannerCatalogDrawer } from "./planner-catalog-drawer";
import {
  applyPlannerCatalogItem,
  applyPlannerCatalogTheme,
  plannerCatalogAccessDecision,
  plannerCatalogCompatibility,
  plannerStylePayloadAccessDecision,
  type PlannerCatalogItem,
  type PlannerCatalogPlan,
} from "./planner-catalog";
import {
  createLegacyPlannerComposition,
  readPlannerLegacyStructure,
  updatePlannerLegacyStructure,
  type PlannerLegacyStructureUpdate,
} from "./planner-composition";

interface PlannerStudioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entitlements: PlannerEntitlements;
  suggestedName?: string;
  onUpgrade?: (plan: Exclude<PlannerCatalogPlan, "gratis">) => void;
}

const profileIcons = {
  digital: MonitorSmartphone,
  print: Printer,
  kdp: BookOpenCheck,
} as const;

const OptionCard = ({
  selected,
  title,
  description,
  icon: Icon,
  onClick,
  testId,
}: {
  selected: boolean;
  title: string;
  description?: string;
  icon?: typeof Sparkles;
  onClick: () => void;
  testId?: string;
}) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "relative min-h-[78px] rounded-2xl border p-3.5 text-left transition-all",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      selected
        ? "border-primary bg-primary/[0.06] shadow-[0_8px_24px_hsl(var(--primary)/0.12)]"
        : "border-border bg-background hover:border-primary/35 hover:bg-muted/40",
    )}
  >
    <div className="flex items-start gap-3">
      {Icon && (
        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="size-4.5" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        {description && <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{description}</span>}
      </span>
    </div>
    {selected && <Check className="absolute right-3 top-3 size-4 text-marchio-testo" />}
  </button>
);

const ToggleRow = ({ checked, onChange, label, disabled, testId }: { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean; testId?: string }) => (
  <label className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5", disabled && "cursor-not-allowed opacity-50")}>
    <span className="text-[13px] font-medium text-foreground">{label}</span>
    <input
      type="checkbox"
      data-testid={testId}
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 accent-[hsl(var(--primary))]"
    />
  </label>
);

const ThemeAction = ({ children, primary, danger, wide, disabled, onClick, testId, type = "button" }: { children: ReactNode; primary?: boolean; danger?: boolean; wide?: boolean; disabled?: boolean; onClick?: () => void; testId?: string; type?: "button" | "submit" }) => (
  <button
    type={type}
    data-testid={testId}
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "min-h-11 rounded-xl border px-3 text-[12px] font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      wide && "w-full",
      primary ? "border-primary bg-primary text-primary-foreground shadow-sm" : danger ? "border-red-200 text-red-700 hover:bg-red-50" : "border-border bg-background hover:border-primary/35 hover:bg-primary/5",
    )}
  >
    {children}
  </button>
);

type ThemeOrigin = "official" | "immaginia" | "mine" | "community" | "compatibility";

function ThemePdfPreview({
  urls,
  state,
  name,
  italian,
}: {
  urls: string[];
  state: "idle" | "loading" | "ready" | "error";
  name: string;
  italian: boolean;
}) {
  return (
    <div
      data-testid="planner-theme-real-preview"
      data-preview-state={state}
      aria-label={`${italian ? "Anteprima PDF reale" : "Real PDF preview"}: ${name}`}
      className="relative mb-3 aspect-[16/9] overflow-hidden rounded-xl border border-border/60 bg-muted/35"
    >
      {urls.length ? (
        <div className="absolute inset-2 grid grid-cols-3 gap-1.5">
          {urls.slice(0, 3).map((url, index) => (
            <span key={url} className="relative overflow-hidden rounded-md border border-black/10 bg-card shadow-sm">
              <Image
                src={url}
                alt={index === 0 ? `${italian ? "Copertina" : "Cover"} ${name}` : `${italian ? "Pagina interna" : "Inside page"} ${index}`}
                fill
                unoptimized
                sizes="110px"
                className="object-contain"
              />
            </span>
          ))}
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-[11px] font-bold text-muted-foreground">
          {state === "error"
            ? (italian ? "Anteprima non disponibile" : "Preview unavailable")
            : state === "loading"
              ? (italian ? "Creo copertina e pagine interne…" : "Creating cover and inside pages…")
              : (italian ? "L’anteprima si carica quando arrivi qui" : "The preview loads when you get here")}
        </div>
      )}
    </div>
  );
}

function MyThemeCard({
  style,
  cloud,
  active,
  pending,
  italian,
  onUse,
  onEdit,
  onDuplicate,
  onPublish,
  moduloPubblicazione,
  onWithdraw,
  onDelete,
  previewSpec,
  renderPolicy,
}: {
  style: PlannerCustomStyle;
  cloud?: PlannerCloudStyle;
  active: boolean;
  pending: boolean;
  italian: boolean;
  onUse: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onPublish: () => void;
  moduloPubblicazione?: ReactNode;
  onWithdraw: () => void;
  onDelete: () => void;
  previewSpec: PlannerSpec;
  renderPolicy: PlannerRenderPolicy;
}) {
  const preview = usePlannerThemePreview(style, previewSpec, renderPolicy);
  const published = cloud?.published;
  const hasUpdate = !!published && cloud.revision !== published.snapshotRevision;
  const status = hasUpdate
    ? (italian ? "Aggiornamento da pubblicare" : "Update to publish")
    : published
      ? (italian ? "Pubblicato" : "Published")
      : (italian ? "Bozza" : "Draft");

  return (
    <article
      ref={preview.targetRef}
      data-testid="planner-saved-style"
      data-style-id={style.id}
      className={cn(
        "rounded-2xl border p-3",
        active ? "border-primary bg-primary/[0.04]" : "border-border/70",
      )}
    >
      <ThemePdfPreview urls={preview.urls} state={preview.state} name={style.name} italian={italian} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-black">{style.name}</h4>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {getPlannerThemeName(style.baseFamily)}
          </p>
        </div>
        <span className={published ? "rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-black text-emerald-800" : "rounded-full bg-muted px-2 py-1 text-[9px] font-black text-muted-foreground"}>
          {status}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <ThemeAction primary onClick={onUse}>{italian ? "Usa" : "Use"}</ThemeAction>
        <ThemeAction onClick={onEdit}>{italian ? "Modifica" : "Edit"}</ThemeAction>
        <ThemeAction disabled={pending} onClick={onDuplicate}>{italian ? "Duplica" : "Duplicate"}</ThemeAction>
        {!published || hasUpdate ? (
          <ThemeAction disabled={pending} onClick={onPublish}>
            {hasUpdate ? (italian ? "Aggiorna" : "Update") : (italian ? "Pubblica" : "Publish")}
          </ThemeAction>
        ) : null}
        {published ? <ThemeAction disabled={pending} onClick={onWithdraw}>{italian ? "Ritira" : "Withdraw"}</ThemeAction> : null}
        <ThemeAction danger disabled={pending || !!published} onClick={onDelete}>{italian ? "Elimina" : "Delete"}</ThemeAction>
      </div>
      {moduloPubblicazione ? <div className="mt-2">{moduloPubblicazione}</div> : null}
    </article>
  );
}

function CommunityThemeCard({
  publication,
  profile,
  pending,
  italian,
  testo,
  onCopy,
  onReport,
  onFavorite,
  previewSpec,
  renderPolicy,
}: {
  publication: PlannerStylePublication;
  profile: PlannerProfile;
  pending: boolean;
  italian: boolean;
  testo: PlannerCommunityTesto;
  onCopy: () => void;
  onReport: (reason: PlannerCommunityReportReason) => void;
  onFavorite: () => void;
  previewSpec: PlannerSpec;
  renderPolicy: PlannerRenderPolicy;
}) {
  const preview = usePlannerThemePreview(publication.style, previewSpec, renderPolicy);
  const compatible = PLANNER_FAMILIES[publication.style.baseFamily].profiles.includes(profile);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<PlannerCommunityReportReason>("inappropriate");
  const reasonId = useId();
  return (
    <article ref={preview.targetRef} data-testid="planner-community-theme" data-publication-id={publication.id} className="rounded-2xl border border-border/70 bg-background p-3">
      <ThemePdfPreview urls={preview.urls} state={preview.state} name={publication.title} italian={italian} />
      <h4 className="truncate text-sm font-black">{publication.title}</h4>
      {publication.description ? (
        <p className="mt-1 line-clamp-2 min-h-8 text-[11px] text-muted-foreground" data-testid="planner-community-description-text">
          {publication.description}
        </p>
      ) : (
        <p className="mt-1 line-clamp-2 min-h-8 text-[11px] text-muted-foreground">{testo.noDescription}</p>
      )}
      <CommunityAuthorLine author={publication.author} testo={testo} />
      <CommunityLicenseBadge license={publication.license} testo={testo} />
      <p className="mt-1 text-[10px] font-bold text-muted-foreground">
        {getPlannerThemeName(publication.style.baseFamily)} · {publication.copyCount} {testo.copies}
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <ThemeAction wide primary disabled={!compatible || pending} onClick={onCopy}>
          {compatible ? testo.use : testo.incompatible}
        </ThemeAction>
        <CommunityFavoriteButton
          favorited={publication.favorited}
          favoriteCount={publication.favoriteCount}
          pending={pending}
          testo={testo}
          onToggle={onFavorite}
        />
        {reportOpen ? (
          <div className="rounded-xl border border-border/70 bg-muted/30 p-2">
            <Label htmlFor={reasonId} className="mb-1 block text-[11px] font-bold">
              {testo.reportReason}
            </Label>
            <select
              id={reasonId}
              value={reason}
              onChange={(event) => setReason(event.target.value as PlannerCommunityReportReason)}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              data-testid="planner-community-report-reason"
            >
              {PLANNER_COMMUNITY_REPORT_REASONS.map((value) => (
                <option key={value} value={value}>{testo.reasons[value]}</option>
              ))}
            </select>
            <div className="mt-2 flex gap-2">
              <ThemeAction
                primary
                disabled={pending}
                onClick={() => {
                  setReportOpen(false);
                  onReport(reason);
                }}
                testId="planner-community-report-send"
              >
                {testo.reportSend}
              </ThemeAction>
              <ThemeAction disabled={pending} onClick={() => setReportOpen(false)}>{testo.reportCancel}</ThemeAction>
            </div>
          </div>
        ) : (
          <ThemeAction wide disabled={pending} onClick={() => setReportOpen(true)} testId="planner-community-report">
            {testo.report}
          </ThemeAction>
        )}
      </div>
    </article>
  );
}

export function PlannerStudioDialog({
  open,
  onOpenChange,
  entitlements,
  suggestedName,
  onUpgrade,
}: PlannerStudioDialogProps) {
  const { lang, t } = useI18n();
  const copy = getPlannerCopy(lang);
  const [step, setStep] = useState(0);
  const [mobileView, setMobileView] = useState<"settings" | "preview">("settings");
  const [spec, setSpec] = useState<PlannerSpec>(() => ({
    ...defaultPlannerSpec(lang),
    title: suggestedName?.trim() || defaultPlannerSpec(lang).title,
  }));
  const [progress, setProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [editingStyle, setEditingStyle] = useState(false);
  const [styleSaveState, setStyleSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [themeOrigin, setThemeOrigin] = useState<ThemeOrigin>("official");
  const [galleryFamily, setGalleryFamily] = useState<PlannerFamily>("studio");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const normalized = useMemo(() => normalizePlannerSpec(spec), [spec]);
  const renderPolicy = useMemo<PlannerRenderPolicy>(
    () => ({ attribution: entitlements.attribution }),
    [entitlements.attribution],
  );
  const styles = usePlannerStyles(open, entitlements.limits.cloudThemes);
  const [communityInput, setCommunityInput] = useState("");
  const communitySearchId = useId();
  /** Quale tema sta compilando il modulo di pubblicazione, e con che valori. */
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishForm, setPublishForm] = useState<PlannerPublicationFormValues>({
    description: "",
    license: "non-dichiarata",
  });
  const [publishTouched, setPublishTouched] = useState(false);
  const publishErrors = publishTouched ? plannerPublicationFormErrors(publishForm) : {};

  // Il dizionario si consulta QUI, una volta: le parti restano pure e si
  // possono rendere in una prova senza montare il motore i18n.
  // ⚠️ Nessuna scappatoia: l'intersezione con `Record<string, string>` non
  // era soddisfacibile — `licenses` e `reasons` sono mappe, non stringhe — e
  // il cast la spegneva soltanto. Il tipo completo vive in
  // `planner-community-parts.tsx`, e da li' `tsc` controlla che qui non
  // manchi nessuna parola.
  const testoCommunity: PlannerCommunityTesto = {
    favoriteAdd: t("planner.community.favorite.add"),
    favoriteRemove: t("planner.community.favorite.remove"),
    favoriteCount: t("planner.community.favorites"),
    by: t("planner.community.by"),
    authorUnknown: t("planner.community.authorUnknown"),
    licenseLabel: t("planner.community.license"),
    licenseNote: t("planner.community.license.note"),
    licenses: {
      "non-dichiarata": t("planner.community.license.none"),
      "uso-personale": t("planner.community.license.personal"),
      "remix-attribuzione": t("planner.community.license.remix"),
    },
    descriptionLabel: t("planner.community.description"),
    noDescription: t("planner.community.noDescription"),
    copies: t("planner.community.copies"),
    use: t("planner.community.use"),
    incompatible: t("planner.community.incompatible"),
    report: t("planner.community.report"),
    reportReason: t("planner.community.report.reason"),
    reportSend: t("planner.community.report.send"),
    reportCancel: t("planner.community.report.cancel"),
    reasons: {
      spam: t("planner.community.reason.spam"),
      inappropriate: t("planner.community.reason.inappropriate"),
      copyright: t("planner.community.reason.copyright"),
      impersonation: t("planner.community.reason.impersonation"),
      other: t("planner.community.reason.other"),
    },
    errors: {
      "planner.community.error.descriptionLong": t("planner.community.error.descriptionLong"),
      "planner.community.error.license": t("planner.community.error.license"),
    },
  };
  const myThemes = useMemo(() => {
    const localById = new Map(styles.library.styles.map((item) => [item.id, item]));
    const cloudIds = new Set(styles.cloudStyles.map((item) => item.id));
    return [
      ...styles.cloudStyles.map((item) => {
        const local = localById.get(item.id);
        return { style: local && local.updatedAt > item.style.updatedAt ? local : item.style, cloud: item };
      }),
      ...styles.library.styles.filter((item) => !cloudIds.has(item.id)).map((style) => ({ style, cloud: undefined })),
    ];
  }, [styles.cloudStyles, styles.library.styles]);
  const activePublications = useMemo(
    () => styles.cloudStyles.filter((item) => !!item.published).length,
    [styles.cloudStyles],
  );
  const familyPreviews = usePlannerFamilyPreviews(
    normalized,
    renderPolicy,
    open && step === 1 && !editingStyle,
  );
  const map = useMemo(() => buildPlannerPageMap(normalized), [normalized]);
  const composition = useMemo(() => normalized.composition ?? createLegacyPlannerComposition({
    system: normalized.system,
    includeWeeks: normalized.includeWeeks,
    includeDays: normalized.includeDays,
    includeTrackers: normalized.includeTrackers,
    notesPages: normalized.notesPages,
  }), [normalized]);
  const legacyStructure = useMemo(() => readPlannerLegacyStructure(composition), [composition]);
  const format = getPlannerFormat(normalized);

  const temiCopy = {
    eyebrow: t("planner.temi.eyebrow"),
    title: t("planner.temi.titolo"),
    description: t("planner.temi.descrizione"),
    manualOnly: t("planner.temi.soloManuale"),
    freeIncluded: t("planner.temi.inclusoGratis"),
    exportAll: t("planner.temi.esporta"),
    importFile: t("planner.temi.importa"),
    previewTitle: t("planner.temi.anteprima"),
    previewEmpty: t("planner.temi.vuoto"),
    origin: t("planner.temi.origine"),
    schema: t("planner.temi.schema"),
    migrated: t("planner.temi.migrato"),
    statusNew: t("planner.temi.nuovo"),
    statusCollision: t("planner.temi.sostituisce"),
    statusRejected: t("planner.temi.scartata"),
    reason: t("planner.temi.motivo"),
    compatible: t("planner.temi.compatibile"),
    changes: t("planner.temi.cambia"),
    confirmImport: t("planner.temi.conferma"),
    imported: t("planner.temi.importati"),
    backupDone: t("planner.temi.backup"),
    restore: t("planner.temi.ripristina"),
    restored: t("planner.temi.ripristinata"),
    conflictTitle: t("planner.temi.conflitto"),
    onThisDevice: t("planner.temi.suQuesto"),
    inYourAccount: t("planner.temi.nelTuo"),
    updatedAt: t("planner.temi.aggiornato"),
    keepLocal: t("planner.temi.tieniQuesta"),
    keepCloud: t("planner.temi.tieniQuella"),
    keepBoth: t("planner.temi.tieniEntrambe"),
    draftSafe: t("planner.temi.bozzaSalva"),
    readFailed: t("planner.temi.letturaFallita"),
    revision: t("planner.temi.revisione"),
    reasons: {
      "unsafe-key": t("planner.temi.motivo.chiaviNonAmmesse"),
      "not-an-object": t("planner.temi.motivo.nonUnTema"),
      "invalid-id": t("planner.temi.motivo.idNonValido"),
      "invalid-name": t("planner.temi.motivo.nomeMancante"),
      "invalid-theme": t("planner.temi.motivo.datiNonValidi"),
      "duplicate-id": t("planner.temi.motivo.ripetuta"),
      "limit-reached": t("planner.temi.motivo.oltreIlMassimo"),
    },
    codes: {
      "invalid-json": t("planner.temi.errore.jsonNonValido"),
      "invalid-archive": t("planner.temi.errore.nonUnArchivio"),
      "future-version": t("planner.temi.errore.versioneFutura"),
      "unsupported-version": t("planner.temi.errore.versioneNonSupportata"),
      "too-large": t("planner.temi.errore.troppoGrande"),
      "unsafe-key": t("planner.temi.motivo.chiaviNonAmmesse"),
      empty: t("planner.temi.errore.nessunTema"),
    },
    pending: t("planner.temi.inCorso"),
    remoteLanded: t("planner.temi.passoRemotoFatto"),
    cancel: t("common.cancel"),
  };

  // Il nome della copia lo decide QUI la lingua attiva: il motore puro non
  // deve inventare nessuna parola.
  const risolviConflittoTema = (choice: PlannerThemeConflictChoice) => {
    const suffisso = t("planner.temi.copiaLocale");
    const nome = styles.conflict
      ? `${styles.conflict.local.theme.name} ${suffisso}`
      : suffisso;
    // Asincrona: il servizio scrive, e solo a scrittura riuscita il conflitto
    // si chiude. Qui non si tocca nulla a mano.
    void styles.resolveConflict(choice, nome);
  };

  // Data resa nella lingua attiva e nel fuso di chi guarda. Il confronto fra
  // revisioni resta numerico: queste stringhe servono solo a leggere.
  const formattaData = (valore: number) =>
    new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(valore);
  const warnings = validatePlannerSpec(spec);
  const hasErrors = warnings.some((item) => item.level === "error");
  const exceedsPageLimit = map.pages.length > 500;
  const currentThemeName = normalized.customStyle?.name ?? getPlannerThemeName(normalized.family);
  const currentCloudTheme = normalized.customStyle
    ? styles.cloudStyles.find((item) => item.id === normalized.customStyle?.id)
    : undefined;
  const currentThemeDirty = !!normalized.customStyle && !!currentCloudTheme &&
    isPlannerStyleDraftDirty(normalized.customStyle, currentCloudTheme.style);
  const publicationUpdateAvailable = !!currentCloudTheme?.published &&
    (currentThemeDirty || currentCloudTheme.revision !== currentCloudTheme.published.snapshotRevision);
  const themeOriginLabel = {
    official: lang === "it" ? "Tema ufficiale" : "Official theme",
    immaginia: lang === "it" ? "Tema Immaginia" : "Immaginia theme",
    mine: lang === "it" ? "Il mio tema" : "My theme",
    community: lang === "it" ? "Dalla community" : "From the community",
    compatibility: lang === "it" ? "Compatibilità" : "Compatibility",
  }[themeOrigin];

  const update = <K extends keyof PlannerSpec>(key: K, value: PlannerSpec[K]) =>
    setSpec((current) => normalizePlannerSpec({ ...current, [key]: value }));

  const loadPlannerDocument = (next: PlannerSpec) => {
    const loaded = normalizePlannerSpec(next);
    setSpec(loaded);
    setGalleryFamily(loaded.family);
    const embeddedBuiltIn = loaded.customStyle?.id.startsWith("snapshot:");
    setThemeOrigin(
      loaded.customStyle && !embeddedBuiltIn
        ? "mine"
        : loaded.family === "studio"
          ? "official"
          : loaded.family === "legacy"
            ? "compatibility"
            : "immaginia",
    );
    setEditingStyle(false);
    setStyleSaveState("idle");
    setCatalogOpen(false);
    setStep(0);
  };

  const startNewPlanner = () => loadPlannerDocument({
    ...defaultPlannerSpec(lang),
    title: suggestedName?.trim() || defaultPlannerSpec(lang).title,
  });

  const updateStructure = (change: PlannerLegacyStructureUpdate) => {
    setSpec((current) => {
      const currentNormalized = normalizePlannerSpec(current);
      const currentComposition = currentNormalized.composition ?? createLegacyPlannerComposition({
        system: currentNormalized.system,
        includeWeeks: currentNormalized.includeWeeks,
        includeDays: currentNormalized.includeDays,
        includeTrackers: currentNormalized.includeTrackers,
        notesPages: currentNormalized.notesPages,
      });
      return normalizePlannerSpec({
        ...currentNormalized,
        ...change,
        composition: updatePlannerLegacyStructure(currentComposition, change),
      });
    });
  };

  const applyCatalogItem = (item: PlannerCatalogItem) => {
    const compatibility = plannerCatalogCompatibility(normalized, item);
    if (!compatibility.compatible) {
      toast.error(lang === "it" ? "Elemento non compatibile" : "Incompatible item", {
        description: compatibility.reason === "profile"
          ? (lang === "it" ? "Cambia il profilo del Planner per poterlo usare." : "Change the planner profile to use it.")
          : (lang === "it" ? "Cambia il formato del Planner per poterlo usare." : "Change the planner format to use it."),
      });
      return;
    }
    const access = plannerCatalogAccessDecision(entitlements, item);
    if (!access.allowed) {
      if (access.upgradeTo) requestUpgrade(access.upgradeTo);
      return;
    }
    if (item.kind === "planner" && !window.confirm(lang === "it"
      ? `Applicare “${item.title}”? La composizione attuale verrà sostituita. Titolo, calendario e tema restano invariati.`
      : `Apply “${item.title}”? The current composition will be replaced. Title, calendar and theme stay unchanged.`)) return;
    setSpec((current) => {
      const normalizedCurrent = normalizePlannerSpec(current);
      if (item.kind === "theme" || item.kind === "pattern") return normalizePlannerSpec(applyPlannerCatalogTheme(normalizedCurrent, item));
      const currentComposition = normalizedCurrent.composition ?? createLegacyPlannerComposition({
        system: normalizedCurrent.system,
        includeWeeks: normalizedCurrent.includeWeeks,
        includeDays: normalizedCurrent.includeDays,
        includeTrackers: normalizedCurrent.includeTrackers,
        notesPages: normalizedCurrent.notesPages,
      });
      return normalizePlannerSpec({
        ...normalizedCurrent,
        system: item.kind === "planner" ? item.payload.system : normalizedCurrent.system,
        composition: applyPlannerCatalogItem(currentComposition, item, { spec: normalizedCurrent }),
      });
    });
    setCatalogOpen(false);
    toast.success(lang === "it" ? "Aggiunto al Planner" : "Added to planner", { description: item.title });
  };

  const requestUpgrade = (requiredPlan: "pro" | "ultra") => {
    if (onUpgrade) {
      onUpgrade(requiredPlan);
      return;
    }
    if (requiredPlan === "ultra") {
      toast.info(lang === "it" ? "Ultra non e ancora acquistabile" : "Ultra is not available for purchase yet");
      return;
    }
    window.location.assign(`/prezzi?from=planner&plan=${requiredPlan}`);
  };

  const canUseStyle = (style: PlannerCustomStyle) => {
    const access = plannerStylePayloadAccessDecision(entitlements, style);
    if (access.allowed) return true;
    if (access.upgradeTo) requestUpgrade(access.upgradeTo);
    return false;
  };

  const chooseProfile = (profile: PlannerProfile) => {
    const preferredFormat = profile === "digital" ? "ipad" : profile === "kdp" ? "kdp-6x9" : "a4";
    if (!PLANNER_FAMILIES[normalized.family].profiles.includes(profile)) {
      setThemeOrigin("official");
      setGalleryFamily("studio");
    } else if (!PLANNER_FAMILIES[galleryFamily].profiles.includes(profile)) {
      setGalleryFamily(normalized.family);
    }
    setSpec((current) => {
      const family = PLANNER_FAMILIES[current.family].profiles.includes(profile) ? current.family : "studio";
      return normalizePlannerSpec({
        ...current,
        profile,
        format: preferredFormat,
        family,
        theme: family === current.family ? current.theme : PLANNER_FAMILIES[family].defaultTheme,
        customStyle: family === current.family ? current.customStyle : undefined,
      });
    });
  };

  const chooseFamily = (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    if (!definition.profiles.includes(normalized.profile)) return;
    setGalleryFamily(family);
  };

  const applyBuiltInTheme = (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    const snapshot = createPlannerCustomStyle(family, definition.defaultTheme, getPlannerThemeName(family), `builtin:${family}`);
    setGalleryFamily(family);
    setEditingStyle(false);
    setThemeOrigin(family === "studio" ? "official" : family === "legacy" ? "compatibility" : "immaginia");
    setSpec((current) => normalizePlannerSpec({ ...current, family, theme: definition.defaultTheme, customStyle: snapshot }));
    toast.success(lang === "it" ? "Tema applicato" : "Theme applied");
  };

  const duplicateBuiltInTheme = async (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    const draft = createPlannerCustomStyle(family, definition.defaultTheme, `${getPlannerThemeName(family)} copia`, `style_${crypto.randomUUID()}`);
    const result = await styles.save(draft);
    setStyleSaveState(result.ok ? "saved" : "error");
    if (result.fallback === "local") {
      toast.info(lang === "it" ? "Salvato solo su questo dispositivo: il cloud non è raggiungibile." : "Saved on this device only: cloud is unavailable.");
    }
    const saved = result.style ?? draft;
    if (result.ok) {
      setGalleryFamily(saved.baseFamily);
      setThemeOrigin("mine");
      setSpec((current) => normalizePlannerSpec({ ...current, family: saved.baseFamily, theme: saved.baseTheme, customStyle: saved }));
      setEditingStyle(true);
    }
  };

  const beginCustomStyle = (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    const draft = createPlannerCustomStyle(family, definition.defaultTheme, lang === "it" ? "Il mio tema" : "My theme", `style_${crypto.randomUUID()}`);
    setGalleryFamily(family);
    setThemeOrigin("mine");
    setSpec((current) => normalizePlannerSpec({ ...current, family, theme: definition.defaultTheme, customStyle: draft }));
    setStyleSaveState("idle");
    setEditingStyle(true);
  };

  const changeCustomStyle = (draft: PlannerCustomStyle) => {
    setStyleSaveState("idle");
    setSpec((current) => normalizePlannerSpec({ ...current, family: draft.baseFamily, theme: draft.baseTheme, customStyle: draft }));
  };

  const saveCustomStyle = async () => {
    const draft = normalized.customStyle;
    if (!draft || !canUseStyle(draft)) return;
    const result = await styles.save(draft);
    setStyleSaveState(result.ok ? "saved" : "error");
    if (result.fallback === "local") {
      toast.info(lang === "it" ? "Salvato solo su questo dispositivo: il cloud non è raggiungibile." : "Saved on this device only: cloud is unavailable.");
    } else if (!result.ok && result.error === "unauthorized") {
      toast.error(lang === "it" ? "Accedi per salvare il tema nel cloud." : "Sign in to save the theme to the cloud.");
    } else if (!result.ok && result.error === "limit-reached") {
      toast.error(lang === "it" ? `Hai raggiunto il limite di ${entitlements.limits.cloudThemes} temi cloud.` : `You reached the ${entitlements.limits.cloudThemes} cloud theme limit.`);
    } else if (!result.ok && result.error === "premium-required") {
      toast.error(lang === "it" ? "Questo tema richiede un piano superiore." : "This theme requires a higher plan.");
    } else if (!result.ok && (result.error === "revision-conflict" || result.error === "not-found")) {
      toast.error(lang === "it" ? "Il tema è cambiato altrove. La tua bozza è rimasta intatta: controlla e riprova." : "The theme changed elsewhere. Your draft is intact: review it and try again.");
    }
    if (result.style) {
      setSpec((current) => {
        if (current.customStyle?.updatedAt !== draft.updatedAt) return current;
        return normalizePlannerSpec({ ...current, family: result.style!.baseFamily, theme: result.style!.baseTheme, customStyle: result.style });
      });
    }
  };

  const duplicateCustomStyle = async () => {
    const draft = normalized.customStyle;
    if (!draft || !canUseStyle(draft)) return;
    const result = await styles.duplicate(draft);
    setStyleSaveState(result.ok ? "saved" : "error");
    if (result.style) {
      setThemeOrigin("mine");
      setSpec((current) => normalizePlannerSpec({ ...current, family: result.style!.baseFamily, theme: result.style!.baseTheme, customStyle: result.style }));
    }
  };

  const deleteCustomStyle = async () => {
    const draft = normalized.customStyle;
    if (!draft) return;
    const stored = myThemes.some((item) => item.style.id === draft.id);
    const result = stored ? await styles.remove(draft.id) : { ok: true };
    if (!result.ok) {
      setStyleSaveState("error");
      return;
    }
    setEditingStyle(false);
    setThemeOrigin(draft.baseFamily === "studio" ? "official" : "immaginia");
    setSpec((current) => normalizePlannerSpec({ ...current, family: draft.baseFamily, theme: PLANNER_FAMILIES[draft.baseFamily].defaultTheme, customStyle: undefined }));
  };

  const applySavedTheme = (style: PlannerCustomStyle) => {
    if (!canUseStyle(style)) return false;
    setGalleryFamily(style.baseFamily);
    setThemeOrigin("mine");
    setSpec((current) => normalizePlannerSpec({ ...current, family: style.baseFamily, theme: style.baseTheme, customStyle: style }));
    setStyleSaveState("idle");
    setEditingStyle(false);
    return true;
  };

  const editSavedTheme = (style: PlannerCustomStyle) => {
    if (applySavedTheme(style)) setEditingStyle(true);
  };

  const publishTheme = async (
    draft: PlannerCustomStyle,
    valori?: PlannerPublicationFormValues,
  ) => {
    if (!canUseStyle(draft)) return;
    const result = await styles.publish(draft, valori ? {
      description: valori.description || null,
      license: plannerPublicationLicense(valori),
    } : {});
    setStyleSaveState(result.ok ? "saved" : "error");
    if (!result.ok && result.error === "unauthorized") toast.error(lang === "it" ? "Accedi per pubblicare nella community" : "Sign in to publish to the community");
    if (!result.ok && result.error === "limit-reached") {
      toast.error(lang === "it" ? `Hai raggiunto il limite di ${entitlements.limits.activeCommunityPublications} pubblicazioni attive.` : `You reached the ${entitlements.limits.activeCommunityPublications} active publication limit.`);
    } else if (!result.ok && result.error === "premium-required") {
      toast.error(lang === "it" ? "Il tuo piano non può pubblicare questo tema premium." : "Your plan cannot publish this premium theme.");
    } else if (!result.ok && (result.error === "revision-conflict" || result.error === "not-found")) {
      toast.error(lang === "it" ? "Il tema è cambiato altrove. La tua bozza non è stata pubblicata ed è rimasta intatta." : "The theme changed elsewhere. Your draft was not published and remains intact.");
    } else if (!result.ok && (result.error === "network" || result.error === "unavailable")) {
      toast.error(lang === "it" ? "Serve una connessione al cloud per pubblicare. La bozza non è stata pubblicata." : "A cloud connection is required to publish. The draft was not published.");
    }
    if (result.style) {
      setSpec((current) => {
        if (current.customStyle?.updatedAt !== draft.updatedAt) return current;
        return normalizePlannerSpec({ ...current, family: result.style!.baseFamily, theme: result.style!.baseTheme, customStyle: result.style });
      });
    }
  };

  const publishCustomTheme = async () => normalized.customStyle && publishTheme(normalized.customStyle);

  const withdrawTheme = async (draft: PlannerCustomStyle) => {
    const result = await styles.withdraw(draft);
    setStyleSaveState(result.ok ? "saved" : "error");
  };

  const withdrawCustomTheme = async () => normalized.customStyle && withdrawTheme(normalized.customStyle);

  const removeSavedTheme = async (style: PlannerCustomStyle) => {
    const result = await styles.remove(style.id);
    if (result.ok) {
      toast.success(lang === "it" ? "Tema eliminato dalla libreria" : "Theme removed from your library");
      return;
    }
    toast.error(
      result.error === "published-style"
        ? (lang === "it" ? "Ritira il tema dalla community prima di eliminarlo." : "Withdraw the theme from the community before deleting it.")
        : (lang === "it" ? "Non è stato possibile eliminare il tema." : "The theme could not be deleted."),
    );
  };

  const favoriteCommunityTheme = async (publication: PlannerStylePublication) => {
    const result = await styles.favoriteCommunity(publication.id, !publication.favorited);
    if (!result.ok && result.error === "unauthorized") {
      toast.error(t("planner.community.favorite.signin"));
    }
  };

  const reportCommunityTheme = async (
    publication: PlannerStylePublication,
    reason: PlannerCommunityReportReason,
  ) => {
    const result = await styles.reportCommunity(publication.id, reason);
    if (!result.ok) {
      toast.error(
        result.error === "unauthorized"
          ? t("planner.community.report.signin")
          : result.error === "rate-limit"
            ? t("planner.community.report.limit")
            : result.error === "not-found"
              ? t("planner.community.report.gone")
              : t("planner.community.report.failed"),
      );
      return;
    }
    toast.success(
      result.duplicate
        ? t("planner.community.report.duplicate")
        : t("planner.community.report.sent"),
    );
  };

  const copyCommunityTheme = async (publication: PlannerStylePublication) => {
    if (!canUseStyle(publication.style)) return;
    const result = await styles.copyCommunity(publication);
    if (!result.ok || !result.style) {
      if (result.error === "limit-reached") {
        toast.error(lang === "it" ? `Hai raggiunto il limite di ${entitlements.limits.cloudThemes} temi cloud.` : `You reached the ${entitlements.limits.cloudThemes} cloud theme limit.`);
      } else if (result.error === "premium-required") {
        toast.error(lang === "it" ? "Questo tema della community richiede un piano superiore." : "This community theme requires a higher plan.");
      }
      return;
    }
    setGalleryFamily(result.style.baseFamily);
    setThemeOrigin("mine");
    setSpec((current) => normalizePlannerSpec({ ...current, family: result.style!.baseFamily, theme: result.style!.baseTheme, customStyle: result.style }));
    setEditingStyle(true);
  };

  const onGenerate = async () => {
    if (hasErrors || generating) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setProgress(0);
    try {
      const result = await generatePlannerExportPdf(normalized, {
        signal: controller.signal,
        onProgress: ({ completed, total }) => setProgress(Math.round((completed / Math.max(total, 1)) * 100)),
      });
      const binaryPreflight = inspectPlannerPdfBinary(result.buffer, normalized);
      if (!binaryPreflight.ready) {
        const details = binaryPreflight.issues
          .filter((issue) => issue.level === "error")
          .map((issue) => issue.message)
          .join(" ");
        toast.error(
          lang === "it" ? "Il controllo finale del PDF non e passato." : "The final PDF check did not pass.",
          { description: details || copy.error },
        );
        return;
      }
      const blob = new Blob([result.buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${normalized.title.replace(/[^a-z0-9À-ž_-]+/gi, "-").replace(/^-+|-+$/g, "") || "planner"}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1_000);
      toast.success(copy.downloadReady, { description: `${result.pageCount} ${copy.pages}` });
      onOpenChange(false);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        const exportMessage = error instanceof PlannerExportRequestError
          ? ({
              unauthorized: lang === "it" ? "La sessione e scaduta: accedi di nuovo." : "Your session expired: sign in again.",
              "premium-required": lang === "it"
                ? `Questo tema richiede il piano ${error.requiredPlan?.toUpperCase() ?? "Pro"}.`
                : `This theme requires the ${error.requiredPlan?.toUpperCase() ?? "Pro"} plan.`,
              "request-too-large": lang === "it" ? "Il Planner contiene troppi dati per essere esportato." : "The planner contains too much data to export.",
              "invalid-planner": lang === "it" ? "Il Planner contiene dati non validi." : "The planner contains invalid data.",
              "too-many-pages": lang === "it" ? "Il Planner supera il limite di 500 pagine." : "The planner exceeds the 500-page limit.",
              "planner-font-size-mismatch": lang === "it" ? "Un font incorporato non ha superato il controllo di integrita." : "An embedded font failed its integrity check.",
              "planner-font-integrity-mismatch": lang === "it" ? "Un font incorporato non ha superato il controllo di integrita." : "An embedded font failed its integrity check.",
              "planner-font-unavailable": lang === "it" ? "Un font necessario non e disponibile sul server." : "A required font is unavailable on the server.",
            } as Record<string, string>)[error.code]
          : undefined;
        toast.error(copy.error, { description: exportMessage });
      }
    } finally {
      abortRef.current = null;
      setGenerating(false);
    }
  };

  const warningText = (code: string) => ({
    "too-many-pages": copy.tooMany,
    "large-planner": copy.large,
    "ink-heavy": copy.ink,
    "kdp-landscape": copy.landscapeKdp,
    "kdp-links": copy.noLinksKdp,
  })[code] ?? code;

  return (
    <Dialog open={open} onOpenChange={(next) => !generating && onOpenChange(next)}>
      <DialogContent
        data-testid="planner-studio"
        className="z-[150] h-[min(860px,100dvh)] max-w-6xl gap-0 overflow-hidden rounded-none p-0 max-lg:[&_button]:min-h-11 max-lg:[&_button]:min-w-11 max-lg:[&_input]:min-h-11 max-lg:[&_select]:min-h-11 sm:h-[min(860px,92vh)] sm:rounded-lg"
      >
        <div className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden">
          <div
            className="grid min-w-0 grid-cols-2 gap-1 border-b bg-background p-2 pr-12 lg:hidden"
            role="group"
            aria-label={copy.previewTab}
          >
            <button
              type="button"
              data-testid="planner-mobile-settings"
              aria-pressed={mobileView === "settings"}
              onClick={() => setMobileView("settings")}
              className={cn("min-h-11 rounded-xl px-3 text-sm font-bold transition-colors", mobileView === "settings" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted")}
            >
              {copy.settingsTab}
            </button>
            <button
              type="button"
              data-testid="planner-mobile-preview"
              aria-pressed={mobileView === "preview"}
              onClick={() => setMobileView("preview")}
              className={cn("min-h-11 rounded-xl px-3 text-sm font-bold transition-colors", mobileView === "preview" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted")}
            >
              {copy.previewTab}
            </button>
          </div>
          <div className="grid min-h-0 min-w-0 flex-1 overflow-hidden lg:grid-cols-[1.08fr_0.92fr]">
          <div className={cn("min-h-0 min-w-0 flex-col bg-background lg:flex lg:border-r", mobileView === "settings" ? "flex" : "hidden")}>
            <DialogHeader className="border-b px-6 py-5 pr-14">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-marchio-testo">
                <Sparkles className="size-3.5" /> {copy.eyebrow}
                <span
                  data-testid="planner-plan-badge"
                  className="rounded-full bg-primary/10 px-2 py-1 text-[9px] tracking-[0.08em]"
                >
                  {entitlements.paidPlan.toUpperCase()}
                </span>
                {entitlements.hasBetaUplift ? (
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[9px] tracking-[0.08em] text-amber-900">
                    {lang === "it" ? "ACCESSO BETA" : "BETA ACCESS"}
                  </span>
                ) : null}
              </div>
              <DialogTitle className="text-2xl tracking-tight">{copy.title}</DialogTitle>
              <DialogDescription className="text-[13px]">{copy.description}</DialogDescription>
            </DialogHeader>

            <PlannerDocumentToolbar
              open={open}
              lang={lang}
              spec={normalized}
              entitlements={entitlements}
              saveBlocked={exceedsPageLimit}
              onLoad={loadPlannerDocument}
              onNew={startNewPlanner}
              onUpgrade={() => requestUpgrade("ultra")}
            />

            {exceedsPageLimit ? (
              <div
                id="planner-page-limit-alert"
                data-testid="planner-page-limit-alert"
                role="alert"
                className="border-b border-red-300 bg-red-50 px-6 py-3 text-[13px] font-semibold leading-relaxed text-red-900"
              >
                {lang === "it"
                  ? `Questo Planner ha ${map.pages.length} pagine: il limite sicuro è 500. Salvataggio ed esportazione sono bloccati. Riduci la durata o le pagine giornaliere; in alternativa crea due Planner, per esempio mesi 1–12 e 13–24.`
                  : `This Planner has ${map.pages.length} pages; the safe limit is 500. Saving and export are blocked. Reduce duration or daily pages, or split it into two Planners, for example months 1–12 and 13–24.`}
              </div>
            ) : null}

            <div className="flex items-center gap-2 border-b px-6 py-3" role="group" aria-label="Progress">
              {[copy.step1, copy.step2, copy.step3].map((label, index) => (
                <div key={label} className="flex flex-1 items-center gap-2">
                  <span className={cn("flex size-6 items-center justify-center rounded-full text-xs font-bold", index <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{index < step ? <Check className="size-3.5" /> : index + 1}</span>
                  <span className={cn("hidden text-[12px] font-semibold sm:inline", index <= step ? "text-foreground" : "text-muted-foreground")}>{label}</span>
                  {index < 2 && <span className="ml-auto h-px flex-1 bg-border" />}
                </div>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              {step === 0 && (
                <div className="space-y-6">
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.profile}</Label>
                    <div className="grid gap-2.5">
                      {(["digital", "print", "kdp"] as PlannerProfile[]).map((profile) => {
                        const Icon = profileIcons[profile];
                        return <OptionCard key={profile} testId={`planner-profile-${profile}`} selected={normalized.profile === profile} title={copy[profile]} description={copy[`${profile}Desc` as keyof typeof copy]} icon={Icon} onClick={() => chooseProfile(profile)} />;
                      })}
                    </div>
                  </section>
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.system}</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["focus", "wellness", "academic", "creator"] as PlannerSystem[]).map((system) => (
                        <OptionCard key={system} selected={normalized.system === system} title={copy[system]} onClick={() => updateStructure({ system })} />
                      ))}
                    </div>
                  </section>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="planner-title">{copy.plannerTitle}</Label>
                      <Input id="planner-title" value={normalized.title} onChange={(event) => update("title", event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="planner-start">{copy.start}</Label>
                      <Input id="planner-start" type="month" value={normalized.startMonth} onChange={(event) => update("startMonth", event.target.value)} />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="planner-language">{copy.language}</Label>
                      <select id="planner-language" value={normalized.locale.slice(0, 2)} onChange={(event) => update("locale", event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        {LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <PlannerCalendarSettings
                    value={normalized}
                    onChange={setSpec}
                    entitlements={entitlements}
                    onUpgrade={() => requestUpgrade("pro")}
                  />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <section className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="planner-format">{copy.format}</Label>
                      <select id="planner-format" data-testid="planner-format" value={normalized.format} onChange={(event) => update("format", event.target.value as PlannerSpec["format"])} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        {PLANNER_FORMATS.filter((item) => item.profiles.includes(normalized.profile)).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>{copy.orientation}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["portrait", "landscape"] as const).map((orientation) => (
                          <button
                            type="button"
                            key={orientation}
                            onClick={() => update("orientation", orientation)}
                            className={cn(
                              "h-10 rounded-md border text-[13px] font-medium",
                              normalized.orientation === orientation ? "border-primary bg-primary/5 text-marchio-testo" : "border-input",
                            )}
                          >
                            {copy[orientation]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                  {editingStyle && normalized.customStyle ? (
                    <PlannerStyleEditor
                      value={normalized.customStyle}
                      locale={normalized.locale}
                      saveState={styleSaveState}
                      dirty={currentThemeDirty}
                      published={!!currentCloudTheme?.published}
                      updateAvailable={publicationUpdateAvailable}
                      actionPending={styles.pendingAction !== null}
                      onChange={changeCustomStyle}
                      onSave={() => void saveCustomStyle()}
                      onDuplicate={() => void duplicateCustomStyle()}
                      onPublish={() => void publishCustomTheme()}
                      onWithdraw={() => void withdrawCustomTheme()}
                      onDelete={() => void deleteCustomStyle()}
                      onClose={() => setEditingStyle(false)}
                    />
                  ) : (
                    <>
                      <section data-testid="planner-theme-in-use" className="relative overflow-hidden rounded-[24px] border border-primary/20 bg-[linear-gradient(120deg,hsl(var(--primary)/.10),hsl(var(--background))_58%,hsl(var(--muted)/.45))] p-4 shadow-sm">
                        <div aria-hidden="true" className="absolute -right-8 -top-10 size-28 rounded-full bg-primary/10 blur-2xl" />
                        <div className="relative flex items-center gap-3">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm"><Sparkles className="size-5" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-black uppercase tracking-[0.17em] text-marchio-testo">{lang === "it" ? "Tema in uso" : "Theme in use"}</p>
                            <p className="truncate text-base font-black text-foreground">{currentThemeName}</p>
                            <p className="text-[11px] font-semibold text-muted-foreground">
                              {themeOriginLabel} · {lang === "it" ? "snapshot completo nel planner" : "complete snapshot in the planner"}
                            </p>
                          </div>
                          {normalized.customStyle && themeOrigin === "mine" ? <ThemeAction onClick={() => setEditingStyle(true)}><Pencil className="mr-1 inline size-3.5" />{lang === "it" ? "Modifica" : "Edit"}</ThemeAction> : null}
                        </div>
                      </section>
                      <PlannerStyleGallery
                        value={galleryFamily}
                        profile={normalized.profile}
                        familyIds={PLANNER_FAMILY_ORDER}
                        previewUrls={familyPreviews.urls}
                        previewStates={familyPreviews.states}
                        onValueChange={chooseFamily}
                        onUseTheme={applyBuiltInTheme}
                        onDuplicateTheme={(family) => void duplicateBuiltInTheme(family)}
                        onCreateCustomStyle={beginCustomStyle}
                        copy={lang === "en" ? {
                          eyebrow: "Theme library",
                          title: "Choose your planner theme",
                          description: "Each theme changes the real cover, grids, type, tabs and internal pages. Select one to preview it, then choose Use.",
                          createEyebrow: "Personal atelier",
                          createTitle: "Create my style",
                          createDescription: "Start from a theme and customise every detail in the real PDF.",
                          createAction: "Start customising",
                          officialTheme: "Official theme",
                          immaginiaThemes: "Immaginia themes",
                          officialBadge: "Official",
                          useTheme: "Use",
                          duplicateTheme: "Duplicate",
                          compatibility: "Compatibility",
                        } : undefined}
                      />
                      <section className="rounded-[24px] border border-border/70 bg-background p-4 shadow-sm">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.17em] text-marchio-testo">{lang === "it" ? "Libreria personale" : "Personal library"}</p>
                            <h3 className="text-base font-black">{lang === "it" ? "I miei temi" : "My themes"}</h3>
                          </div>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-black text-muted-foreground">
                              {lang === "it" ? "Temi" : "Themes"} {styles.cloudStyles.length}/{entitlements.limits.cloudThemes}
                            </span>
                            <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-black text-muted-foreground">
                              {lang === "it" ? "Pubblicati" : "Published"} {activePublications}/{entitlements.limits.activeCommunityPublications}
                            </span>
                          </div>
                        </div>
                        {myThemes.length ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {myThemes.map(({ style, cloud }) => (
                              <MyThemeCard
                                key={style.id}
                                style={style}
                                cloud={cloud}
                                italian={lang === "it"}
                                active={normalized.customStyle?.id === style.id && themeOrigin === "mine"}
                                pending={styles.pendingAction !== null}
                                onUse={() => applySavedTheme(style)}
                                onEdit={() => editSavedTheme(style)}
                                onDuplicate={() => void styles.duplicate(style)}
                                onPublish={() => {
                                  setPublishingId(style.id);
                                  setPublishTouched(false);
                                  setPublishForm({
                                    description: cloud?.published?.description ?? "",
                                    license: cloud?.published?.license ?? "non-dichiarata",
                                  });
                                }}
                                moduloPubblicazione={publishingId === style.id ? (
                                  <div>
                                    <CommunityPublishFields
                                      values={publishForm}
                                      errors={publishErrors}
                                      testo={testoCommunity}
                                      onChange={setPublishForm}
                                    />
                                    <div className="mt-2 flex gap-2">
                                      <ThemeAction
                                        primary
                                        disabled={styles.pendingAction !== null}
                                        onClick={() => {
                                          setPublishTouched(true);
                                          const valori = plannerPublicationFormValues(publishForm);
                                          if (Object.keys(plannerPublicationFormErrors(valori)).length) {
                                            setPublishForm(valori);
                                            return;
                                          }
                                          setPublishingId(null);
                                          void publishTheme(style, valori);
                                        }}
                                        testId="planner-community-publish-confirm"
                                      >
                                        {t("planner.community.publish")}
                                      </ThemeAction>
                                      <ThemeAction
                                        disabled={styles.pendingAction !== null}
                                        onClick={() => setPublishingId(null)}
                                      >
                                        {t("planner.community.report.cancel")}
                                      </ThemeAction>
                                    </div>
                                  </div>
                                ) : undefined}
                                onWithdraw={() => void withdrawTheme(style)}
                                onDelete={() => void removeSavedTheme(style)}
                                previewSpec={normalized}
                                renderPolicy={renderPolicy}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed p-4 text-center">
                            <p className="text-sm font-bold">{lang === "it" ? "Qui appariranno i temi che crei o duplichi." : "Themes you create or duplicate will appear here."}</p>
                            <p className="mt-1 text-[11px] text-muted-foreground">{lang === "it" ? "Le bozze restano private finché non scegli Pubblica." : "Drafts stay private until you choose Publish."}</p>
                          </div>
                        )}
                      </section>
                      <PlannerThemeTransferPanel
                        library={styles.library}
                        themes={myThemes.map((voce) => voce.style)}
                        onApply={styles.applyLibrary}
                        conflict={styles.conflict}
                        onResolveConflict={risolviConflittoTema}
                        conflictBusy={styles.conflictPending}
                        conflictLockedChoice={
                          styles.conflictProgress?.cloudDone ? styles.conflictProgress.choice : undefined
                        }
                        canRestoreConflict={Boolean(styles.conflictBackup)}
                        onRestoreConflict={() => styles.restoreConflictBackup()}
                        copy={temiCopy}
                        formatDateTime={formattaData}
                      />
                      <section className="rounded-[24px] border border-border/70 bg-[linear-gradient(145deg,hsl(var(--background)),hsl(var(--muted)/.28))] p-4 shadow-sm">
                        <div className="mb-3 flex items-center gap-3">
                          <span className="flex size-10 items-center justify-center rounded-2xl bg-foreground text-background"><Users className="size-4.5" /></span>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.17em] text-marchio-testo">{lang === "it" ? "Dalla community" : "From the community"}</p>
                            <h3 className="text-base font-black">{lang === "it" ? "Temi di altri creator" : "Themes by other creators"}</h3>
                          </div>
                        </div>
                        <form
                          role="search"
                          className="mb-3 flex flex-wrap items-end gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void styles.searchCommunity(communityInput);
                          }}
                        >
                          <div className="min-w-[12rem] flex-1">
                            <Label htmlFor={communitySearchId} className="mb-1 block text-[11px] font-bold">
                              {t("planner.community.search.label")}
                            </Label>
                            <Input
                              id={communitySearchId}
                              type="search"
                              value={communityInput}
                              maxLength={80}
                              onChange={(event) => setCommunityInput(event.target.value)}
                              placeholder={t("planner.community.search.placeholder")}
                              className="min-h-11 text-base"
                              data-testid="planner-community-search"
                            />
                          </div>
                          <ThemeAction type="submit" primary disabled={styles.communityState === "loading"} testId="planner-community-search-submit">
                            {styles.communityState === "loading"
                              ? t("planner.community.search.busy")
                              : t("planner.community.search.submit")}
                          </ThemeAction>
                          {styles.communityQuery ? (
                            <ThemeAction
                              onClick={() => {
                                setCommunityInput("");
                                void styles.searchCommunity("");
                              }}
                              testId="planner-community-search-clear"
                            >
                              {t("planner.community.search.clear")}
                            </ThemeAction>
                          ) : null}
                        </form>
                        {styles.community.length ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {styles.community.map((publication) => (
                              <CommunityThemeCard
                                key={publication.id}
                                publication={publication}
                                profile={normalized.profile}
                                italian={lang === "it"}
                                testo={testoCommunity}
                                pending={styles.pendingAction !== null}
                                onCopy={() => void copyCommunityTheme(publication)}
                                onReport={(reason) => void reportCommunityTheme(publication, reason)}
                                onFavorite={() => void favoriteCommunityTheme(publication)}
                                previewSpec={normalized}
                                renderPolicy={renderPolicy}
                              />
                            ))}
                          </div>
                        ) : (
                          <div role="status" aria-live="polite" className="rounded-2xl border border-dashed bg-background/70 p-4 text-center" data-testid="planner-community-empty">
                            <p className="text-sm font-bold">
                              {styles.communityState === "loading"
                                ? t("planner.community.search.busy")
                                : styles.communityQuery
                                  ? t("planner.community.none", { query: styles.communityQuery })
                                  : t("planner.community.empty")}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {styles.communityQuery
                                ? t("planner.community.none.hint")
                                : t("planner.community.empty.hint")}
                            </p>
                          </div>
                        )}
                        {styles.communitySkipped > 0 ? (
                          <p role="status" className="mt-2 text-center text-[11px] font-semibold text-muted-foreground" data-testid="planner-community-skipped">
                            {t("planner.community.skipped", { n: styles.communitySkipped })}
                          </p>
                        ) : null}
                        <div className="mt-3">
                          {/* ⚠️ L'autorita' e' il cursore del server, non quante schede
                              abbiamo in mano: una finestra di soli snapshot illeggibili
                              torna vuota E con un seguito. Vedi `plannerCommunityHasMore`. */}
                          {plannerCommunityHasMore({
                            items: styles.community,
                            query: styles.communityQuery,
                            cursor: styles.communityCursor,
                            skipped: styles.communitySkipped,
                            status: styles.communityState,
                            error: styles.communityError,
                          }) ? (
                            <ThemeAction
                              wide
                              disabled={styles.communityState === "more"}
                              onClick={() => void styles.loadMoreCommunity()}
                              testId="planner-community-more"
                            >
                              {styles.communityState === "more"
                                ? t("planner.community.more.busy")
                                : t("planner.community.more")}
                            </ThemeAction>
                          ) : (
                            <p className="text-center text-[11px] font-semibold text-muted-foreground" data-testid="planner-community-end">
                              {t("planner.community.end")}
                            </p>
                          )}
                        </div>
                        {styles.communityState === "error" ? (
                          <p
                            role="alert"
                            className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-900"
                            data-testid="planner-community-error"
                          >
                            {t("planner.community.error")}
                          </p>
                        ) : null}
                      </section>
                      {styles.error && styles.syncState === "offline" ? (
                        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-900">
                          {lang === "it"
                            ? "Cloud non raggiungibile: i temi restano disponibili e vengono salvati su questo dispositivo."
                            : "Cloud unavailable: themes remain usable and are saved on this device."}
                        </p>
                      ) : null}
                    </>
                  )}
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.structure}</Label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <ToggleRow checked={legacyStructure.includeWeeks} onChange={(value) => updateStructure({ includeWeeks: value })} label={copy.weeks} />
                      <ToggleRow checked={legacyStructure.includeDays} onChange={(value) => updateStructure({ includeDays: value })} label={copy.days} testId="planner-include-days" />
                      <ToggleRow checked={legacyStructure.includeTrackers} onChange={(value) => updateStructure({ includeTrackers: value })} label={copy.trackers} />
                      <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3.5 py-2">
                        <span className="text-[13px] font-medium">{copy.notes}</span>
                        <Input type="number" min={0} max={100} value={legacyStructure.notesPages} onChange={(event) => updateStructure({ notesPages: Number(event.target.value) })} className="h-8 w-20" />
                      </label>
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.hyperlinks} onChange={(value) => update("hyperlinks", value)} label={copy.links} />}
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.bookmarks} onChange={(value) => update("bookmarks", value)} label={copy.bookmarks} />}
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.calendarLinks} onChange={(value) => update("calendarLinks", value)} label={copy.calendar} />}
                      {normalized.profile === "kdp" && <ToggleRow checked={normalized.bleed} onChange={(value) => update("bleed", value)} label={copy.bleed} />}
                    </div>
                  </section>
                  <PlannerComposer
                    value={composition}
                    pages={map.pages}
                    pageCount={map.pages.length}
                    locale={normalized.locale}
                    onChange={(next) => update("composition", next)}
                    onOpenCatalog={() => setCatalogOpen((current) => !current)}
                  />
                  {catalogOpen && (
                    <PlannerCatalogDrawer
                      spec={normalized}
                      renderPolicy={renderPolicy}
                      entitlements={entitlements}
                      locale={normalized.locale}
                      onApply={applyCatalogItem}
                      onUpgrade={requestUpgrade}
                    />
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-bold">{copy.summary}</h3>
                    <p className="mt-1 text-[13px] text-muted-foreground">{copy.compact}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl border bg-muted/30 p-4"><p className="text-2xl font-bold">{map.pages.length}</p><p className="text-[12px] text-muted-foreground">{copy.pages}</p></div>
                    <div className="rounded-2xl border bg-muted/30 p-4"><p className="text-sm font-bold">{format.label}</p><p className="mt-1 text-[12px] text-muted-foreground">{Math.round(format.widthPt)} × {Math.round(format.heightPt)} pt</p></div>
                  </div>
                  <div className="space-y-2 rounded-2xl border p-4">
                    {[copy.vectors, normalized.profile === "digital" ? copy.internalLinks : copy.physicalSize, normalized.profile === "kdp" ? copy.safeMargins : copy.compact].map((item) => (
                      <div key={item} className="flex items-center gap-2 text-[13px]"><Check className="size-4 text-emerald-600" /><span>{item}</span></div>
                    ))}
                    {normalized.profile === "kdp" && <div className="flex items-start gap-2 text-[13px] text-muted-foreground"><FileCheck2 className="mt-0.5 size-4 shrink-0" /><span>{copy.noLinksKdp}</span></div>}
                  </div>
                  {warnings.map((warning) => (
                    <div
                      key={warning.code}
                      className={cn(
                        "rounded-xl border px-4 py-3 text-[13px]",
                        warning.level === "error"
                          ? "border-red-300 bg-red-50 text-red-800"
                          : warning.level === "warning"
                            ? "border-amber-300 bg-amber-50 text-amber-900"
                            : "border-blue-200 bg-blue-50 text-blue-800",
                      )}
                    >
                      {warningText(warning.code)}
                    </div>
                  ))}
                  <PlannerAiPanel
                    spec={normalized}
                    plan={entitlements.paidPlan}
                    renderPolicy={renderPolicy}
                    locale={normalized.locale}
                    onApply={(next) => {
                      setSpec(normalizePlannerSpec(next));
                      setStep(1);
                      toast.success(lang === "it" ? "Proposta AI applicata" : "AI proposal applied");
                    }}
                    onUpgrade={requestUpgrade}
                  />
                  <PlannerCommercePanel
                    spec={normalized}
                    plan={entitlements.paidPlan}
                    renderPolicy={renderPolicy}
                    locale={normalized.locale}
                    onUpgrade={requestUpgrade}
                  />
                  {generating && (
                    <div data-testid="planner-progress" className="rounded-2xl border bg-muted/30 p-4">
                      <div className="mb-2 flex items-center justify-between text-[13px] font-semibold"><span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />{copy.generating}</span><span>{progress}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} /></div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-6 py-4">
              <Button variant="outline" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0 || generating}><ChevronLeft className="mr-1 size-4" />{copy.back}</Button>
              {step < 2 ? (
                <Button data-testid="planner-next" onClick={() => setStep((current) => Math.min(2, current + 1))}>{copy.next}<ChevronRight className="ml-1 size-4" /></Button>
              ) : generating ? (
                <Button variant="destructive" onClick={() => abortRef.current?.abort()}>{copy.cancel}</Button>
              ) : (
                <Button data-testid="planner-generate" onClick={onGenerate} disabled={hasErrors} aria-describedby={exceedsPageLimit ? "planner-page-limit-alert" : undefined} className="grad-magia text-primary-foreground"><Download className="mr-2 size-4" />{copy.generate}</Button>
              )}
            </div>
          </div>
          <div className={cn("min-h-0 min-w-0 overflow-hidden flex-col bg-muted/30 p-2 sm:p-4 lg:flex", mobileView === "preview" ? "flex" : "hidden")}>
            <PlannerPreviewNavigator
              spec={normalized}
              map={map}
              copy={copy}
              renderPolicy={renderPolicy}
            />
          </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
